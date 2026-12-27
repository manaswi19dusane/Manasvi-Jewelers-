import { createClient } from '@supabase/supabase-js'
import assert from 'node:assert/strict'
const {VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:key}=process.env
if(!url || !key?.startsWith('sb_publishable_')) throw Error('Configure a development URL and publishable key in .env.local')
const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})
for(const table of ['categories','collections','products','product_images','product_collections','store_settings']) {
  const {data,error}=await client.from(table).select('*').limit(100)
  if(error) throw Error('Failed to read '+table+' ('+error.code+')')
  if(['categories','collections'].includes(table)) assert.ok(data.every(row=>row.is_active))
  if(table==='products') assert.ok(data.every(row=>row.publication_status==='published' && Date.parse(row.published_at)<=Date.now()))
  if(table==='product_images' && data.length){
    const photo=await fetch(client.storage.from('jewellery-images').getPublicUrl(data[0].storage_path).data.publicUrl,{method:'HEAD'})
    assert.ok(photo.ok && photo.headers.get('content-type')?.startsWith('image/'))
  }
  console.log(table+' guest read passed, sample size '+data.length)
}
for(const table of ['custom_design_requests','custom_request_images','admin_profiles']) {
  const {data,error}=await client.from(table).select('id').limit(1)
  assert.ok(error?.code==='42501' || data?.length===0)
}
const files=await client.storage.from('custom-design-references').list()
assert.ok(files.data?.length===0 || [400,403].includes(Number(files.error?.statusCode)))
console.log('Guest access checks passed')
