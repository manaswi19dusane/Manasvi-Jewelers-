import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { designMetal, isShopPhoto, photoLabel, previewNote } from '../src/catalogue.ts'
import originals from '../src/data/designs.json' with { type: 'json' }
import { categories, collectionPath, designs, designPath, findDesign, inCollection, picture, ranges, searchDesigns, selectDesigns } from '../src/demo.ts'

test('designs have unique URL-safe IDs and a local image', () => {
  assert.ok(designs.length)
  assert.equal(new Set(designs.map(item => item.id)).size, designs.length)
  for (const item of designs) {
    assert.match(item.id, /^[a-z0-9-]+$/)
    assert.ok(item.category && item.name && item.description)
    if (isShopPhoto(item)) {
      assert.equal(item.photos.length, 1)
      assert.ok(item.alt[0])
    } else assert.ok(new Set(item.photos).size >= 2, item.id)
    for (const photo of item.photos) {
      const path = picture(photo)
      assert.ok(existsSync(new URL('../public' + path, import.meta.url)), path)
    }
  }
})

test('shop photos are grouped by category and metal without replacing the original designs', () => {
  const shop = designs.filter(isShopPhoto)
  assert.equal(shop.length, 20)
  assert.equal(new Set(shop.map(item => item.photos[0])).size, shop.length)
  assert.equal(designs.filter(d => !isShopPhoto(d)).length,39)
  assert.deepEqual(shop.map(d=>d.code).sort(),Array.from({length:20},(_,i)=>'MJ-P'+String(i+1).padStart(3,'0')))
  assert.deepEqual(searchDesigns('MJ-P'), shop)
  const counts = { Bracelets: 9, Rings: 1, Jodve: 2, Bangles: 1, Chains: 3, Earrings: 2, 'Pooja articles': 2 }
  for (const [category, count] of Object.entries(counts)) {
    const photos = shop.filter(d=>d.category===category)
    assert.equal(photos.length,count,category)
    for (const item of photos) {
      assert.equal(item.category,category)
      const metal = item.metal.toLowerCase()
      const tag = metal === 'silver' && !['Jodve','Pooja articles'].includes(category) ? 'Silver '+category.toLowerCase() : category
      assert.ok(inCollection(metal,tag).includes(item))
      assert.ok(searchDesigns(category).includes(item))
      assert.ok(isShopPhoto(item))
      assert.equal(item.availability,undefined)
      assert.equal(designMetal(item),item.metal+' tone')
      assert.match(item.photos[0],/^shop\//)
    }
  }
  assert.ok(shop.filter(d=>d.category==='Jodve').every(d=>inCollection('wedding','Jodve').includes(d)))
  assert.match(previewNote(shop),/retouched photos and references/)
  assert.match(previewNote(designs),/photos and design studies/)
})

test('the credited hoop reference is searchable in Gold earrings without a stock claim', () => {
  const [hoops] = searchDesigns('MJ-P013')
  assert.equal(hoops.category,'Earrings')
  assert.ok(inCollection('gold','Earrings').includes(hoops))
  assert.deepEqual(searchDesigns('Mantu Jewellers'),[hoops])
  assert.equal(photoLabel(hoops),'Reference · Mantu Jewellers')
  assert.equal(hoops.availability,undefined)
})

test('original designs and category covers stay first with no separate shop collection', () => {
  assert.ok(!ranges.some(range => range.slug === 'shop'))
  assert.deepEqual(inCollection('shop'), [])
  assert.deepEqual(designs.slice(0, originals.length).map(d=>[d.id,d.photos]), originals.map(d=>[d.id,d.photos]))
  for (const category of categories) {
    const first = designs.find(d => d.category === category)
    assert.equal(first.photos[0], originals.find(d => d.category === category).photos[0])
  }
  for (const range of ranges) {
    for (const tag of [undefined, ...range.filters]) {
      const items = inCollection(range.slug,tag)
      const existing = items.filter(item => !isShopPhoto(item))
      assert.deepEqual(items.slice(0, existing.length), existing)
    }
  }
})

test('every design is addressable and searchable by its unique shop code', () => {
  assert.equal(new Set(designs.map(item => item.code)).size, designs.length)
  for (const item of designs) {
    assert.equal(findDesign(designPath(item).split('/').at(-1)), item)
    assert.deepEqual(searchDesigns(item.code), [item])
  }
})

test('catalogue memberships refer to configured collections and filters', () => {
  assert.equal(new Set(ranges.map(r => r.slug)).size, ranges.length)
  for (const item of designs) {
    for (const [slug, tags] of Object.entries(item.collections)) {
      const range = ranges.find(r => r.slug === slug)
      assert.ok(range, slug)
      for (const tag of tags) assert.ok(range.filters.includes(tag), tag)
    }
  }
})

test('Jodve uses the same design record in Wedding and Silver', () => {
  const wedding = inCollection('wedding', 'Jodve')
  assert.ok(wedding.length)
  assert.ok(wedding.every(d => inCollection('silver', 'Jodve').includes(d)))
})

test('shared trays preserve selection order while dropping duplicates and unknown designs', () => {
  const [first, second] = designs
  assert.deepEqual(selectDesigns([second.id, 'missing', first.id, second.id]), [second, first])
})

test('categories map to distinct routes', () => {
  const paths = categories.map(collectionPath)
  assert.equal(new Set(paths).size, categories.length)
  for (const path of paths) assert.match(path, /^\/collections\/[^/]+$/)
})

test('search combines words across fields and ignores case and whitespace', () => {
  const item = designs[0]
  const query = '  ' + item.category.toUpperCase() + '   ' + item.name.toLowerCase()
  assert.ok(searchDesigns(query).includes(item))
  assert.deepEqual(searchDesigns(' '), designs)
  assert.deepEqual(searchDesigns('missing-design-00099'), [])
})

test('every preview belongs to one metal section and all metal filters have designs', () => {
  const gold = inCollection('gold')
  const silver = inCollection('silver')
  assert.equal(gold.length + silver.length, designs.length)
  assert.equal(new Set([...gold,...silver]).size,designs.length)
  for(const metal of ['silver','gold']) {
    const range = ranges.find(r=>r.slug===metal)
    for(const name of range.filters) assert.ok(inCollection(metal,name).length,name)
    for(const d of inCollection(metal)) assert.equal(d.metal.toLowerCase(),metal)
  }
})

test('silver rings and Jodve lead the gallery with distinct, searchable designs', () => {
  const [rings,jodve]=ranges.find(r=>r.slug==='silver').filters
  assert.deepEqual([rings,jodve],['Silver rings','Jodve'])
  const silver=inCollection('silver')
  for(const [i,filter] of [rings,jodve].entries()){
    const matches=inCollection('silver',filter)
    assert.ok(matches.length>=3)
    assert.equal(silver[i],matches[0])
    assert.ok(matches.every(d=>searchDesigns('silver '+filter).includes(d)))
  }
  assert.deepEqual(searchDesigns('silver जोडवे'),inCollection('silver','Jodve'))
})
