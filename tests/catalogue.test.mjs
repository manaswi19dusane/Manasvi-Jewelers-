import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { categories, collectionPath, designs, designPath, findDesign, inCollection, picture, ranges, searchDesigns, selectDesigns } from '../src/demo.ts'

test('designs have unique URL-safe IDs and a local image', () => {
  assert.ok(designs.length)
  assert.equal(new Set(designs.map(item => item.id)).size, designs.length)
  for (const item of designs) {
    assert.match(item.id, /^[a-z0-9-]+$/)
    assert.ok(item.category && item.name && item.description)
    assert.ok(new Set(item.photos).size >= 2, item.id)
    for (const photo of item.photos) {
      const path = picture(photo)
      assert.ok(existsSync(new URL('../public' + path, import.meta.url)), path)
    }
  }
})

test('every design is addressable and searchable by its unique shop code', () => {
  assert.equal(new Set(designs.map(item => item.code)).size, designs.length)
  for (const item of designs) {
    assert.equal(findDesign(designPath(item).split('/').at(-1)), item)
    assert.deepEqual(searchDesigns(item.code), [item])
  }
})

test('catalogue memberships refer to configured collections and filters', () => {
  assert.equal(new Set(ranges.map(r => r.slug)).size, ranges.length)
  for (const item of designs) {
    for (const [slug, tags] of Object.entries(item.collections)) {
      const range = ranges.find(r => r.slug === slug)
      assert.ok(range, slug)
      for (const tag of tags) assert.ok(range.filters.includes(tag), tag)
    }
  }
})

test('Jodve uses the same design record in Wedding and Silver', () => {
  const wedding = inCollection('wedding', 'Jodve')
  assert.ok(wedding.length)
  assert.ok(wedding.every(d => inCollection('silver', 'Jodve').includes(d)))
})

test('shared trays preserve selection order while dropping duplicates and unknown designs', () => {
  const [first, second] = designs
  assert.deepEqual(selectDesigns([second.id, 'missing', first.id, second.id]), [second, first])
})

test('categories map to distinct routes', () => {
  const paths = categories.map(collectionPath)
  assert.equal(new Set(paths).size, categories.length)
  for (const path of paths) assert.match(path, /^\/collections\/[^/]+$/)
})

test('search combines words across fields and ignores case and whitespace', () => {
  const item = designs[0]
  const query = '  ' + item.category.toUpperCase() + '   ' + item.name.toLowerCase()
  assert.ok(searchDesigns(query).includes(item))
  assert.deepEqual(searchDesigns(' '), designs)
  assert.deepEqual(searchDesigns('missing-design-00099'), [])
})

test('every preview belongs to one metal section and all metal filters have designs', () => {
  const gold = inCollection('gold')
  const silver = inCollection('silver')
  assert.equal(gold.length + silver.length, designs.length)
  assert.equal(new Set([...gold,...silver]).size,designs.length)
  for(const metal of ['silver','gold']) {
    const range = ranges.find(r=>r.slug===metal)
    for(const name of range.filters) assert.ok(inCollection(metal,name).length,name)
    for(const d of inCollection(metal)) assert.equal(d.metal.toLowerCase(),metal)
  }
})

test('silver rings and Jodve lead the gallery with distinct, searchable designs', () => {
  const [rings,jodve]=ranges.find(r=>r.slug==='silver').filters
  assert.deepEqual([rings,jodve],['Silver rings','Jodve'])
  const silver=inCollection('silver')
  for(const [i,filter] of [rings,jodve].entries()){
    const matches=inCollection('silver',filter)
    assert.ok(matches.length>=3)
    assert.equal(silver[i],matches[0])
    assert.ok(matches.every(d=>searchDesigns('silver '+filter).includes(d)))
  }
  assert.deepEqual(searchDesigns('silver जोडवे'),inCollection('silver','Jodve'))
})
