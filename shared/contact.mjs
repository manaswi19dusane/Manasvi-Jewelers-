export const consentText = 'Send me new designs, festival offers and shop updates from Manasvi Jewellers on WhatsApp.'

export function indiaPhone(value) {
  if (typeof value !== 'string' || value.length > 24) return ''
  const match = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(value.replace(/[\s()-]/g, ''))
  return match ? '+91' + match[1] : ''
}

export function validateContact(data) {
  const name = typeof data?.name === 'string' ? data.name.trim().replace(/\s+/g, ' ') : ''
  const phone = indiaPhone(data?.phone)
  const whatsapp = indiaPhone(data?.whatsapp)
  /** @type {Record<string, string>} */
  const errors = {}
  if (!/\p{L}/u.test(name) || name.length > 80) errors.name = 'Please enter your name.'
  if (!phone) errors.phone = 'Enter a valid 10-digit Indian mobile number.'
  if (!whatsapp) errors.whatsapp = 'Enter a valid WhatsApp number.'
  if (typeof data?.updates !== 'boolean') errors.updates = 'Check your notification preference.'
  return { errors, contact: { name, phone, whatsapp, updates: data?.updates === true } }
}
