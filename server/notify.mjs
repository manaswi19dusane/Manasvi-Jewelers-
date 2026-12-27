import { openContacts } from './contacts.mjs'

// Operator-only, one approved WhatsApp template to one confirmed contact.
// No automatic send on website submission and no public HTTP send route.
export async function notify(store, id, config, request = fetch) {
  const { TWILIO_ACCOUNT_SID: account, TWILIO_AUTH_TOKEN: token,
    TWILIO_WHATSAPP_FROM: from, TWILIO_CONTENT_SID: template } = config
  if (!/^AC[a-f0-9]{32}$/i.test(account) || !token || !/^\+\d{8,15}$/.test(from) || !/^HX[a-f0-9]{32}$/i.test(template)) {
    throw new Error('Configure the Twilio account, sender and approved template first.')
  }
  const contact = store.eligible(id)
  if (!contact) throw new Error('No current opt-in for that contact.')
  const result = await request('https://api.twilio.com/2010-04-01/Accounts/' + account + '/Messages.json', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(account + ':' + token).toString('base64') },
    body: new URLSearchParams({ From: 'whatsapp:' + from, To: 'whatsapp:' + contact.whatsapp, ContentSid: template }),
    signal: AbortSignal.timeout(10000),
  })
  if (!result.ok) throw new Error('Messaging provider returned ' + result.status)
  return (await result.json()).sid
}

if (import.meta.main) {
  const id = Number(process.argv[2])
  if (!Number.isSafeInteger(id) || id < 1 || process.argv[3] !== '--confirmed-send') {
    throw new Error('Provide one verified opt-in record ID and --confirmed-send to send a shop update.')
  }
  const store = openContacts()
  try {
    console.log('Submitted to Twilio', await notify(store, id, process.env))
  } finally { store.close() }
}
