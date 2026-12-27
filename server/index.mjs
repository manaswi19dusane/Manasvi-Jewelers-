import { createServer } from 'node:http'
import sirv from 'sirv'
import { contactApi } from './contacts.mjs'

const assets = sirv('dist', { single: true, etag: true })
const contacts = contactApi()
const port = Number(process.env.PORT || 3000)
createServer((req, res) => {
  contacts(req, res, () => assets(req, res))
}).listen(port, process.env.HOST || '127.0.0.1', () => console.log('Showroom listening on port', port))
