import { useCatalogue } from './hooks/useCatalogue'
import { useContext, useState } from 'react'
import { Visitor } from './visitor'
import { Check, Copy, Mail, MessageCircle } from 'lucide-react'
import { cover, type Design } from './catalogue'
import { Modal } from './ui'

const email = import.meta.env.VITE_ENQUIRY_EMAIL?.trim()


export function EnquiryForm({ item, subject: initial }: { item?: Design, subject?: string }) {
  const {categories, shop} = useCatalogue()
  const number = (shop.whatsapp || import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '')
  const useMail = !number && !!email
  const visitor = useContext(Visitor)
  const [name, setName] = useState(visitor?.name ?? '')
  const [phone, setPhone] = useState(visitor?.phone ?? '')
  const [selection, setSelection] = useState(initial ?? 'Custom jewellery')
  const [notes, setNotes] = useState('')
  const [copyState, setCopyState] = useState<'ready' | 'copied' | 'manual'>('ready')
  const subject = item ? item.name + ' (' + item.code + ')' : selection.toLowerCase()
  const message = [
    'Namaste Manasvi Jewellers,' + (name.trim() ? ' my name is ' + name.trim() + '.' : ''),
    'I would like to enquire about ' + subject + '.',
    notes.trim(),
    phone.trim() && 'Contact number: ' + phone.trim(),
  ].filter(Boolean).join('\n')
  const destination = useMail
    ? 'mailto:' + email + '?subject=' + encodeURIComponent('Enquiry about ' + subject) + '&body=' + encodeURIComponent(message)
    : 'https://wa.me/' + number + '?text=' + encodeURIComponent(message)

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message)
      setCopyState('copied')
    } catch {
      setCopyState('manual')
    }
  }

  return (
    <div className="enquiry grid gap-5" onChange={() => setCopyState('ready')}>
      {item ? (
        <div className="flex items-center gap-4">
          <img src={cover(item)} alt="" className="w-16 rounded-md" />
          <h3 className="text-xl">{item.name} · {item.code}</h3>
        </div>
      ) : (
        <label>Interested in
          <select value={selection} onChange={e => setSelection(e.target.value)}>
            {['Custom jewellery', ...categories, 'General information', 'Showroom visit'].map(option => <option key={option}>{option}</option>)}
          </select>
        </label>
      )}
      <label>Your name <span>(optional)</span>
        <input value={name} autoComplete="name" maxLength={80} onChange={e => setName(e.target.value)} placeholder="Enter your name" />
      </label>
      <label>Contact number <span>(optional)</span>
        <input type="tel" value={phone} autoComplete="tel" maxLength={20} onChange={e => setPhone(e.target.value)} placeholder="Your preferred number" />
      </label>
      <label>Design preferences <span>(optional)</span>
        <textarea rows={4} maxLength={600} value={notes} onChange={e => setNotes(e.target.value)}
          placeholder="Tell us about your occasion, favourite motifs or changes you have in mind…" />
      </label>
      <div className="flex flex-wrap gap-3">
        <a className="button flex-auto" href={destination} target={useMail ? undefined : '_blank'} rel="noopener noreferrer">
          {useMail ? <Mail size={19} /> : <MessageCircle size={19} />}
          {useMail ? 'Open Email Draft' : number ? 'Enquire on WhatsApp' : 'Share via WhatsApp'}
        </a>
        <button className="button outline-button flex-auto" onClick={copyMessage}>
          {copyState === 'copied' ? <Check size={18} /> : <Copy size={18} />}
          {copyState === 'copied' ? 'Copied' : 'Copy Enquiry'}
        </button>
      </div>
      <p role="status" className="text-sm text-stone-600">
        {copyState === 'manual' ? 'Select and copy your enquiry below.' :
          !number && !email ? 'Choose the Manasvi Jewellers contact in WhatsApp, or copy your enquiry to share it yourself.'
          : 'Review your message in ' + (useMail ? 'your email app' : 'WhatsApp') + ' before sending.'}
      </p>
      {copyState === 'manual' && <textarea aria-label="Your enquiry" readOnly rows={5} value={message} onFocus={e => e.target.select()} />}
    </div>
  )
}

export function EnquiryDialog({ item, close, subject }: { item?: Design, subject?: string, close: () => void }) {
  return (
    <Modal close={close} title="Enquire Now">
      <h2 className="mb-6 text-3xl">Enquire Now</h2>
      <EnquiryForm item={item} subject={subject} />
    </Modal>
  )
}
