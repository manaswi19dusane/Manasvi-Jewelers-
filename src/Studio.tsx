import { useCatalogue } from './hooks/useCatalogue'
import { useContext, useEffect, useRef, useState, type MouseEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Copy, ImagePlus, Printer, X } from 'lucide-react'
import { indiaPhone } from '../shared/contact.mjs'
import { cover, picture } from './catalogue'
import { Visitor } from './visitor'

import { prepareReferences, type Mark, type Reference } from './references'
const steps = ['References', 'Personalise', 'Review']

function ReferenceImage({ photo, mark }: { photo: Reference, mark?: (point: Mark) => void }) {
  function place(event: MouseEvent) {
    const box = event.currentTarget.getBoundingClientRect()
    const x = event.detail ? (event.clientX - box.left) / box.width * 100 : 50
    const y = event.detail ? (event.clientY - box.top) / box.height * 100 : 50
    mark?.({ x, y, note: '' })
  }
  const content = <>
    <img src={photo.src} alt={photo.label}/>
    {photo.marks.map((point,i) => <span key={i} style={{left: point.x + '%', top: point.y + '%'}}>{i+1}</span>)}
  </>
  return <div className="reference-frame">
    {mark ? <button className="marked" aria-label="Mark a modification on the photo" onClick={place}>{content}</button>
      : <div className="marked">{content}</div>}
  </div>
}

export default function Studio() {
  const {findDesign,studioCategories} = useCatalogue()
  const visitor = useContext(Visitor)
  const [query] = useSearchParams()
  const design = findDesign(query.get('design') ?? undefined)
  const [photos, setPhotos] = useState<Reference[]>(() => design ?
    [{ src: cover(design), label: design.name + ' · ' + design.code, marks: [] }] : [])
  const [active, setActive] = useState(0)
  const [step, setStep] = useState(0)
  const [category, setCategory] = useState(design?.category ?? '')
  const [notes, setNotes] = useState('')
  const [name, setName] = useState(visitor?.name ?? '')
  const [phone, setPhone] = useState(visitor?.phone ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const urls = useRef(new Set<string>())
  const mounted = useRef(true)
  const current = photos[active]
  useEffect(() => {
    mounted.current = true
    const owned = urls.current
    return () => { mounted.current = false; owned.forEach(url => URL.revokeObjectURL(url)); owned.clear() }
  }, [])

  function go(index: number) {
    setError('')
    setCopied(false)
    setStep(index)
    window.scrollTo(0, 0)
  }

  async function upload(files: File[]) {
    setError('')
    setBusy(true)
    try {
      const additions = await prepareReferences(files, photos.length)
      if (!mounted.current) {
        additions.forEach(({src}) => URL.revokeObjectURL(src))
        return
      }
      additions.forEach(({src}) => urls.current.add(src))
      setActive(photos.length)
      setPhotos(existing => [...existing, ...additions])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Try another file.')
    } finally { setBusy(false) }
  }

  function removePhoto() {
    if (urls.current.delete(current.src)) URL.revokeObjectURL(current.src)
    setPhotos(photos.filter(p => p !== current))
    setActive(Math.max(0, active - 1))
    setError('')
  }

  function editMarks(marks: Mark[]) {
    setPhotos(photos.map(p => p === current ? { ...p, marks } : p))
  }

  const brief = [
    'Manasvi Jewellers · Custom design enquiry', name.trim(), indiaPhone(phone), category, notes.trim(),
    ...photos.flatMap((photo,i) => ['Reference ' + (i+1) + ' · ' + photo.label,
      ...photo.marks.map((m,j) => 'Mark ' + (j+1) + ' (' + Math.round(m.x) + '%, ' + Math.round(m.y) + '%) ' + m.note)]),
  ].join('\n')

  return <section className="shell subpage studio">
    <h1 className="page-title">Custom Design Studio</h1>
    <ol className="steps">
      {steps.map((label,i) => <li key={label} aria-current={step === i ? 'step' : undefined}>0{i+1} · {label}</li>)}
    </ol>
    <motion.div key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{duration: .32}}>
      {step === 0 && <div className="split">
        <div>
          {current ? <ReferenceImage photo={current} mark={point => editMarks([...current.marks, point])}/> :
            <img className="story-photo" src={picture('saaj-detail')} alt="Floral Kolhapuri Saaj pendant"/>}
          <div className="actions mt-4">
            {photos.map((p,i) => <button className="thumb" aria-pressed={i === active} key={p.src} disabled={busy} onClick={() => setActive(i)}>
              <img src={p.src} alt={'View reference ' + (i+1)}/>
            </button>)}
            {current && <button className="tool" disabled={busy} onClick={removePhoto}><X size={16}/>Remove photo</button>}
          </div>
        </div>
        <div>
          <p className="eyebrow">Your inspiration</p>
          <h2 className="text-3xl">{current ? 'Mark the details' : 'Start with a photograph'}</h2>
          <p>{current ? 'Tap the photograph to pin each detail you would like to change. Add a note beside its number.' :
            'Choose a favourite design, a family heirloom or a sketch. You can also start with a written description.'}</p>
          {current?.marks.map((m,i) => <div className="pin-row" key={i}>
            <b>{i+1}</b>
            <input aria-label={'Change ' + (i+1)} maxLength={180} placeholder="Describe the change" value={m.note}
              onChange={e => editMarks(current.marks.map((point,j) => j === i ? {...point, note: e.target.value} : point))}/>
            <button className="icon-button" aria-label={'Remove mark ' + (i+1)}
              onClick={() => editMarks(current.marks.filter((_,j) => j !== i))}><X size={17}/></button>
          </div>)}
          <label className="upload">
            <ImagePlus size={22}/>{busy ? 'Preparing photos…' : 'Add reference photos'}
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy}
              onChange={e => {
                const files = Array.from(e.target.files ?? [])
                if (files.length) void upload(files)
                e.target.value = ''
              }}/>
          </label>
          <small>Up to six images · JPG, PNG or WebP · 10 MB each</small>
          <button disabled={busy} className="button mt-6 w-full" onClick={() => go(1)}>Personalise <ArrowRight size={17}/></button>
        </div>
      </div>}
      {step === 1 && <form className="form-card enquiry mx-auto grid max-w-2xl gap-5" onSubmit={e => {
        e.preventDefault()
        if (!notes.trim()) return setError('Describe the design you would like.')
        if (!/\p{L}/u.test(name)) return setError('Please enter your name.')
        if (!indiaPhone(phone)) return setError('Enter a valid 10-digit Indian mobile number.')
        go(2)
      }}>
        <h2 className="text-3xl">Tell us about your design</h2>
        <label>Jewellery category
          <select required value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">Select a category</option>
            {studioCategories.map(c => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Customisation requirements
          <textarea required maxLength={2000} rows={5} placeholder="For example, keep the peacock motif and replace the red stones with green ones." value={notes} onChange={e => setNotes(e.target.value)}/>
        </label>
        <label>Your name<input required autoComplete="name" maxLength={80} value={name} onChange={e => setName(e.target.value)}/></label>
        <label>Mobile number<input required type="tel" placeholder="+91" autoComplete="tel" maxLength={24} value={phone} onChange={e => setPhone(e.target.value)}/></label>
        <div className="actions justify-between">
          <button type="button" className="tool" onClick={() => go(0)}><ArrowLeft size={16}/>References</button>
          <button className="button">Prepare enquiry <ArrowRight size={16}/></button>
        </div>
      </form>}
      {step === 2 && <div className="brief form-card mx-auto max-w-3xl">
        <h2 className="text-3xl">Manasvi Jewellers · {category}</h2>
        <p className="my-4">{name} · {indiaPhone(phone)}</p>
        <p className="whitespace-pre-wrap">{notes}</p>
        {photos.map((photo,i) => <figure key={photo.src}>
          <ReferenceImage photo={photo}/>
          <figcaption>
            <b>Reference {i+1} · {photo.label}</b>
            {photo.marks.map((point,j) => <p key={j}>{j+1}. {point.note || 'Marked for discussion'}</p>)}
          </figcaption>
        </figure>)}
        <div className="actions mt-7">
          <button className="tool" onClick={() => go(1)}><ArrowLeft size={17}/>Edit details</button>
          <button className="button outline-button" onClick={async () => {
            try { await navigator.clipboard.writeText(brief); setCopied(true) }
            catch { setError('Select the details to copy manually or use Print.') }
          }}><Copy size={16}/>{copied ? 'Text copied' : 'Copy text'}</button>
          <button className="button" onClick={() => window.print()}><Printer size={17}/>Print or save PDF</button>
        </div>
      </div>}
    </motion.div>
    {error && <p role="alert" className="mt-5 text-center text-red-800">{error}</p>}
    <p className="mt-6 text-center text-sm text-stone-600">Nothing is sent. Your photos and details stay in this tab until you leave the studio.</p>
  </section>
}
