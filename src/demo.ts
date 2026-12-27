import records from './data/designs.json' with { type: 'json' }
import config from './data/collections.json' with { type: 'json' }
import shop from './data/showroom.json' with { type: 'json' }
import { catalogue } from './catalogue.ts'
export { collectionPath, designPath, picture } from './catalogue.ts'
export const demo = catalogue(records.map(d => ({...d,preview:true,metal:d.collections.silver ? 'Silver' : 'Gold'})),config.ranges,shop,{...config,preview:true})
export const { designs, categories, ranges, findDesign, inCollection, searchDesigns, selectDesigns } = demo
