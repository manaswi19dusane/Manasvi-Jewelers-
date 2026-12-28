import records from './data/designs.json' with { type: 'json' }
import config from './data/collections.json' with { type: 'json' }
import shop from './data/showroom.json' with { type: 'json' }
import shopPhotos from './data/shop-photos.json' with { type: 'json' }
import { catalogue, type Design } from './catalogue.ts'
export { collectionPath, designPath, picture } from './catalogue.ts'
const photos: Design[] = shopPhotos.map(d => ({
  ...d,
  preview: true,
  metal: d.collections.silver ? 'Silver' : 'Gold',
  photos: ['shop/' + d.id],
  alt: [d.description],
  collections: { ...d.collections, shop: [d.category] },
}))
const studies = records.map(d => ({...d,preview:true,metal:d.collections.silver ? 'Silver' : 'Gold'}))
export const demo = catalogue([...photos, ...studies],config.ranges,shop,{...config,preview:true})
export const { designs, categories, ranges, findDesign, inCollection, searchDesigns, selectDesigns } = demo
