import { useCatalogue } from './hooks/useCatalogue'
import { useContext, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Bell, Check, LoaderCircle, MessageCircle, Smartphone, UserRound } from 'lucide-react'
import { consentText, indiaPhone, validateContact } from '../shared/contact.mjs'
import { Modal } from './ui'
import { contactServiceEnabled, Visitor, type Customer } from './visitor'
import './welcome.css'

function Lotus() {
  return (
    <svg className="welcome-lotus" viewBox="0 0 42 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 19Q11 10 21 1Q31 10 21 19ZM21 19Q9 18 9 6Q13 6 16 9M21 19Q33 18 33 6Q29 6 26 9" />
      <path d="M17 19Q9 20 2 12Q7 11 11 13M25 19Q33 20 40 12Q35 11 31 13M21 18V9" />
      <path d="m21 19 2 2-2 2-2-2Z" fill="currentColor" />
    </svg>
  )
}

async function post(path: string, body: object) {
  const response = await fetch('/api/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
  })
  if (!response.ok || !(await response.json()).ok) throw Error('Request failed')
}

function ContactForm({ finish, welcome = false }: { finish: (contact: Customer | null) => void, welcome?: boolean }) {
  const visitor = useContext(Visitor)
  const [name, setName] = useState(visitor?.name ?? '')
  const [phone, setPhone] = useState(visitor?.phone.slice(3) ?? '')
  const [whatsapp, setWhatsapp] = useState(visitor?.whatsapp.slice(3) ?? '')
  const [same, setSame] = useState(visitor?.phone === visitor?.whatsapp)
  const [updates, setUpdates] = useState(visitor?.updates ?? false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const result = validateContact({ name, phone, whatsapp: same ? phone : whatsapp, updates })
    setErrors(result.errors)
    if (Object.keys(result.errors).length) return
    setBusy(true)
    try {
      await post('contact', result.contact)
      finish(result.contact)
    } catch {
      setErrors({ form: 'We couldn’t confirm your details. Please retry or browse as a guest.' })
    } finally { setBusy(false) }
  }
  function phoneField(other: boolean) {
    const label = other ? 'WhatsApp number' : 'Mobile number'
    const error = other ? errors.whatsapp : errors.phone
    return (
      <label className="contact-field">
        <span>{label}</span>
        <span className="contact-input">
          {other ? <MessageCircle /> : <Smartphone />}
          <input type="tel" inputMode="tel" autoComplete={other ? 'off' : 'tel-national'} maxLength={20}
            placeholder={other ? 'Enter WhatsApp number' : 'Enter mobile number'}
            value={other ? whatsapp : phone} onChange={e => {
              if (other || same) setUpdates(false)
              if (other) setWhatsapp(e.target.value)
              else setPhone(e.target.value)
            }}
            aria-label={label} aria-invalid={!!error} />
        </span>
        {error && <small role="alert">{error}</small>}
      </label>
    )
  }
  return (
    <form onSubmit={submit} className="contact-form" onChange={() => setErrors({})}>
      <fieldset disabled={busy}>
        <label className="contact-field">
          <span>Full name</span>
          <span className="contact-input">
            <UserRound />
            <input autoComplete="name" maxLength={80} value={name} aria-invalid={!!errors.name} aria-label="Full name"
              onChange={e => setName(e.target.value)} placeholder="Enter your name" />
          </span>
          {errors.name && <small role="alert">{errors.name}</small>}
        </label>
        {phoneField(false)}
        <label className="preference">
          <input type="checkbox" checked={same} onChange={e => { setSame(e.target.checked); setUpdates(false) }} />
          Use this number for WhatsApp
        </label>
        {!same && phoneField(true)}
        <label className="preference">
          <input type="checkbox" checked={updates} onChange={e => setUpdates(e.target.checked)} />
          <span>{consentText}</span>
        </label>
        <p className="contact-note">We save your details. Use Manage WhatsApp updates to stop messages anytime.</p>
        {visitor?.updates && visitor.whatsapp !== indiaPhone(same ? phone : whatsapp) &&
          <p className="contact-note">To stop updates on your previous number, unsubscribe it separately.</p>}
        {errors.form && <small role="alert">{errors.form}</small>}
        <button type="submit" className="welcome-continue">
          {busy ? <><LoaderCircle className="animate-spin" /> Saving…</> :
            <>{welcome ? 'Continue' : 'Save preferences'} <ArrowRight size={19} /></>}
        </button>
        {welcome && <button type="button" className="guest-link" onClick={() => finish(null)}>Continue as Guest</button>}
      </fieldset>
    </form>
  )
}

export function Welcome({ onEnter }: { onEnter: (visitor: Customer | null) => void }) {
  const {shop} = useCatalogue()
  const navigate = useNavigate()
  return (
    <main className="welcome">
      <div className="welcome-photo">
        <img src="/images/welcome-thushi.webp" fetchPriority="high" alt="Traditional gold thushi with a ruby-red centre on ivory silk" />
        <div className="monogram" aria-hidden="true">
          <span className="initial" />
          <span className="family-name">Dusane’s</span>
          <span className="brand-name">Manasvi</span>
          <span className="brand-line">Jewellers</span>
        </div>
        <span className="glint" /><span className="glint second" /><span className="glint third" />
      </div>
      <section className="welcome-panel">
        <div className="welcome-content">
          <h1>Welcome to Dusane’s<br />Manasvi Jewellers</h1>
          <div className="welcome-divider"><Lotus /></div>
          <p className="welcome-opening">Grand opening · {shop.opening}</p>
          {contactServiceEnabled
            ? <ContactForm welcome finish={visitor => { onEnter(visitor); navigate('/home') }} />
            : <button className="welcome-continue" onClick={() => navigate('/home')}>Explore the showroom <ArrowRight size={19} /></button>}
        </div>
      </section>
    </main>
  )
}

export function Preferences({ close, save }: { close: () => void, save: (customer: Customer | null) => void }) {
  const visitor = useContext(Visitor)
  const [mode, setMode] = useState<'edit' | 'stop' | 'saved' | 'stopped'>('edit')
  const [number, setNumber] = useState(visitor?.whatsapp.slice(3) ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function stop(event: FormEvent) {
    event.preventDefault()
    const whatsapp = indiaPhone(number)
    if (!whatsapp) return setError('Enter a valid 10-digit Indian mobile number.')
    setBusy(true)
    try {
      await post('unsubscribe', { whatsapp })
      if (visitor?.whatsapp === whatsapp) save({ ...visitor, updates: false })
      setMode('stopped')
    } catch { setError('Could not confirm your request. Please try again.') }
    finally { setBusy(false) }
  }
  return (
    <Modal title="Shop updates" close={close}>
      <h2 className="mb-5 flex items-center gap-3 text-3xl"><Bell size={24} />Shop updates</h2>
      {mode === 'edit' && <>
        <ContactForm finish={data => { save(data); setMode('saved') }} />
        <button className="guest-link" onClick={() => setMode('stop')}>Stop WhatsApp updates</button>
      </>}
      {mode === 'stop' && <form onSubmit={stop}>
        <label>WhatsApp number to unsubscribe
          <input type="tel" value={number} onChange={e => setNumber(e.target.value)} />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="button mt-5" disabled={busy}>Stop updates</button>
      </form>}
      {(mode === 'saved' || mode === 'stopped') && <>
        <p role="status" className="flex gap-2"><Check />{mode === 'saved' ? 'Your preferences have been saved.' : 'Any shop updates for this number have been stopped.'}</p>
        <button className="button mt-5" onClick={close}>Done</button>
      </>}
    </Modal>
  )
}
