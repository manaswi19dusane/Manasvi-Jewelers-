import { useCatalogue } from './hooks/useCatalogue'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { collectionPath, cover, picture, slugify } from './catalogue'
import { SectionTitle } from './ui'
import { DesignGrid } from './Gallery'
import { ShowroomInfo } from './ShowroomInfo'
import { Vault } from './Vault'
import { useStaticView } from './performance'

function Wedding() {
  const {ranges,inCollection} = useCatalogue()
  const wedding = ranges.find(range => range.slug === 'wedding')
  const [selected, setSelected] = useState('')
  const active = selected && inCollection('wedding', selected)[0]
  const next = selected && inCollection('wedding', selected)[1]
  const photograph = active ? cover(active) : wedding?.cover || picture('wedding')
  const inset = next ? cover(next) : active ? picture(active.photos[1] || active.photos[0]) : picture('saptapadi')
  return <section id="wedding" className="bridal-edit" data-chapter="">
    <div className="wedding-images" data-frame="">
      <div className="wedding-arch">
        <div data-depth="">
          <motion.img key={photograph} initial={{opacity: .45}} animate={{opacity: 1}} transition={{duration: .5}}
            loading="lazy" src={photograph} alt={active ? active.name : 'A gold coin haar with jhumkas on champagne silk'}/>
        </div>
      </div>
      <motion.img key={inset} initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} transition={{duration: .55}}
        loading="lazy" className="wedding-inset" src={inset} alt={active ? 'Second view of ' + selected : 'Gold wedding bands'}/>
    </div>
    <div className="wedding-story">
      <p data-line="" className="vault-date"><span/>The wedding edit</p>
      <h2 data-line="">Wedding <em>Collection</em></h2>
      <p data-line="">Choose a piece to explore, then save the designs you love to your wedding shortlist.</p>
      <div className="wedding-links" data-line="" aria-label="Preview wedding jewellery">
        {wedding?.filters.map(name => <button key={name} aria-pressed={selected === name}
          onClick={() => setSelected(name === selected ? '' : name)}>{name}</button>)}
      </div>
      <Link className="vault-cta" to={'/collections/wedding' + (selected ? '/' + slugify(selected) : '')}>
        {selected ? 'Explore ' + selected : 'Explore Wedding'} <ArrowRight size={19}/>
      </Link>
    </div>
  </section>
}

function MetalShowcases() {
  const {ranges} = useCatalogue()
  const metals = ranges.filter(range=>range.slug==='gold' || range.slug==='silver')
  if (!metals.length) return null
  return <div className="metal-showcases" data-chapter="">
    {metals.map(({slug,filters,cover:banner})=>{
      const isGold = slug==='gold'
      const path = '/collections/'+slug
      return <section key={slug} data-frame="" className={'metal-scene '+slug} aria-label={isGold?'Gold jewellery':'Silver jewellery'}>
        <div data-depth=""><img src={banner || picture(isGold ? 'bangles' : 'silver')} loading="lazy" alt=""/></div>
        <div className="metal-caption">
          <p lang="mr">{isGold ? 'सोन्याचे दागिने' : 'चांदीचे दागिने'}</p>
          <h2><Link to={path}>{isGold?'Gold':'Silver'} Jewellery <ArrowUpRight/></Link></h2>
          <nav aria-label={slug+' highlights'}>
            {filters.slice(0,3).map(label=><Link key={label} to={path+'/'+slugify(label)}>
              {label==='Silver rings' ? 'Silver Rings' : label}
            </Link>)}
          </nav>
        </div>
      </section>
    })}
  </div>
}

export default function Home() {
  const {highlights,designs,inCollection,selectDesigns,preview,images,ranges} = useCatalogue()
  const shopPhotos = inCollection('shop')
  const traditional = preview ? selectDesigns(['panna-thushi','saaj','mohanmaal','vajratik']) :
    inCollection('maharashtrian').sort((a,b)=>Number(b.featured)-Number(a.featured)).slice(0,4)
  const root = useRef<HTMLDivElement>(null)
  const still = useStaticView()
  useEffect(() => {
    if (still) return
    let dispose: (() => void) | undefined
    let active = true
    import('./scroll').then(({mountJourney}) => {
      if (active && root.current) dispose = mountJourney(root.current)
    }).catch(() => { /* The page stays fully visible without the enhancement. */ })
    return () => { active = false; dispose?.() }
  }, [still])

  return <div className="journey" ref={root}>
    <Vault />
    <div id="discover" />
    <MetalShowcases />
    {!!highlights.length && <section className="shell categories" data-chapter="">
      <SectionTitle>Explore by Category</SectionTitle>
      <div className="category-grid">
        {highlights.map(name => <Link key={name} data-frame="" to={collectionPath(name)} className="group">
          <div className="photo-frame">
            <img loading="lazy" src={images[name] || cover(designs.find(item => item.category === name)!)} alt="" />
          </div>
          <h3>{name}</h3>
        </Link>)}
      </div>
    </section>}
    {!!shopPhotos.length && <section className="featured" data-chapter="">
      <div className="shell text-center">
        <SectionTitle>From Our Shop</SectionTitle>
        <nav className="metal-shortcuts justify-center" aria-label="Shop photo categories">
          {ranges.find(range => range.slug === 'shop')?.filters.map(category =>
            <Link key={category} to={'/collections/shop/' + slugify(category)}>{category}</Link>
          )}
        </nav>
        <DesignGrid items={shopPhotos.slice(0,4)} />
        <Link className="button outline-button mt-9" to="/collections/shop">View all shop designs <ArrowRight size={17}/></Link>
      </div>
    </section>}
    {!!designs.filter(item=>item.featured).length && <section className="shell subpage" data-chapter="">
      <SectionTitle>Featured Designs</SectionTitle>
      <DesignGrid items={designs.filter(item=>item.featured).slice(0,4)} />
    </section>}
    {ranges.some(r=>r.slug==='wedding') && <Wedding />}
    {!!traditional.length && <section className="shell subpage text-center" data-chapter="">
      <SectionTitle>Traditional Maharashtrian Collection</SectionTitle>
      <DesignGrid items={traditional}/>
      <Link to="/collections/maharashtrian" className="button outline-button mt-9">Explore the Collection <ArrowRight size={17}/></Link>
    </section>}

    {!!inCollection('new-arrivals').length && <section className="featured" data-chapter="">
      <div className="shell text-center">
        <SectionTitle>New Arrivals</SectionTitle>
        <DesignGrid items={inCollection('new-arrivals').slice(0,4)} />
        <Link to="/collections/new-arrivals" className="button outline-button mt-9">View New Arrivals <ArrowRight size={17}/></Link>
      </div>
    </section>}
    <section className="shell custom-block" data-chapter="">
      <img data-frame="" src={picture('mandir-detail')} alt="Finely sculpted lotus on a gold temple pendant" loading="lazy" />
      <div>
        <p data-line="" className="eyebrow">Custom Design Studio</p>
        <h2 data-line="">A piece of your own</h2>
        <p data-line="">Bring a sketch or a photograph. Mark the details you want to change and prepare a personal design brief for the showroom.</p>
        <Link to="/studio" className="button">Enter the Studio <ArrowRight size={18} /></Link>
      </div>
    </section>
    <ShowroomInfo />
  </div>
}
