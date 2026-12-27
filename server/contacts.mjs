import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { consentText, indiaPhone, validateContact } from '../shared/contact.mjs'

export function openContacts(directory = process.env.CONTACT_DIRECTORY || '.private') {
  const memory = directory === ':memory:'
  if (!memory) mkdirSync(directory, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(memory ? ':memory:' : resolve(directory, 'contacts.sqlite'))
  db.exec(`
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL,
      whatsapp TEXT NOT NULL, updates INTEGER NOT NULL, notice TEXT NOT NULL,
      created_at TEXT NOT NULL, withdrawn_at TEXT
    );
    CREATE INDEX IF NOT EXISTS contact_number ON contacts(whatsapp, id);
  `)
  return {
    save({name, phone, whatsapp, updates}) {
      const result = db.prepare('INSERT INTO contacts(name,phone,whatsapp,updates,notice,created_at) VALUES(?,?,?,?,?,?)')
        .run(name, phone, whatsapp, Number(updates), consentText, new Date().toISOString())
      return result.lastInsertRowid
    },
    withdraw(number) {
      db.prepare('UPDATE contacts SET withdrawn_at=? WHERE whatsapp=? AND updates=1 AND withdrawn_at IS NULL')
        .run(new Date().toISOString(), number)
    },
    eligible(id) {
      return db.prepare(`SELECT id, whatsapp FROM contacts c WHERE id=? AND updates=1 AND withdrawn_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM contacts newer WHERE newer.whatsapp=c.whatsapp AND newer.id>c.id)`).get(id)
    },
    recent() {
      return db.prepare(`SELECT id, name, phone, whatsapp, created_at,
        CASE WHEN withdrawn_at IS NOT NULL THEN 'Stopped'
          WHEN updates=1 THEN 'Requested' ELSE 'No' END AS whatsapp_updates
        FROM contacts WHERE id IN (SELECT MAX(id) FROM contacts GROUP BY whatsapp)
        ORDER BY id DESC`).all()
    },
    close() { db.close() },
  }
}

if (import.meta.main) {
  const store = openContacts()
  try {
    const rows = store.recent()
    const id = Number(process.argv[2])
    if (id) {
      const record = rows.find(row => row.id === id)
      if (record) console.table([record])
      else console.log('No current contact with that ID.')
    } else {
      console.table(rows.map(({id, whatsapp, created_at, whatsapp_updates}) => ({
        id, ending: whatsapp.slice(-4), created_at, whatsapp_updates,
      })))
    }
  } finally { store.close() }
}

// No public customer lookup or outbound message endpoint.
export function contactApi(directory) {
  let store
  const limits = new Map()
  return async (req, res, next) => {
    if (!['/api/contact', '/api/unsubscribe'].includes(req.url)) return next()
    function reply(status, error) {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(error ? { error } : { ok: true }))
    }
    if (req.method !== 'POST') return reply(405, 'POST required')
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return reply(415, 'JSON required')
    if (req.headers['sec-fetch-site'] === 'cross-site' ||
      (req.headers.origin && !['https://', 'http://'].some(s => req.headers.origin === s + req.headers.host))) {
      return reply(403, 'Origin not allowed')
    }
    const ip = req.socket.remoteAddress
    const now = Date.now()
    for (const [key, bucket] of limits) if (bucket.until < now) limits.delete(key)
    const bucket = limits.get(ip) || { count: 0, until: now + 60000 }
    limits.set(ip, bucket)
    if (++bucket.count > 20) return reply(429, 'Please wait a minute before retrying.')
    try {
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 2048) return reply(413, 'Form too large')
      }
      const data = JSON.parse(body)
      if (req.url === '/api/unsubscribe') {
        const whatsapp = indiaPhone(data?.whatsapp)
        if (!whatsapp) return reply(400, 'Check your WhatsApp number.')
        store ??= openContacts(directory)
        store.withdraw(whatsapp)
      } else {
        const { errors, contact } = validateContact(data)
        if (Object.keys(errors).length) return reply(400, 'Check your details.')
        store ??= openContacts(directory)
        store.save(contact)
      }
      reply(200)
    } catch (error) {
      if (error instanceof SyntaxError) return reply(400, 'Invalid form')
      reply(503, 'Could not save your request. Please try again.')
    }
  }
}
