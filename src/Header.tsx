import { useCatalogue } from './hooks/useCatalogue'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Bell, ChevronDown, Heart, Menu, Search, X } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { designMetal, designPath, cover } from './catalogue'
import { useTray } from './Tray'
import { Brand, Modal } from './ui'
import { EnquiryDialog } from './Enquiry'
import { contactServiceEnabled } from './visitor'

function SearchDialog({ close }: { close: () => void }) {
  const {searchDesigns} = useCatalogue()
  const [query, setQuery] = useState('')
  const matches = searchDesigns(query)
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => { search.current?.focus() }, [])
  return (
    <Modal title="Search designs" close={close}>
      <h2 className="mb-6 text-3xl">Search designs</h2>
      <input ref={search} type="search" aria-label="Search designs" placeholder="Try thushi, bangles or pearls…"
        value={query} onChange={e => setQuery(e.target.value)} />
      <div className="mt-4 max-h-[45dvh] overflow-auto">
        {!matches.length && <p className="py-4">No designs found. Try a different name or category.</p>}
        {matches.map(item => (
          <Link to={designPath(item)} key={item.id} className="flex items-center gap-4 rounded p-2 hover:bg-emerald/5">
            <img className="size-14 rounded object-contain" loading="lazy" src={cover(item)} alt="" />
            <span>{item.name}<small className="block text-stone-600">{[designMetal(item),item.category,item.code].filter(Boolean).join(' · ')}</small></span>
          </Link>
        ))}
      </div>
    </Modal>
  )
}

export function Header({ openSettings }: { openSettings: () => void }) {
  const {ranges} = useCatalogue()
  const [panel, setPanel] = useState<'search' | 'enquire' | 'menu' | 'categories' | null>(null)
  const location = useLocation()
  const { saved } = useTray()
  const header = useRef<HTMLElement>(null)
  function close() { setPanel(null) }

  useEffect(close, [location])
  useEffect(() => {
    if (panel !== 'categories' && panel !== 'menu') return
    function outside(e: Event) {
      if (!header.current?.contains(e.target as Node)) close()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [panel])

  return (
    <header ref={header} className={'site-header vault-header ' + (['/', '/home'].includes(location.pathname) ? 'at-home' : '')} onKeyDown={e => { if (e.key === 'Escape') close() }}>
      <div className="shell flex h-full items-center justify-between">
        <Brand />
        <nav className={'primary-nav ' + (panel === 'menu' ? 'is-open' : '')} aria-label="Main">
          <NavLink to="/home" className={({isActive}) => isActive || location.pathname === '/' ? 'active' : ''}>Home</NavLink>
          {['gold','silver'].filter(m=>ranges.some(r=>r.slug===m)).map(m=>
            <NavLink key={m} to={'/collections/'+m}>{m === 'gold' ? 'Gold' : 'Silver'}</NavLink>)}
          <div className="relative flex items-center">
            <NavLink end to="/collections">Collections</NavLink>
            <button className="category-toggle" aria-label="Show categories" aria-expanded={panel === 'categories'}
              onClick={() => setPanel(panel === 'categories' ? null : 'categories')}><ChevronDown size={15} /></button>
            {panel === 'categories' && (
              <div className="dropdown">
                <Link to="/collections">All Designs</Link>
                {ranges.map(r => <Link key={r.slug} to={'/collections/' + r.slug}>{r.name}</Link>)}
              </div>
            )}
          </div>
          <NavLink to="/studio">Design Studio</NavLink>
          <NavLink className="mobile-link" to="/our-story">Our Story</NavLink>
          <NavLink className="mobile-link" to="/showroom">Showroom</NavLink>
          {contactServiceEnabled && <button className="mobile-link" onClick={() => { close(); openSettings() }}><Bell size={17}/>Shop updates</button>}
          <button className="mobile-enquire button" onClick={() => setPanel('enquire')}>Enquire Now</button>
        </nav>
        <div className="header-actions flex items-center">
          <button className="icon-button" onClick={() => setPanel('search')} aria-label="Search"><Search /></button>
          <Link className="icon-button relative" to="/tray" aria-label={'My Jewellery Tray (' + saved.length + ')'}>
            <Heart />{saved.length > 0 && <span className="count">{saved.length}</span>}
          </Link>
          <button className="button enquire-button" onClick={() => setPanel('enquire')}>Enquire <ArrowUpRight size={17} /></button>
          <button className="icon-button menu-button" aria-label="Menu" aria-expanded={panel === 'menu'}
            onClick={() => setPanel(panel === 'menu' ? null : 'menu')}>{panel === 'menu' ? <X /> : <Menu />}</button>
        </div>
      </div>
      {panel === 'search' && <SearchDialog close={close} />}
      {panel === 'enquire' && <EnquiryDialog close={close} />}
    </header>
  )
}

export function Footer({ openSettings }: { openSettings: () => void }) {
  const {preview} = useCatalogue()
  return (
    <footer className="vault-footer py-11 text-ivory">
      <div className="shell">
        <div className="flex flex-wrap items-center justify-between gap-8">
          <div><Brand /><p lang="mr" className="marathi">मनस्वी ज्वेलर्स</p></div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-4 text-sm">
            <Link to="/collections">Collections</Link>
            <Link to="/studio">Design Studio</Link>
            <Link to="/compare">Compare</Link>
            <Link to="/showroom">Showroom</Link>
            <Link to="/welcome">Connect with us</Link>
            <Link to="/our-story">Our Story</Link>
            <Link to="/tray">My Jewellery Tray</Link>
            {contactServiceEnabled && <button onClick={openSettings}>Manage WhatsApp updates</button>}
          </nav>
        </div>
        <p className="mt-8 border-t border-ivory/20 pt-6 text-xs text-ivory/80">© {new Date().getFullYear()} Manasvi Jewellers{preview ? ' · AI-retouched shop photos and illustrative design studies' : ' · Illustrative campaign imagery'}</p>
      </div>
    </footer>
  )
}
