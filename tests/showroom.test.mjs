import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { contactApi, openContacts } from '../server/contacts.mjs'
import { notify } from '../server/notify.mjs'
import { validateContact } from '../shared/contact.mjs'
import { daily, spot, usable } from '../src/metalPrices.ts'

const input = { name: ' Test Customer ', phone: '91234 56780', whatsapp: '+91 81234 56780', updates: false }

test('name, India mobile and separate WhatsApp number are validated and normalized', () => {
  const { contact, errors } = validateContact(input)
  assert.deepEqual(errors, {})
  assert.equal(contact.whatsapp, '+918123456780')
  assert.equal(contact.phone, '+919123456780')
  assert.equal(contact.name, 'Test Customer')
  const bad = validateContact({ name: ' ', phone: '12', whatsapp: 'invalid', updates: 'true' })
  assert.equal(Object.keys(bad.errors).length, 4)
  assert.equal(bad.contact.updates, false)
})

test('contact submissions are write-only and reject malformed and cross-site requests', async t => {
  const api = contactApi(':memory:')
  const server = createServer((req, res) => api(req, res, () => res.end()))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const post = (data, path = '/api/contact', headers = {}) => fetch(url + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(data),
  })
  assert.equal((await fetch(url + '/api/contact')).status, 405)
  assert.equal((await post(input, '/api/contact', { Origin: 'https://example.com' })).status, 403)
  assert.equal((await post({ ...input, phone: '123' })).status, 400)
  assert.equal((await post({ ...input, updates: 'yes' })).status, 400)
  assert.equal((await post({ ...input, name: 'a'.repeat(3000) })).status, 413)
  assert.deepEqual(await (await post(input)).json(), { ok: true })
  assert.deepEqual(await (await post({ whatsapp: input.whatsapp }, '/api/unsubscribe')).json(), { ok: true })
})

test('only the latest opt-in may receive a template and withdrawal stops sends', async t => {
  const store = openContacts(':memory:')
  t.after(() => store.close())
  const { contact } = validateContact(input)
  const config = { TWILIO_ACCOUNT_SID: 'AC' + 'a'.repeat(32), TWILIO_AUTH_TOKEN: 'test',
    TWILIO_WHATSAPP_FROM: '+15555550123', TWILIO_CONTENT_SID: 'HX' + 'b'.repeat(32) }
  let sends = 0
  const mock = async (_, { body }) => {
    sends++
    assert.equal(body.get('To'), 'whatsapp:' + contact.whatsapp)
    assert.equal(body.get('ContentSid'), config.TWILIO_CONTENT_SID)
    return Response.json({ sid: 'mock' })
  }
  const guest = store.save(contact)
  await assert.rejects(notify(store, guest, config, mock), /opt-in/)
  const allowed = store.save({ ...contact, updates: true })
  assert.equal(await notify(store, allowed, config, mock), 'mock')
  store.save(contact)
  assert.equal(store.eligible(allowed), undefined)
  const latest = store.save({ ...contact, updates: true })
  store.withdraw(contact.whatsapp)
  assert.equal(store.recent().length, 1)
  assert.equal(store.recent()[0].whatsapp_updates, 'Stopped')
  await assert.rejects(notify(store, latest, config, mock), /opt-in/)
  assert.equal(sends, 1)
})

test('daily and spot prices convert troy ounces to INR per gram and reject bad feeds', () => {
  const now = new Date().toISOString()
  const fx = { date: now.slice(0, 10), inr: { usd: 0.01, xau: 1 / 311034.768, xag: 1 / 3110.34768 } }
  const gold = { symbol: 'XAU', price: 3110.34768, currency: 'USD', updatedAt: now }
  const silver = { ...gold, symbol: 'XAG', price: 31.1034768 }
  for (const quote of [daily(fx), spot(fx, gold, silver)]) {
    assert.equal(Math.round(quote.gold), 10000)
    assert.equal(Math.round(quote.silver), 100)
  }
  assert.throws(() => daily({ ...fx, inr: { ...fx.inr, xau: 0 } }))
  assert.throws(() => spot(fx, silver, gold))
  assert.throws(() => spot(fx, { ...gold, updatedAt: 'bad' }, silver))
  assert.equal(usable(daily(fx)), true)
  assert.equal(usable({ ...daily(fx), date: '2001-01-01' }), false)
  assert.equal(usable({ ...daily(fx), gold: 0 }), false)
})
