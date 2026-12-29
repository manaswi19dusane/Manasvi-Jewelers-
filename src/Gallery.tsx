import { useCatalogue } from './hooks/useCatalogue'
import { motion } from 'motion/react'
import { useStaticView } from './performance'
import { useRef, useState, type PointerEvent } from 'react'
import { ArrowRight, MessageCircle, PencilRuler, ZoomIn, ZoomOut } from 'lucide-react'
import { Link, Navigate, NavLink, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { classifyMetal, cover, designMetal, designPath, isShopPhoto, metalNames, photoLabel, picture, previewNote, prioritiseSilver, slugify, type Design, type Metal } from './catalogue'
import { CompareButton, SaveButton, Share } from './Tray'
import { EnquiryDialog } from './Enquiry'
import { SectionTitle } from './ui'

export function DesignGrid({ items, initialCount = 16 }: { items: Design[], initialCount?: number }) {
  const still = useStaticView()
  const [extra, setExtra] = useState(0)
  // In the showcase, new photos follow the existing designs. Keep them visible on scroll.
  const count = items.some(isShopPhoto) ? items.length : initialCount + extra
  const [transitionId,setTransitionId] = useState('')
  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (still || event.pointerType !== 'mouse') return
    const frame = event.currentTarget
    const {top, left, width, height} = frame.getBoundingClientRect()
    frame.style.setProperty('--rx', (0.5 - (event.clientY - top) / height) * 8 + 'deg')
    frame.style.setProperty('--ry', ((event.clientX - left) / width - 0.5) * 8 + 'deg')
  }
  if (!items.length) return <div className="empty">No designs in this selection yet.</div>
  return <>
    <div className="design-grid grid grid-cols-2 gap-x-4 gap-y-9 text-left md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
      {items.slice(0,count).map((item,i) => <motion.article layout={still ? false : 'position'}
        initial={still ? false : { opacity: 0, y: 14 }} animate={{opacity: 1, y: 0}}
        transition={{ duration: .4, delay: .04 * (i % 4), layout: {duration: .38} }} key={item.id} className="relative">
        <Link className="group block" to={designPath(item)} viewTransition={!still}
          onClick={() => setTransitionId(item.id)}>
          <div className="tilt-frame" onPointerMove={tilt} onPointerLeave={event => {
            event.currentTarget.style.removeProperty('--rx')
            event.currentTarget.style.removeProperty('--ry')
          }}>
            <div className="photo-frame" style={{ viewTransitionName: !still && item.id === transitionId ? 'design-' + item.id : undefined }}>
              <img loading="lazy" src={cover(item)} alt="" className={isShopPhoto(item) ? 'shop-photo' : undefined} />
            </div>
          </div>
          <h3 className="mt-4 text-lg sm:text-2xl">{item.name}</h3>
        </Link>
        <SaveButton item={item} />
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-1 text-xs">
          <span className="tracking-wider text-stone-600">{[designMetal(item), item.code].filter(Boolean).join(' · ')}</span>
          <CompareButton item={item} />
        </div>
        {isShopPhoto(item) && <p className="mt-1 text-xs text-stone-600">{photoLabel(item)}</p>}
      </motion.article>)}
    </div>
    {items.length > count && <div className="mt-8 text-center"><button className="button outline-button"
      onClick={() => setExtra(n => n+16)}>Show more designs</button></div>}
  </>
}

function MetalGroup({metal,items,compact}: {metal: Metal, items: Design[], compact:boolean}) {
  const {ranges} = useCatalogue()
  const range = ranges.find(r=>r.slug===metal)
  if (!items.length) return null
  return <section className="metal-group" aria-label={metalNames[metal]+' jewellery'}>
    <div className="metal-group-title">
      <h2><i className={'metal-dot '+metal}/>{metalNames[metal]} Jewellery</h2>
      {range && <Link to={'/collections/'+metal}>All {metalNames[metal]} <ArrowRight size={16}/></Link>}
    </div>
    {compact && !!range?.filters.length && <nav className="metal-shortcuts" aria-label={metal+' categories'}>
      {range.filters.slice(0,4).map(f=><Link key={f} to={'/collections/'+metal+'/'+slugify(f)}>{f==='Silver rings'?'Silver Rings':f}</Link>)}
    </nav>}
    <DesignGrid items={metal==='silver' ? prioritiseSilver(items) : items} initialCount={compact?4:16}/>
  </section>
}

export function Collections() {
  const {ranges,categories,designs,inCollection,searchDesigns} = useCatalogue()
  const { slug, filter } = useParams()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  function setQuery(value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set('q',value)
    else next.delete('q')
    setParams(next,{replace:true,preventScrollReset:true})
  }
  const range = ranges.find(r => r.slug === slug)
  const category = categories.find(name => slugify(name) === slug)
  const tag = range?.filters.find(name => slugify(name) === filter)
  if (slug === 'shop' && !range) {
    const destination = filter && categories.some(name => slugify(name) === filter)
      ? '/collections/' + filter : '/collections'
    return <Navigate to={destination + '?q=MJ-P'} replace />
  }
  if ((slug && !range && !category) || (filter && !tag)) return <Missing />
  const matching = range ? inCollection(range.slug, tag) : designs.filter(d => !category || d.category === category)
  const results = new Set(searchDesigns(query))
  const items = matching.filter(item => results.has(item))
  const metal = slug === 'gold' || slug === 'silver' ? slug : undefined
  const silver = items.filter(d=>classifyMetal(d.metal)==='silver')
  const gold = items.filter(d=>classifyMetal(d.metal)==='gold')
  const other = items.filter(d=>!classifyMetal(d.metal))
  const compact = !slug && !query.trim()
  const note = previewNote(items)
  return <section className="shell subpage catalogue-page">
    <h1 className="page-title">{metal ? metalNames[metal]+' Jewellery' : range?.name ?? category ?? 'All Collections'}</h1>
    <div className="collection-tools">
      <label>Search designs<input type="search" value={query} placeholder="Name, metal or design ID" onChange={e => setQuery(e.target.value)}/></label>
      <label>Collection<select value={range?.slug ?? ''} onChange={e => navigate('/collections/' + e.target.value)}>
        <option value="">All collections</option>
        {ranges.map(r => <option key={r.slug} value={r.slug}>{r.name}</option>)}
      </select></label>
      {!range && <label>Category<select value={slug ?? ''} onChange={e => navigate('/collections/' + e.target.value)}>
        <option value="">All categories</option>
        {categories.map(c => <option key={c} value={slugify(c)}>{c}</option>)}
      </select></label>}
    </div>
    {!!range?.filters.length && <nav className="filters" aria-label="Filter designs">
      <NavLink end to={'/collections/' + slug}>{metal ? 'All '+metalNames[metal] : 'All'}</NavLink>
      {range.filters.map(name => <NavLink key={name} to={'/collections/' + slug + '/' + slugify(name)}>{name === 'Silver rings' ? 'Silver Rings' : name}</NavLink>)}
    </nav>}
    <p className="mb-6 text-center text-sm text-stone-600">{items.length} {items.length === 1 ? 'design' : 'designs'}{note && ' · ' + note}</p>
    {metal || !items.length ? <DesignGrid items={items}/> : <>
      <MetalGroup items={silver} metal="silver" compact={compact}/>
      <MetalGroup items={gold} metal="gold" compact={compact}/>
      {!!other.length && <DesignGrid items={other}/>}
    </>}
  </section>
}

function Magnifier({ item }: { item: Design }) {
  const still = useStaticView()
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(false)
  const [lens, setLens] = useState(false)
  const area = useRef<HTMLButtonElement>(null)
  const photo = picture(item.photos[index])
  function position(e: PointerEvent<HTMLButtonElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const clamp = (n: number) => Math.min(1, Math.max(0, n))
    const x = clamp((e.clientX - box.left)/box.width)
    const y = clamp((e.clientY - box.top)/box.height)
    const style = e.currentTarget.style
    style.setProperty('--x', x * 100 + '%')
    style.setProperty('--y', y * 100 + '%')
    const img = e.currentTarget.querySelector('img')
    if (!img?.naturalWidth) return
    const scale = 2 * Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight)
    style.setProperty('--lensSize', img.naturalWidth * scale + 'px ' + img.naturalHeight * scale + 'px')
    style.setProperty('--lensX', (0.5-x) * box.width * 2 + 'px')
    style.setProperty('--lensY', (0.5-y) * box.height * 2 + 'px')
    if (!still && e.pointerType === 'mouse') setLens(true)
  }
  return <div>
    <button ref={area} aria-label={zoom ? 'Zoom out' : 'Magnify design'} aria-pressed={zoom}
      style={{viewTransitionName: still ? undefined : 'design-' + item.id}}
      onClick={e => {
        if (!e.detail) {
          area.current?.style.setProperty('--x','50%')
          area.current?.style.setProperty('--y','50%')
        }
        setZoom(!zoom)
      }} onPointerLeave={() => setLens(false)} onPointerMove={position} onPointerDown={position} className="magnifier">
      <img key={photo} src={photo} alt={item.alt?.[index] || item.name + ', view ' + (index + 1)} />
      {lens && !zoom && <i aria-hidden="true" className="lens" style={{backgroundImage: 'url("' + photo + '")'}}/>}
      <span>{zoom ? <ZoomOut /> : <ZoomIn />}</span>
    </button>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      {item.photos.length > 1 && item.photos.map((photo, i) => <button className="thumb" key={photo} aria-pressed={index === i}
        onClick={() => { setIndex(i); setZoom(false) }}>
        <img src={picture(photo)} alt={'Show view ' + (i + 1)} />
      </button>)}
      <small className="text-stone-600">{zoom ? 'Move or drag to inspect' : isShopPhoto(item) ? photoLabel(item) + ' · Select to magnify' : item.preview ? 'AI-generated design study' : 'Select the photograph to magnify'}</small>
    </div>
  </div>
}

export function DesignPage() {
  const {ranges,designs,findDesign} = useCatalogue()
  const { id } = useParams()
  const item = findDesign(id)
  const [enquire, setEnquire] = useState(false)
  if (!item) return <Missing />
  const score = (d: Design) => Number(item.category === d.category) * 10 + Number(item.metal === d.metal) * 6 +
    Object.keys(item.collections).filter(key => d.collections[key]).length
  const related = designs.filter(d => d !== item && score(d)).sort((a,b) => score(b) - score(a)).slice(0,4)
  return <section className="shell subpage">
    <div className="split">
      <Magnifier item={item} />
      <div>
        <p className="eyebrow">{[designMetal(item),item.category,item.code].filter(Boolean).join(' · ')}</p>
        <h1>{item.name}</h1>
        {item.availability && !item.preview && <p className="mt-3 text-sm">
          {item.availability==='available' ? 'In stock' : item.availability==='on_request' ? 'Available on request' : 'Currently unavailable'}
        </p>}
        <p>{item.description}</p>
        {item.photoCredit
          ? <p className="mb-5 text-sm text-stone-600">AI-retouched reference from {item.photoCredit}. This piece is not listed as Manasvi stock.</p>
          : isShopPhoto(item) && <p className="mb-5 text-sm text-stone-600">Fine details may differ after retouching. Ask us for a current photo and availability.</p>}
        <div className="mb-6 flex flex-wrap gap-3 text-sm underline underline-offset-4">
          {ranges.filter(r => item.collections[r.slug]).map(r => <Link key={r.slug} to={'/collections/' + r.slug}>{r.name}</Link>)}
        </div>
        <div className="grid gap-3">
          <button className="button" onClick={() => setEnquire(true)}><MessageCircle size={18}/> Enquire about design</button>
          <SaveButton item={item} label />
          <Link className="button outline-button" to={'/studio?design=' + item.id}><PencilRuler size={18}/>Customise this design</Link>
        </div>
        <div className="actions mt-4">
          <CompareButton item={item} />
          <Share title="Manasvi Jewellers" path={designPath(item)} items={[item]} />
          <Link className="tool" to="/tray">My Jewellery Tray <ArrowRight size={15}/></Link>
        </div>
      </div>
    </div>
    {!!related.length && <><SectionTitle>Related Designs</SectionTitle><DesignGrid items={related} /></>}
    {enquire && <EnquiryDialog item={item} close={() => setEnquire(false)} />}
  </section>
}

export function Missing() {
  return <div className="shell subpage empty">
    <h1 className="page-title">Design unavailable</h1>
    <Link to="/collections" className="button">Explore collections</Link>
  </div>
}
