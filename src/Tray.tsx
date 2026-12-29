import { useCatalogue } from './hooks/useCatalogue'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Check, Columns3, Heart, Share2, Copy, MessageCircle } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { type Design } from './catalogue'
import { Modal } from './ui'

export type Combination = { name: string, ids: string[] }
type TrayData = { saved: string[], lists: Combination[], compare: string[] }
const key = import.meta.env.VITE_SUPABASE_URL && import.meta.env.MODE !== 'showcase' ? 'manasvi.tray.v1.' + import.meta.env.VITE_SUPABASE_URL : 'manasvi.tray.v1'

function read(clean: (ids:unknown)=>string[]): TrayData {
  try {
    const data = JSON.parse(localStorage.getItem(key) || 'null') ??
      { saved: JSON.parse(localStorage.getItem('manasvi.favourites') || '[]') }
    const saved = clean(data.saved)
    const lists: Combination[] = []
    if (Array.isArray(data.lists)) for (const list of data.lists) {
      const ids = clean(list?.ids).filter(id => saved.includes(id))
      if (ids.length && typeof list.name === 'string') lists.push({ name: list.name, ids })
    }
    return { saved, lists, compare: clean(data.compare).slice(0, 3) }
  } catch {
    return { saved: [], lists: [], compare: [] }
  }
}

function useTrayState() {
  const {selectDesigns} = useCatalogue()
  const clean = (ids: unknown) => Array.isArray(ids) ? selectDesigns(ids).map(item => item.id) : []
  const [data, setData] = useState(()=>read(clean))
  const [temporary, setTemporary] = useState(false)
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (!event.key || event.key === key) setData(read(clean))
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  function update(changes: Partial<TrayData>) {
    const next = { ...data, ...changes }
    setData(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setTemporary(false)
    } catch { setTemporary(true) }
  }

  function add(ids: string[], name?: string) {
    const saved = clean([...data.saved, ...ids])
    const lists = name ? [...data.lists, { name, ids: clean(ids) }] : data.lists
    update({ saved, lists })
  }

  function remove(id: string) {
    const without = (ids: string[]) => ids.filter(value => value !== id)
    const lists = data.lists.map(list => ({...list, ids: without(list.ids)})).filter(list => list.ids.length)
    update({ saved: without(data.saved), lists })
  }

  return { ...data, add, remove, temporary,
    deleteList: (list: Combination) => update({ lists: data.lists.filter(entry => entry !== list) }),
    compareWith: (ids: string[]) => update({ compare: clean(ids).slice(0, 3) }),
  }
}

const Tray = createContext<ReturnType<typeof useTrayState> | null>(null)
export function useTray() { return useContext(Tray)! }
export function TrayProvider({ children }: { children: ReactNode }) {
  const state = useTrayState()
  const { pathname } = useLocation()
  return <Tray value={state}>
    {children}
    {!!state.compare.length && !['/compare','/studio','/custom-jewellery'].includes(pathname) &&
      <Link to="/compare" className="compare-link button"><Columns3 size={17} />Compare {state.compare.length}/3</Link>}
  </Tray>
}

export function SaveButton({ item, label = false }: { item: Design, label?: boolean }) {
  const { saved, add, remove } = useTray()
  const active = saved.includes(item.id)
  return (
    <button className={label ? 'button outline-button' : 'save-button'} onClick={() => active ? remove(item.id) : add([item.id])}
      aria-pressed={active} aria-label={label ? undefined : (active ? 'Remove ' : 'Save ') + item.name + (active ? ' from tray' : ' to tray')}>
      <Heart size={19} fill={active ? 'currentColor' : 'none'} />
      {label && (active ? 'Saved to My Jewellery Tray' : 'Save to My Jewellery Tray')}
    </button>
  )
}

export function CompareButton({ item }: { item: Design }) {
  const { compare, compareWith } = useTray()
  const active = compare.includes(item.id)
  const full = !active && compare.length === 3
  return full ? <Link className="tool" to="/compare">Compare full (3/3)</Link> :
    <button className="tool" aria-pressed={active} onClick={() =>
      compareWith(active ? compare.filter(id => id !== item.id) : [...compare, item.id])}>
      {active ? <Check size={16} /> : <Columns3 size={16} />}{active ? 'Comparing' : 'Compare'}
    </button>
}

export function Share({ title, path, items }: { title: string, path: string, items: Design[] }) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('')
  const link = new URL(path, location.origin).href
  const text = [title, ...items.map(item => item.name + ' · ' + item.code)].join('\n')
  const {shop} = useCatalogue()
  const number = (shop.whatsapp || import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '')
  const whatsapp = (to: string) => 'https://wa.me/' + to + '?text=' + encodeURIComponent(text + '\n' + link)
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setStatus('Link copied')
    } catch { setStatus('Select the link above to copy it.') }
  }
  return <>
    <button className="tool" onClick={() => { setStatus(''); setOpen(true) }}><Share2 size={16} />Share</button>
    {open && <Modal title="Share designs" close={() => setOpen(false)}>
      <h2 className="text-3xl">Share designs</h2>
      <p className="my-4">{title} · {items.length} {items.length === 1 ? 'design' : 'designs'}</p>
      <input readOnly value={link} aria-label="Share link" onFocus={e => e.target.select()} />
      <div className="actions my-5">
        <button className="button" onClick={copy}><Copy size={16}/>Copy link</button>
        {navigator.share && <button className="button outline-button" onClick={() =>
          navigator.share({ title, text, url: link }).catch(e => { if (e.name !== 'AbortError') setStatus('Copy the link to share it.') })
        }>Share via…</button>}
        <a className="tool" target="_blank" rel="noreferrer" href={whatsapp('')}><MessageCircle size={18}/>WhatsApp</a>
        {number && <a className="tool" href={whatsapp(number)} target="_blank" rel="noreferrer">Share with showroom</a>}
      </div>
      <p role="status">{status}</p>
      {!number && <small>Choose family or the showroom in WhatsApp.</small>}
      {['localhost','127.0.0.1'].includes(location.hostname) && <p className="mt-2 text-sm">Local preview links work only on this device.</p>}
    </Modal>}
  </>
}
