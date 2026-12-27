import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

test('Supabase client maps paged guest results, collection filters and approved photos', async () => {
  // Exercise the real client against a local, deterministic fetch double.
  const server = await createServer({configFile:false,cacheDir:'.tmp/test-vite',optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false,watch:null},
    define:{'import.meta.env.VITE_SUPABASE_URL':JSON.stringify('https://example.invalid'),
      'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':JSON.stringify('sb_publishable_fixture')}})
  const original=globalThis.fetch
  let pages=0
  const calls=[]
  globalThis.fetch=async (input,options) => {
    const url = new URL(input)
    assert.equal(url.hostname,'example.invalid')
    assert.equal(options.method,'GET')
    const table=url.pathname.split('/').pop()
    calls.push(table)
    const responses={
      categories:[{id:'j',name:'Jodve'}],
      collections:[{id:'w',name:'Wedding',slug:'wedding'},{id:'s',name:'Silver',slug:'silver'},{id:'n',slug:'new-arrivals',name:'New Arrivals'}],
      store_settings:[{store_name:'Development',opening_date:'2027-01-01'}]
    }
    if(table==='products'){
      pages++
      assert.equal(url.searchParams.get('publication_status'),'eq.published')
      if(pages===2) assert.equal(url.searchParams.get('id'),'gt.199')
      const row={id:'000',slug:'test-jodve',name:'Test Jodve',design_id:'MJ-TEST1',category_id:'j',metal_type:'Silver',availability_status:'on_request',
        product_images:[{storage_path:'000/detail.webp',is_primary:false},{storage_path:'000/main.webp',is_primary:true}],
        is_new_arrival:true,product_collections:[{collection_id:'w',filters:['Jodve']}]}
      responses.products=pages===1 ? [row,...Array.from({length:199},(_,i)=>({...row,id:String(i+1),product_images:[]}))] : []
    }
    return Response.json(responses[table])
  }
  try {
    const {readCatalogue}=await server.ssrLoadModule('/src/services/productService.ts')
    const data=await readCatalogue()
    assert.equal(pages,2)
    assert.equal(data.designs.length,1)
    const [item]=data.designs
    assert.equal(data.findDesign('test-jodve'),item)
    assert.equal(data.searchDesigns('mj-test1')[0],item)
    for(const slug of ['wedding','silver','new-arrivals']) assert.equal(data.inCollection(slug)[0],item)
    assert.equal(item.metal,'Silver')
    assert.equal(item.availability,'on_request')
    assert.equal(data.inCollection('silver','Jodve')[0],item)
    assert.equal(data.inCollection('gold').length,0)
    assert.equal(data.shop.name,'Development')
    assert.equal(item.photos.length,2)
    assert.match(item.photos[0],/jewellery-images\/000\/main.webp$/)
    assert.equal(calls.length,5)
  } finally {
    globalThis.fetch=original
    await server.close()
  }
})
