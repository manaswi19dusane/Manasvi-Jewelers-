import type {createShopClient} from '../lib/supabase'
import type {readCategories} from './categoryService'
import type {readCollections} from './collectionService'
import {metalFilter} from '../ownerPhoto.ts'

type Client = ReturnType<typeof createShopClient>
async function checkOwner(client: Client) {
  const {data, error} = await client.from('admin_profiles').select('role')
    .eq('is_active',true).eq('role','owner').maybeSingle()
  if (error || data?.role !== 'owner') throw Error('Owner access is required. Sign in again using the authorised account.')
}

export async function signIn(email: string, password: string) {
  const [{createShopClient}, {readCategories}, {readCollections}] = await Promise.all([
    import('../lib/supabase'),import('./categoryService'),import('./collectionService')
  ])
  const client = createShopClient()
  const {error} = await client.auth.signInWithPassword({email, password})
  if (error) throw Error('Sign-in failed. Check your connection and owner credentials.')
  try {
    await checkOwner(client)
    const [categories, collections] = await Promise.all([readCategories(),readCollections()])
    if (!categories.length || !collections.length) throw Error('The shop categories have not been set up yet.')
    return {client, categories, collections}
  } catch (e) {
    await client.auth.signOut({scope:'local'})
    throw e
  }
}

export type OwnerSession = {
  client: Client
  categories: Awaited<ReturnType<typeof readCategories>>
  collections: Awaited<ReturnType<typeof readCollections>>
}
export type NewPiece = {name:string, description:string, metal:string, categoryId:string, photo:Blob, arrival:boolean}

export async function publish(session: OwnerSession, piece: NewPiece) {
  const {client, categories, collections} = session
  const category = categories.find(c=>c.id === piece.categoryId)
  const metal = collections.find(c=>c.slug === piece.metal.toLowerCase())
  if (!category || !metal || !piece.name.trim() || piece.photo.type !== 'image/webp') throw Error('Check the design details and photo.')
  await checkOwner(client)
  const id = crypto.randomUUID()
  const code = 'MJ-' + id.slice(0,8).toUpperCase()
  const path = id + '/main.webp'
  const slug = code.toLowerCase()
  const bucket = client.storage.from('jewellery-images')
  const {error} = await client.from('products').insert({
    id, slug, name:piece.name.trim(), description:piece.description.trim(), design_id:code,
    category_id:category.id, metal_type:piece.metal, is_new_arrival:piece.arrival, publication_status:'published'
  })
  if (error) throw Error('Could not create the design. Check your owner access and connection.')
  // The gallery requires a linked image. Add that link last, after the upload succeeds.
  try {
    const links = [{product_id:id, collection_id:metal.id, filters:[metalFilter(piece.metal,category.name)]}]
    const wedding = collections.find(c=>c.slug==='wedding')
    if (wedding && category.name==='Jodve') links.push({product_id:id,collection_id:wedding.id,filters:['Jodve']})
    const membership = await client.from('product_collections').insert(links)
    if (membership.error) throw membership.error
    const upload = await bucket.upload(path,piece.photo,{contentType:'image/webp',upsert:false})
    if (upload.error) throw upload.error
    const link = await client.from('product_images').insert({
      product_id:id, storage_path:path, alt_text:piece.name.trim(), is_primary:true
    })
    if (link.error) throw link.error
  } catch {
    // A lost response might follow a successful commit. Never delete a linked photograph.
    const check = await client.from('product_images').select('id').eq('product_id',id).maybeSingle()
    if (check.error) throw Error('Publication could not be confirmed. Check the catalogue for ' + code + ' before retrying.')
    if (!check.data) {
      await bucket.remove([path])
      await client.from('products').delete().eq('id',id)
      throw Error('Photo was not published. Check your connection and try again.')
    }
  }
  return {slug,code}
}
