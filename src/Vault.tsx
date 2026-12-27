import { useCatalogue } from './hooks/useCatalogue'
import { useContext, useEffect, useRef, useState, type PointerEvent } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, Pause, Play, Sparkles } from 'lucide-react'
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import { Link } from 'react-router-dom'
import { picture } from './catalogue'
import { Visitor } from './visitor'
import { Looks } from './Looks'
import { useStaticView } from './performance'

const scenes = [
  {
    art: 'vault', description: 'Peacock necklace design displayed in a gilded Maratha arch',
    line: 'The Manasvi', accent: 'Jewellery Vault',
    copy: 'An intimate journey through the gold, silver and heritage of Maharashtra.',
    link: '/collections', action: 'Explore Collections',
  },
  {
    art: 'bangles', description: 'A pair of floral patlya on deep green silk',
    line: 'Sculpted', accent: 'in Gold',
    copy: 'Follow the engraved flowers around the curve of a traditional patlya.',
    link: '/collections/gold', action: 'Explore Gold',
  },
  {
    art: 'silver', description: 'A pair of silver payal on dark stone',
    line: 'The Sound', accent: 'of Silver',
    copy: 'Discover the fine links and tiny bells of a traditional silver payal.',
    link: '/collections/silver', action: 'Explore Silver',
  },
]
const spring = { damping: 27, stiffness: 78, mass: 1.1 }

export function Vault() {
  const {shop,ranges,designs} = useCatalogue()
  const visitor = useContext(Visitor)
  const still = useStaticView()
  const [looks, setLooks] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [index, setIndex] = useState(0)
  const [previous, setPrevious] = useState<number>()
  const scene = scenes[index]
  const touch = useRef<[number, number] | null>(null)
  const root = useRef<HTMLElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const px = useSpring(x, spring)
  const py = useSpring(y, spring)
  const driftX = useTransform(px, [-1, 1], [-9, 9])
  const driftY = useTransform(py, [-1, 1], [-5, 5])
  const lightX = useTransform(px, [-1, 1], [58,-58])
  const lightY = useTransform(py, [-1, 1], [30,-30])

  function follow(e: PointerEvent<HTMLElement>) {
    if (still || e.pointerType !== 'mouse' || looks) return
    const rect = e.currentTarget.getBoundingClientRect()
    x.set(2 * (e.clientX - rect.left) / rect.width - 1)
    y.set(2 * (e.clientY - rect.top) / rect.height - 1)
  }

  function change(step: number) {
    setPrevious(index)
    setIndex((index + step + scenes.length) % scenes.length)
  }

  useEffect(() => {
    if (!playing || looks) return
    const timer = window.setInterval(() => {
      if (document.hidden || document.querySelector('dialog[open]') || (root.current?.getBoundingClientRect().bottom ?? 0) <= 0) return
      setPrevious(index)
      setIndex((index + 1) % scenes.length)
    }, 11000)
    return () => clearInterval(timer)
  }, [playing, looks, index])

  return <section ref={root} className="vault" aria-label="The jewellery vault" aria-roledescription="carousel"
    onPointerMove={follow} onPointerLeave={() => {x.set(0); y.set(0)}}
    onTouchStart={e => { touch.current = [e.touches[0].clientX, e.touches[0].clientY] }}
    onTouchEnd={e => {
      if (!touch.current || looks) return
      const dx = e.changedTouches[0].clientX - touch.current[0]
      const dy = e.changedTouches[0].clientY - touch.current[1]
      if (Math.abs(dx) > Math.max(55, Math.abs(dy) * 1.4)) { setPlaying(false); change(dx < 0 ? 1 : -1) }
      touch.current = null
    }}>
    <div className="vault-stage">
      <div className="camera">
        <motion.div className="scene-plane" style={{x: driftX, y: driftY, rotateY: px}}>
          {scenes.map(({art, description},i) => (index === i || previous === i) &&
            <picture key={art} className={'scene art-' + art} aria-hidden={i !== index}>
              {!i && <source media="(max-width: 760px)" srcSet={picture('vault-mobile')}/>}
              <img src={picture(art)} alt={description} fetchPriority="high" />
            </picture>)}
        </motion.div>
        {!still && <motion.div className="vault-light" style={{ x: lightX, y: lightY }} aria-hidden="true">
          {Array.from({length: 20}, (_,i) => <i key={i} style={{
            left: (i*43 % 97) + '%', top: (i*29 % 95) + '%',
            animationDelay: '-' + (i*.91) + 's', animationDuration: (6 + i%7) + 's',
          }}/>)}
        </motion.div>}
      </div>
    </div>
    <div className="vault-caption" aria-live={playing ? 'off' : 'polite'}>
      <Link className="vault-date" to="/showroom"><span/>Grand Opening · {shop.opening}</Link>
      <div key={index} className="scene-title">
        <h1>{scene.line} <em>{scene.accent}</em></h1>
        <p>{visitor && !index ? 'Namaste, ' + visitor.name.split(' ')[0] + '. ' : ''}{scene.copy}</p>
      </div>
      <Link to={!index || ranges.some(r=>scene.link.endsWith('/'+r.slug)) ? scene.link : '/collections'} className="vault-cta" onFocus={() => setPlaying(false)}>{scene.action}<ArrowRight size={20}/></Link>
    </div>
    <div className="vault-rail">
      <div className="vault-controls">
        <button aria-label="Previous slide" onClick={() => {setPlaying(false); change(-1)}}><ArrowLeft size={19}/></button>
        <button aria-label="Next slide" onClick={() => {setPlaying(false); change(1)}}><ArrowRight size={19}/></button>
        <span>0{index+1}</span>
        <div className="scene-progress"><i style={{transform: 'translateX(' + index*100 + '%)'}}/></div>
        <span>0{scenes.length}</span>
        <button aria-label={playing ? 'Pause slideshow' : 'Play slideshow'} onClick={() => setPlaying(!playing)}>
          {playing ? <Pause size={14}/> : <Play size={14}/>}
        </button>
      </div>
      <a className="scroll-hint" href="#discover">Scroll<ArrowDown size={17}/></a>
      {!!designs.length && <button className="vault-look" onClick={() => setLooks(true)}><Sparkles size={17}/>Find my look</button>}
    </div>
    {looks && <Looks close={() => setLooks(false)}/>}
  </section>
}
