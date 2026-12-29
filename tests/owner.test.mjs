import test from 'node:test'
import assert from 'node:assert/strict'
import {createClient} from '@supabase/supabase-js'
import {catalogue, withShowcase} from '../src/catalogue.ts'
import {demo} from '../src/demo.ts'
import {validatePhoto, metalFilter} from '../src/ownerPhoto.ts'
import {publish} from '../src/services/ownerService.ts'

const piece = {name:'Silver leaf', categoryId:'jodve', metal:'Silver', description:'Leaf design',
  arrival:true,photo:new Blob(['fixture'],{type:'image/webp'})}

// Exercise the SDK without using real credentials or connecting to a hosted project.
function fixture(owner, failUpload=false) {
  const calls = []
  async function fetch(url, init) {
    const path = new URL(url).pathname
    const method = init.method || 'GET'
    calls.push({method,path,body:init.body})
    if (path.endsWith('/admin_profiles')) return Response.json(owner ? [{role:'owner'}] : [])
    if (path.startsWith('/storage/') && method==='POST') {
      return failUpload ? Response.json({message:'Failed'}, {status:400}) : Response.json({Key:'test'})
    }
    if (method==='GET') return Response.json([])
    return Response.json({})
  }
  const client = createClient('https://test.invalid','sb_publishable_test',{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch}
  })
  return {calls,session:{client,categories:[{id:'jodve',name:'Jodve'}],
    collections:[{slug:'silver',id:'s'},{slug:'wedding',id:'w'}]}}
}

test('missing or revoked owner role blocks all upload requests',async()=>{
  const {session,calls} = fixture(false)
  await assert.rejects(publish(session,piece),/Owner access/)
  assert.deepEqual(calls.map(c=>c.method),['GET'])
})

test('owner upload links one photo to both Silver and Wedding Jodve after storage succeeds',async()=>{
  const {session,calls} = fixture(true)
  const result = await publish(session,piece)
  assert.match(result.code,/^MJ-[A-F0-9]{8}$/)
  const writes = calls.filter(c=>c.method==='POST')
  const product = JSON.parse(writes[0].body)
  assert.equal(product.design_id,result.code)
  assert.equal(product.is_new_arrival,true)
  assert.deepEqual(JSON.parse(writes[1].body).map(x=>x.collection_id),['s','w'])
  assert.ok(writes[2].path.endsWith('/jewellery-images/'+product.id+'/main.webp'))
  assert.equal(JSON.parse(writes[3].body).storage_path,product.id+'/main.webp')
})

test('failed storage upload never creates an image link and cleans up',async()=>{
  const {session,calls} = fixture(true,true)
  await assert.rejects(publish(session,piece),/not published/)
  assert.ok(!calls.some(c=>c.method==='POST' && c.path.endsWith('product_images')))
  assert.ok(calls.some(c=>c.method==='DELETE' && c.path.endsWith('products')))
})

test('photo input rejects non-images, empty files and oversized images',()=>{
  for(const f of [{size:1,type:'image/svg+xml'},{size:0,type:'image/png'},{size:21*1024**2,type:'image/jpeg'}])
    assert.throws(()=>validatePhoto(f))
  validatePhoto({type:'image/jpeg',size:8000000})
  assert.equal(metalFilter('Silver','Rings'),'Silver rings')
  assert.equal(metalFilter('Silver','Bracelets'),'Silver bracelets')
  assert.equal(metalFilter('Gold','Bracelets'),'Bracelets')
})

test('new owner photos join existing categories while every prior link still works',()=>{
  const item = {id:'new',name:'Leaf',slug:'mj-leaf',code:'MJ-LEAF',metal:'Silver',category:'Rings',
    description:'Leaf',photos:['leaf'],collections:{silver:['Silver rings'],'new-arrivals':[]}}
  const combined = withShowcase(demo,catalogue([item],[],demo.shop))
  assert.equal(combined.designs.length, demo.designs.length+1)
  for (const d of demo.designs) assert.equal(combined.findDesign(d.id),d)
  assert.ok(combined.inCollection('silver','Silver rings').includes(item))
  assert.equal(combined.inCollection('new-arrivals')[0],item)
  assert.ok(combined.searchDesigns('mj-leaf').includes(item))
})
