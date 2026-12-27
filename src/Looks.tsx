import { useCatalogue } from './hooks/useCatalogue'
import { useState } from 'react'
import { ArrowRight, Heart, Shuffle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { designPath, cover } from './catalogue'
import { Modal } from './ui'
import { useTray } from './Tray'

const studies = [
  {
    name: 'Wedding',
    description: 'Pair a traditional haar with a pearl nath and carved patlya for the wedding ceremony.',
    pieces: ['mayur-haar', 'brahmani-nath', 'pushpa-patlya'],
  },
  {
    name: 'Festive',
    description: 'Match the green centre of a thushi with peacock drops and a delicate oval ring.',
    pieces: ['panna-thushi', 'mayur-earrings', 'panna-ring'],
  },
  {
    name: 'Everyday',
    description: 'Try a fine pendant with slender bangles and a single ring for a lighter look.',
    pieces: ['tara-mangalsutra', 'sona-bangles', 'panna-ring'],
  },
]

export function Looks({ close }: { close: () => void }) {
  const {designs,preview,inCollection} = useCatalogue()
  const looks = preview ? studies : studies.map((look,i) => ({
    ...look, description:'Choose pieces for your ' + look.name.toLowerCase() + ' look.',
    pieces: [...new Map(inCollection(['wedding','festival','daily-wear'][i]).map(d=>[d.category,d.id])).values()].slice(0,3)
  }))
  const [active, setActive] = useState(0)
  const [swaps, setSwaps] = useState<string[]>([])
  const { lists, add } = useTray()
  const look = looks[active]
  const items = look.pieces.map((id, i) => designs.find(d => d.id === (swaps[i] || id))).filter(d => !!d)
  const complete = lists.some(list => list.ids.join() === items.map(item => item.id).join())
  return (
    <Modal title="Find my look" close={close}>
      <h2 className="text-3xl">Find my look</h2>
      <p className="mt-2 text-sm text-stone-600">Choose an occasion, then swap pieces to suit your style.</p>
      <div className="my-4 grid grid-cols-3 gap-1">
        {looks.map((option, index) => (
          <button key={option.name} className="metal-choice" aria-pressed={active === index}
            onClick={() => { setSwaps([]); setActive(index) }}>{option.name}</button>
        ))}
      </div>
      <p className="mb-4 text-sm" aria-live="polite">{swaps.length ? 'Your personalised ' + look.name.toLowerCase() + ' set' : look.description}</p>
      <div className="grid gap-3">
        {items.map((item, i) => {
          const options = designs.filter(d => d.category === item.category)
          const next = options[(options.indexOf(item) + 1) % options.length]
          return (
            <div key={item.id} className="look-piece flex items-center justify-between">
              <Link to={designPath(item)} className="flex items-center gap-3">
                <img src={cover(item)} alt="" className="size-16 rounded-lg sm:size-20" />
                <span><span className="block font-display text-lg">{item.name}</span>
                  <span className="text-xs text-stone-600">{item.category}</span></span>
              </Link>
              {options.length > 1 && <button className="icon-button" aria-label={'Swap ' + item.name}
                onClick={() => { const ids = items.map(d => d.id); ids[i] = next.id; setSwaps(ids) }}>
                <Shuffle size={18} />
              </button>}
            </div>
          )
        })}
      </div>
      {!items.length ? <p>This selection is currently empty.</p> : complete ? <Link className="button mt-6 w-full" to="/tray">View My Jewellery Tray <ArrowRight size={18} /></Link> :
        <button className="button mt-6 w-full" onClick={() => add(items.map(d => d.id), look.name + ' look')}>
          <Heart size={18} /> Save this look
        </button>}
    </Modal>
  )
}
