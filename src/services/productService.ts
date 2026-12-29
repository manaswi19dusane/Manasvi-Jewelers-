import {supabase} from '../lib/supabase'
import {catalogue, classifyMetal, silverCategory, type Design} from '../catalogue'
import {readShop} from './storeService'
import {artwork,publicPhoto} from './storageService'
import {readCategories} from './categoryService'
import {readCollections} from './collectionService'

const pageSize = 200
async function page(after?:string) {
  let query = supabase.from('products')
    .select('id,slug,design_id,name,name_marathi,description,category_id,metal_type,availability_status,is_featured,is_new_arrival,published_at,product_images(storage_path,alt_text,is_primary,display_order),product_collections(collection_id,filters)')
    .eq('publication_status','published').order('id').limit(pageSize)
  if (after) query = query.gt('id',after)
  const {data,error} = await query
  if (error) throw error
  return data
}

export async function readCatalogue(){
  const [categories, collections, shop, rows] = await Promise.all([
    readCategories(),readCollections(),readShop(),page(),
  ])
  let more = rows.length === pageSize
  while (more) {
    const next = await page(rows[rows.length-1].id)
    rows.push(...next)
    more = next.length === pageSize
  }
  const categoryNames = new Map(categories.map(c=>[c.id,c.name]))
  const slugs = new Map(collections.map(c=>[c.id,c.slug]))
  const items: Design[] = []
  for (const row of rows.sort((a,b) => Date.parse(b.published_at!) - Date.parse(a.published_at!))) {
    const category = categoryNames.get(row.category_id)
    const photos = row.product_images.sort((a,b)=>Number(b.is_primary)-Number(a.is_primary) ||
      a.display_order-b.display_order || a.storage_path.localeCompare(b.storage_path))
    if (!category || !photos.length) continue
    const memberships: Design['collections'] = Object.create(null)
    for (const link of row.product_collections) {
      const slug = slugs.get(link.collection_id)
      if (slug) memberships[slug] = link.filters.length ? link.filters : [category]
    }
    // A product may also be in Wedding or Gifts. Its metal determines its stock section.
    const metal = classifyMetal(row.metal_type)
    if (metal) {
      delete memberships[metal === 'silver' ? 'gold' : 'silver']
      if (collections.some(c=>c.slug===metal)) memberships[metal] ??= [category]
    }
    if (memberships.silver) memberships.silver = memberships.silver.map(silverCategory)
    if (row.is_new_arrival && collections.some(c=>c.slug==='new-arrivals')) memberships['new-arrivals'] ??= []
    items.push({
      id:row.id,slug:row.slug,name:row.name,marathi:row.name_marathi ?? undefined,code:row.design_id,
      category,metal:row.metal_type,availability:row.availability_status,description:row.description,featured:row.is_featured,collections:memberships,
      photos:photos.map(p=>publicPhoto('jewellery-images',p.storage_path)),alt:photos.map(p=>p.alt_text)
    })
  }
  const ranges = collections.map(c => ({
    slug:c.slug, name:c.name, cover:artwork('collection-images',c.cover_image_url),
    filters:[...new Set(items.flatMap(item=>item.collections[c.slug] ?? []))]
  }))
  const images:Record<string,string> = {}
  for(const c of categories){
    const url = artwork('collection-images',c.image_url)
    if(url) images[c.name]=url
  }
  return catalogue(items,ranges,shop,{categories:categories.map(c=>c.name),images})
}
