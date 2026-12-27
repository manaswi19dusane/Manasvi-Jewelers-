import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { prepareReferences } from '../src/references.ts'

const bytes = readFileSync(new URL('../public/images/panna-thushi-detail.webp', import.meta.url))
const sample = new File([bytes], 'reference.webp', { type: 'image/webp' })

test('reference previews preserve local files and provide separate annotations', async () => {
  const results = await prepareReferences([sample, sample], 1, async url => {
    assert.match(url, /^blob:/)
    assert.deepEqual(Buffer.from(await (await fetch(url)).arrayBuffer()), bytes)
  })
  try {
    assert.equal(results.length, 2)
    assert.equal(results[0].label, sample.name)
    assert.notEqual(results[0].marks, results[1].marks)
  } finally { results.forEach(({src}) => URL.revokeObjectURL(src)) }
})

test('invalid and oversized references and excessive counts fail before decoding', async () => {
  await assert.rejects(prepareReferences([sample], 6), /six/)
  await assert.rejects(prepareReferences([new File([], 'file.txt')], 0), /PNG/)
  await assert.rejects(prepareReferences([{ type: 'image/png', size: 10485761 }], 0), /10 MB/)
})

test('a failed decode releases all temporary URLs from the batch', async () => {
  const urls = []
  await assert.rejects(prepareReferences([sample, sample], 0, async src => {
    urls.push(src)
    if (urls.length === 2) throw Error()
  }), /could not be read/)
  assert.equal(urls.length, 2)
  for (const url of urls) await assert.rejects(fetch(url))
})
