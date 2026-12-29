export type Design = {
  id: string
  slug?: string
  code: string
  name: string
  marathi?: string
  category: string
  metal?: string
  availability?: string
  description: string
  photos: string[]
  alt?: string[]
  preview?: boolean
  retouched?: boolean
  photoCredit?: string
  featured?: boolean
  collections: Partial<Record<string, string[]>>
}
export type Range = { slug:string, name:string, filters:string[], cover?:string }
export type Shop = { opening:string, address:string, hours:string, mapUrl:string, whatsapp?:string, phone?:string, logo?:string, name?: string, marathi?:string }
export const picture = (id: string) => /^(https?:|\/)/.test(id) ? id : '/images/' + id + '.webp'
export const cover = (item: Design) => picture(item.photos[0])
export const isShopPhoto = (item: Design) => item.retouched === true
export const photoLabel = (item: Design) => item.photoCredit
  ? 'Reference · ' + item.photoCredit
  : 'Shop photo · AI retouched'
export const designMetal = (item: Design) => isShopPhoto(item) ? item.metal + ' tone' : item.metal
export function previewNote(items: Design[]) {
  const photos = items.some(isShopPhoto)
  const studies = items.some(item => item.preview && !isShopPhoto(item))
  if (photos && studies) return 'AI-retouched photos and design studies'
  if (items.some(item=>item.photoCredit)) return 'AI-retouched photos and references'
  if (photos) return 'AI-retouched shop photos'
  return studies ? 'Illustrative AI design studies' : ''
}
export const slugify = (name: string) => name.trim().toLowerCase().replace(/\s+/g, '-')
export const collectionPath = (category: string) => '/collections/' + slugify(category)
export const designPath = (item: Design) => '/design/' + (item.slug ?? item.id)

export const metalNames = { gold: 'Gold', silver: 'Silver' } as const
export type Metal = keyof typeof metalNames

export function classifyMetal(value?:string): Metal | undefined {
  const gold = /\bgold\b/i.test(value ?? '')
  const silver = /\bsilver\b/i.test(value ?? '')
  if (gold === silver) return undefined
  return gold ? 'gold' : 'silver'
}

export function silverCategory(value: string) {
  if (/^(silver )?(finger )?rings?$/i.test(value)) return 'Silver rings'
  if (/^(silver )?(jod[wv]e|toe rings?|जोडवे)$/i.test(value)) return 'Jodve'
  return value
}

// Alternate rings and Jodve at the front, keeping catalogue order within each group.
export function prioritiseSilver(items: Design[]) {
  const rings: Design[] = [], jodve: Design[] = [], rest: Design[] = []
  for (const item of items) {
    const tags = item.collections.silver
    // Keep appended shop photos behind the original silver display, including new Jodve.
    if (isShopPhoto(item)) rest.push(item)
    else if (tags?.includes('Silver rings')) rings.push(item)
    else if (tags?.includes('Jodve')) jodve.push(item)
    else rest.push(item)
  }
  const leading: Design[] = []
  for (let i=0; i<Math.max(rings.length,jodve.length); i++) {
    if (rings[i]) leading.push(rings[i])
    if (jodve[i]) leading.push(jodve[i])
  }
  return leading.concat(rest)
}

export function catalogue(designs: Design[], configuredRanges: Range[], shop: Shop, options: {
  categories?: string[], highlights?: string[], studioCategories?: string[], images?: Record<string,string>, preview?:boolean
} = {}) {
  const priority = ['Silver rings', 'Jodve']
  const ranges = configuredRanges.map(range => {
    if (range.slug !== 'silver') return range
    const filters = [...new Set(range.filters.map(silverCategory))]
    return {...range, filters:[...priority.filter(f=>filters.includes(f)), ...filters.filter(f=>!priority.includes(f))]}
  })
  const byId = new Map(designs.map(d => [d.id,d]))
  const bySlug = new Map(designs.map(d => [d.slug ?? d.id,d]))
  const categories = options.categories ?? [...new Set(designs.map(d => d.category))]
  const highlights = (options.highlights ?? categories).filter(c => designs.some(d => d.category===c)).slice(0,6)
  const studioCategories = [...new Set([...categories, ...options.studioCategories ?? [], 'Other'])]
  const findDesign = (id?: string) => id ? bySlug.get(id) ?? byId.get(id) : undefined
  const selectDesigns = (ids: string[]) => [...new Set(ids)].map(id => byId.get(id)).filter(d => !!d)
  const inCollection = (slug:string, filter?:string) => {
    const matches = designs.filter(item => {
      const tags = item.collections[slug]
      return tags && (!filter || tags.includes(filter))
    })
    return slug === 'silver' && !filter ? prioritiseSilver(matches) : matches
  }
  const indexed = designs.map(({ name, category, description, code, collections, marathi, metal, photoCredit }) =>
    [name,marathi,code,category,metal,photoCredit,category === "Jodve" ? "jodwe toe rings जोडवे" : "",description,...Object.keys(collections),...Object.values(collections).flat()].join(' ').toLowerCase())
  function searchDesigns(query:string) {
    const terms = query.toLowerCase().trim().split(/\s+/)
    return designs.filter((_,i) => terms.every(term => indexed[i].includes(term)))
  }
  return { designs,ranges,categories,highlights,studioCategories,findDesign,selectDesigns,inCollection,searchDesigns,shop,
    images: options.images ?? {}, preview: options.preview ?? false }
}
export type Catalogue = ReturnType<typeof catalogue>

// Keep the original showcase, its filters, saved IDs and links when the owner adds real pieces.
export function withShowcase(base: Catalogue, live: Catalogue) {
  const ranges = base.ranges.map(range => {
    const extra = live.ranges.find(r => r.slug === range.slug)
    return extra ? { ...range, ...extra, filters: [...new Set([...range.filters, ...extra.filters])] } : range
  })
  const ids = new Set(live.designs.flatMap(d => [d.id, d.slug, d.code]))
  return catalogue([
    ...live.designs, ...base.designs.filter(d => !ids.has(d.id) && !ids.has(d.code))
  ], [...ranges, ...live.ranges.filter(r => !ranges.some(old => old.slug === r.slug))], live.shop, {
    preview: true, images: live.images, highlights: base.highlights,
    categories: [...new Set([...base.categories, ...live.categories])],
    studioCategories: [...base.studioCategories, ...live.studioCategories],
  })
}
