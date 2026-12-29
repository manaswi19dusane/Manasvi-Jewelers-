import { useCatalogue } from './hooks/useCatalogue'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Plus, Trash2, X } from 'lucide-react'
import { cover, designMetal, designPath, isShopPhoto, photoLabel } from './catalogue'
import { DesignGrid } from './Gallery'
import { SaveButton, Share, useTray } from './Tray'

function Browse() {
  return <Link className="button" to="/collections">Explore collections <ArrowRight size={17}/></Link>
}

export function TrayPage() {
  const {selectDesigns} = useCatalogue()
  const { saved, lists, add, deleteList, temporary } = useTray()
  const [listIndex, setListIndex] = useState(-1)
  const [selection, setSelection] = useState<string[]>([])
  const [name, setName] = useState('')
  const list = lists[listIndex]
  const ids = list?.ids ?? saved
  const chosen = selection.filter(id => ids.includes(id))
  const items = selectDesigns(chosen.length ? chosen : ids)

  function choose(index: number) {
    setListIndex(index)
    setSelection([])
    setName('')
  }

  function create(label: string) {
    if (!chosen.length || !label.trim()) return
    add(chosen, label.trim())
    choose(lists.length)
  }

  return <section className="shell subpage">
    <h1 className="page-title">My Jewellery Tray</h1>
    {!saved.length ? <div className="empty"><p>Tap the heart on a design to start your first combination.</p><Browse /></div> : <>
      <p className="my-4 text-center text-sm">{temporary ? 'Storage unavailable. Your tray will last for this session.' : 'Saved on this device'}</p>
      <div className="actions justify-center">
        <button className="metal-choice" aria-pressed={!list} onClick={() => choose(-1)}>All designs ({saved.length})</button>
        {lists.map((entry,i) => <button key={i} className="metal-choice" aria-pressed={list === entry}
          onClick={() => choose(i)}>{entry.name} ({entry.ids.length})</button>)}
      </div>
      <div className="tray-tools">
        <div className="actions justify-between">
          <button className="tool" onClick={() => setSelection(chosen.length === ids.length ? [] : ids)}>
            {chosen.length === ids.length ? 'Clear selection' : 'Select all'} · {chosen.length} selected</button>
          <Share title={list?.name ?? 'My Jewellery Tray'} path={'/shared?ids=' + items.map(d => d.id).join(',')} items={items}/>
          {list && <button className="tool" onClick={() => { deleteList(list); choose(-1) }}>
            <Trash2 size={15}/>Delete list only</button>}
        </div>
        <div className="actions my-4">
          {selectDesigns(ids).map(item => <label className="pick" key={item.id}>
            <img src={cover(item)} alt="" />
            <input type="checkbox" checked={chosen.includes(item.id)} aria-label={'Select ' + item.name}
              onChange={e => setSelection(e.target.checked ? [...chosen,item.id] : chosen.filter(id => id !== item.id))}/>
            {item.name}
          </label>)}
        </div>
        {chosen.length ? <form className="actions" onSubmit={e => { e.preventDefault(); create(name) }}>
          <input className="list-name" aria-label="Combination name" maxLength={42} value={name} placeholder="Name this combination" onChange={e => setName(e.target.value)}/>
          <button className="button" disabled={!name.trim()}><Plus size={16}/>Save combination</button>
          <button type="button" className="button outline-button" onClick={() => create(name.trim() || 'Wedding shortlist')}>Save wedding shortlist</button>
        </form> : <p className="text-sm">Select pieces to create a combination or wedding shortlist. Share sends all visible designs unless you select specific pieces.</p>}
      </div>
      <DesignGrid items={selectDesigns(ids)} />
      <div className="mt-10 text-center"><Browse /></div>
    </>}
  </section>
}

export function SharedPage() {
  const {selectDesigns} = useCatalogue()
  const [params] = useSearchParams()
  const items = selectDesigns((params.get('ids') ?? '').split(','))
  const { saved, add } = useTray()
  const ids = items.map(item => item.id)
  return <section className="shell subpage">
    <h1 className="page-title">Shared Jewellery Tray</h1>
    {!items.length ? <div className="empty">These designs are unavailable.<Browse /></div> : <>
      <div className="my-8 text-center">
        {ids.every(id => saved.includes(id)) ? <Link className="button" to="/tray">View my tray</Link> :
          <button className="button" onClick={() => add(ids, 'Shared selection')}>Save collection to my tray</button>}
      </div>
      <DesignGrid items={items} />
    </>}
  </section>
}

export function ComparePage() {
  const {selectDesigns} = useCatalogue()
  const { compare, compareWith } = useTray()
  return <section className="shell subpage">
    <h1 className="page-title">Compare Designs</h1>
    <div className="actions my-7 justify-center">
      {compare.length < 3 && <><p>Choose up to three designs to see them together.</p><Browse /></>}
      {!!compare.length && <button className="tool" onClick={() => compareWith([])}>Clear comparison</button>}
    </div>
    <div className="comparison">
      {selectDesigns(compare).map(item => <article key={item.id} className="relative">
        <Link to={designPath(item)}>
          <div className="photo-frame"><img className={isShopPhoto(item) ? "shop-photo" : undefined} src={cover(item)} alt={item.name}/></div>
          <h2 className="my-3 text-xl sm:text-3xl">{item.name}</h2>
        </Link>
        <button className="save-button" aria-label={'Remove ' + item.name + ' from comparison'}
          onClick={() => compareWith(compare.filter(id => id !== item.id))}><X size={18}/></button>
        <small>{[designMetal(item), item.category, item.code].filter(Boolean).join(' · ')}</small>
        {isShopPhoto(item) && <p className="mt-1 text-xs text-stone-600">{photoLabel(item)}</p>}
        <p className="my-4 text-sm text-stone-700 sm:text-base">{item.description}</p>
        <SaveButton label item={item} />
      </article>)}
    </div>
  </section>
}
