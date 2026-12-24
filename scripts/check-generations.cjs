'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const reviewed = require('./generations.json')
global.window = {}
require('../assets/js/dvs-data.js')

const root = path.join(__dirname, '..')
const read = file => fs.readFileSync(path.join(root, file), 'utf8')
const base = 'https://agregatka77.ru/dvigateli/'
const hub = 'po-modelyam.html'
const sitemap = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1])
const titles = new Set(), descriptions = new Set()
const products = new Map(window.dvsProducts.map(p => [p.url, p]))
const catalog = require('./consolidate.cjs')(require('./catalog.json').products.filter(p=>p.type==='engine')).products
const byFile = new Map(catalog.map(p=>[p.url,p]))
const reviewedLater = new Set(window.dvsReviewRows)
for(const p of catalog)for(const r of p.fitments)if(r.referenceOnly)reviewedLater.add(r.index)
const rows = [...window.dvsRows.filter((_, i) => !reviewedLater.has(i)), ...window.dvsFitments]
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/g, ' ').trim()
const links = html => [...html.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)].map(m => new URL(m[1], base).href)
const file = p => p.slug + '.html'
const brandFile = p => 'marka-' + p.brand.toLowerCase().replace(/[^a-z0-9]+/g,'-') + '.html'
const unique = (values, message) => assert.equal(new Set(values).size, values.length, message)

function one(html, pattern, label) {
  const values = [...html.matchAll(pattern)]
  assert.equal(values.length, 1, label)
  assert(values[0][1].trim(), label)
  return values[0][1]
}

// Test the generated HTML, independently of the generator and its input CSVs.
function page(name, expectedUrls) {
  const html = read('dvigateli/' + name)
  const url = base + name
  assert.equal(sitemap.filter(u => u === url).length, 1, name + ' sitemap')
  assert.equal(one(html, /<link rel="canonical" href="([^"]+)"/g, name + ' canonical'), url)
  const title = text(one(html, /<title>(.*?)<\/title>/gs, name + ' title'))
  const desc = text(one(html, /<meta name="description" content="([^"]+)"/g, name + ' description'))
  assert(!titles.has(title) && !descriptions.has(desc), name + ' duplicate metadata')
  titles.add(title)
  descriptions.add(desc)
  const h1 = text(one(html, /<h1\b[^>]*>(.*?)<\/h1>/gs, name + ' h1'))
  const body = one(html, /<main\b[^>]*>(.*?)<\/main>/gs, name + ' main')
  const nodes = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].flatMap(m => {
    const data = JSON.parse(m[1])
    return data['@graph'] || data
  })
  assert.doesNotMatch(JSON.stringify(nodes), /"@type":"(?:Product|Offer|AggregateOffer)"/, name)
  const ofType = type => {
    const matches = nodes.filter(n => n['@type'] === type)
    assert.equal(matches.length, 1, name + ' ' + type)
    return matches[0]
  }
  const breadcrumb = ofType('BreadcrumbList')
  const trail = breadcrumb.itemListElement
  assert.equal(breadcrumb['@id'],url+'#breadcrumb',name)
  assert.equal(trail.at(-1).item, url, name + ' breadcrumb')
  const collection = ofType('CollectionPage')
  assert.equal(collection.url, url, name)
  assert.equal(collection['@id'], url+'#webpage', name)
  assert.deepEqual(collection.breadcrumb,{'@id':breadcrumb['@id']},name)
  assert.equal(collection.mainEntity['@type'], 'ItemList', name)
  const elements = collection.mainEntity.itemListElement
  assert.equal(collection.mainEntity.numberOfItems,expectedUrls.length,name)
  assert(trail.length>=2 && trail.every(c=>sitemap.includes(c.item)),name)
  for (const list of [trail, elements]) list.forEach((entry, i) => {
    assert.equal(entry['@type'], 'ListItem', name)
    assert.equal(entry.position, i + 1, name)
    assert(entry.name?.trim(), name)
  })
  const targets=expectedUrls.map(f=>f ? base+f : undefined)
  if(name===hub)targets.sort()
  const urls=elements.map(e=>e.url)
  assert.deepEqual(name===hub?urls.sort():urls, targets, name + ' ItemList')
  return {body, h1, title, links: links(body)}
}

// Selector pages come from the reviewed catalogue. Only the optional standalone
// tiles and shipping examples require both a photo and a published price.
const qualified=new Map()
for(const [url,p] of products) {
  if(!p.hasOffer||!(p.price>0))continue
  const item=byFile.get(url)
  const cover=item.thumbnail||item.photos[0]
  if(cover)qualified.set(url,'../'+cover)
}
const pages=reviewed.map(p=>{
  const matching=rows.filter(r=>r[0]===p.brand&&p.rows.includes(r[1])&&byFile.has(r[4]))
  const engines=new Map(p.engines.map(e=>[e[0],e]))
  for(const [,,code,,url] of matching){
    const item=byFile.get(url)
    if(!engines.has(code)&&(item.stockItem||qualified.has(url)))engines.set(code,[code,null,item.fuel])
  }
  return {...p,engines:[...engines.values()],matching}
})
const expectedGenerations=new Map()
let direct=0, photos=0
function checkRow(p, [code, volume, fuel], html, target) {
  const key = p.slug + ' ' + code
  assert(text(html).includes('ДВС ' + code),key)
  if(!target){
    assert.deepEqual(links(html),[],key+' no link to missing SKU')
    assert(!html.includes('<img')&&html.includes('data-vehicle=')&&html.includes('По запросу')&&html.includes('Уточнить наличие'),key)
    return
  }
  const product = byFile.get(target)
  assert.equal(product?.code,code,key)
  assert.deepEqual([...new Set(links(html))],[base+target],key+' links')
  const detail = read('dvigateli/' + target)
  assert(detail.includes('rel="canonical" href="' + base + target + '"'), key + ' canonical target')
  if(volume)assert(text(html).includes(volume.replace('.', ',') + ' л · ' + fuel), key + ' type')
  else assert.match(text(html),/\d,\d{1,2} л · \S+/,key+' type')
  const price = text(one(html, /<td class="gen-price">(.*?)<\/td>/gs, key + ' price'))
  const status = text(one(html, /<td class="gen-stock">(.*?)<\/td>/gs, key + ' stock'))
  const expected = product.price > 0 ? text(product.price.toLocaleString('ru-RU') + ' ₽') : 'По запросу'
  assert.equal(price, expected, key)
  if(!expectedGenerations.has(target))expectedGenerations.set(target,[])
  expectedGenerations.get(target).push(base+file(p))
  direct++
  assert.equal(status, product.status || 'Уточнить наличие', key)
  const cover=product.thumbnail||product.photos[0]
  const image=html.match(/<img\b[^>]*\bsrc="([^"]+)"/)?.[1]
  assert.equal(image,cover?'../'+cover:undefined,key+' product cover')
  if (cover) {
    assert(fs.existsSync(path.join(root,cover)), key+' missing image')
    photos++
  } else assert(html.includes('Фото по запросу'), key)
  return target
}

const guard=require('./generation-guard.cjs')
const rendered=[hub,...reviewed.map(file)].map(f=>'dvigateli/'+f)
const checks={site:'https://agregatka77.ru/',rendered,sitemap:read('sitemap.xml'),read}
guard(checks)
const locked=require('./generation-paths.json')[0]
const indexOfPage=rendered.indexOf(locked)
assert(indexOfPage>0)
assert.throws(()=>guard({...checks,rendered:rendered.with(indexOfPage,'dvigateli/replaced.html')}),/generation page/)
assert.throws(()=>guard({...checks,rendered:[...rendered,locked]}),/generation page/)
assert.throws(()=>guard({...checks,sitemap:checks.sitemap.replace('<loc>'+checks.site+locked+'</loc>','')}),/sitemap URL/)
assert.throws(()=>guard({...checks,read:f=>f===locked?read(f).replace('rel="canonical"','rel="invalid"'):read(f)}),/Invalid generation/)
assert.throws(()=>guard({...checks,read:f=>f===locked?'<meta name="robots" content="noindex">'+read(f):read(f)}),/Invalid generation/)
unique([hub, ...pages.map(file)], 'duplicate slug')
const index = page(hub, pages.map(file))
assert(links(read('dvigateli/index.html')).includes(base + hub), 'engine catalog → ' + hub)
for (const p of pages) {
  const name = file(p)
  assert(index.links.includes(base + name), hub + ' → ' + name)
  const hasBrand=sitemap.includes(base+brandFile(p))
  if(hasBrand)assert(links(read('dvigateli/' + brandFile(p))).includes(base + name), brandFile(p) + ' → ' + name)
  const html = read('dvigateli/' + name)
  const trs = [...html.matchAll(/<tr\b[^>]*\bdata-engine="([^"]+)"[^>]*>(.*?)<\/tr>/gs)]
  const codes = p.engines.map(e => e[0])
  assert(codes.length > 0, name)
  unique(codes, name + ' duplicate engine')
  const entries=p.engines.flatMap(engine=>{
    const urls=[...new Set(p.matching.filter(r=>r[2]===engine[0]).map(r=>r[4]))]
    return (urls.length?urls:[undefined]).map(url=>({engine,url}))
  })
  unique(entries.map(o=>o.url).filter(Boolean),name+' duplicate card')
  assert.deepEqual(trs.map(m=>m[1]),entries.map(o=>o.engine[0]),name+' comparison')
  const targets=entries.map(({engine,url},i)=>{
    if(entries.some(o=>o.url!==url && o.engine[0]===engine[0]))assert(trs[i][2].includes(products.get(url).sku),url)
    return checkRow(p,engine,trs[i][2],url)
  })
  const result = page(name, targets)
  const car = [p.brand==='VW'?'Volkswagen':p.brand, p.model, p.generation].join(' ')
  assert.equal(result.h1, 'Контрактные двигатели ' + car)
  assert(result.title.includes(car), name + ' title')
  if(!targets.some(t=>products.get(t)?.price>0))assert(!/цен[аы]/i.test(result.title),name+' unpriced title')
  for (const back of hasBrand?[hub,brandFile(p)]:[hub]) assert(result.links.includes(base + back), name + ' → ' + back)
  assert(result.body.includes('data-vehicle="' + car + '"'), name + ' VIN')
}
// Every matched card must link back once, including cards without prices or photos.
for(const url of products.keys()){
  const html=read('dvigateli/'+url)
  const panel=one(html, /<section class="fit-panel"[^>]*>(.*?)<\/section>/gs, url+' fitment panel')
  const expected=expectedGenerations.get(url)||[]
  assert.deepEqual(links(panel).sort(),expected.sort(),url+' generation links')
}
for(const [url,cover] of qualified){
  if(expectedGenerations.has(url)) continue
  assert(index.links.includes(base+url) && index.body.includes('src="'+cover+'"'),url)
}
console.log('Generation pages OK: %d + hub, %d two-way links, %d distinct engines, %d photos',pages.length,direct,expectedGenerations.size,photos)

// A related offer must be listed on a common generation page. Dedicated
// comparison links live in the description and must not be repeated.
const directory = read('dostavka.html')
const delivery = [...directory.matchAll(/<a href="dvigateli\/([^"]+)" data-shipping-sku="([^"]+)"/g)]
const {routes} = require('./engine-delivery.cjs')
const active = new Set(delivery.map(([,url]) => url))
for (const url of qualified.keys()) {
  const product = products.get(url)
  const html = read('dvigateli/'+url)
  const eligible = routes.has(product.code) && product.status==='В наличии' &&
    /<dt>Комплектация<\/dt><dd>[^<]*(?:с навесным|без навесного)/i.test(html)
  assert.equal(active.has(url),eligible,url+' calculator directory')
  if (!eligible) continue
  const shared = expectedGenerations.get(url) || []
  const peers = [...expectedGenerations].filter(([other,pages]) =>
    byFile.get(other).code !== product.code && pages.some(p=>shared.includes(p)))
  const section = html.match(/<section class="product-related"><h2>Двигатели для других версий.*?<\/section>/s)?.[0] || ''
  const related = links(section)
  unique(related,url+' repeated alternative')
  for (const href of related) assert(peers.some(([other])=>base+other===href),url+' unrelated '+href)
  const compared = links(html.match(/<section class="product-spec product-description".*?<\/section>/s)?.[0] || '')
  for (const [other] of peers) {
    assert.equal([...compared,...related].filter(link=>link===base+other).length,1,url+' → '+other)
  }
}

// Homepage navigation and teaser prices must stay in sync when offers change.
const home = read('index.html')
const listed = pages.map(p => 'dvigateli/' + file(p))
const options = [...home.matchAll(/<option value="(dvigateli\/[^"]+\.html)">/g)].map(m => m[1])
assert.deepEqual(options.sort(), listed.sort(), 'homepage generation selector')
if (listed.length) {
  const order = ['homeVehicle', 'catalog', 'dvsGrid', 'dvsPage', 'homeModelsTitle', 'diagnostics']
  let previous = -1
  for (const id of order) {
    const position = home.indexOf('id="' + id + '"')
    assert(position > previous, 'homepage section missing or out of order: ' + id)
    previous = position
  }
  const block = one(home, /<div class="home-models-grid">([\s\S]*?)<\/div>/g, 'homepage vehicles')
  const cards = [...block.matchAll(/<a href="([^"]+)">([\s\S]*?)<\/a>/g)]
  assert.equal(cards.length, Math.min(4, listed.length))
  unique(cards.map(m => m[1]), 'duplicate homepage vehicle')
  for (const [,url,card] of cards) {
    assert(listed.includes(url), url)
    const offers = [...read(url).matchAll(/<tr data-engine="[^"]+"[^>]*>([\s\S]*?)<\/tr>/g)].map(m => ({
      amount: Number(text(one(m[1], /<td class="gen-price">(.*?)<\/td>/gs, url)).replace(/\D/g,'')),
      photo: m[1].match(/<img src="\.\.\/([^"]+)"/)?.[1]
    }))
    const priced=offers.filter(o=>o.amount>0)
    const min=priced.length?Math.min(...priced.map(o=>o.amount)):null
    const price=min?(priced.some(o=>o.amount>min)?'от ':'')+min.toLocaleString('ru-RU')+' ₽':'Цена по запросу'
    assert.equal(text(one(card, /<span>(.*?)<\/span>/gs, url)), text(price), url)
    const img=min?priced.find(o=>o.amount===min).photo:offers.find(o=>o.photo)?.photo
    if(img)assert(card.includes('src="'+img+'"'),url)
    else assert(!card.includes('<img')&&card.includes('Фото по запросу'),url)
  }
}

// Exercise all published slugs without a single matching SKU. No synthetic links or sales claims.
{
  const fallback=require('./generations.cjs')({esc:String,byUrl:new Map(),engineRows:[],brandFile:()=>null,redirects:new Map()})
  assert.deepEqual(fallback.paths,rendered)
  assert.equal(fallback.byOffer.size,0)
  const seen=new Set()
  fallback.render((path,title,desc,body,{generation})=>{
    if(path==='dvigateli/'+hub)return
    seen.add(path)
    assert(!generation.cover && generation.links.length && generation.links.every(([,url])=>!url),path)
    assert(body.includes('Подбор по VIN')&&body.includes('По запросу')&&body.includes('Уточнить наличие'),path)
    assert(!body.includes('<img')&&!body.includes('gen-ready')&&!body.includes('₽')&&!title.includes('цена'),path)
  })
  assert.equal(seen.size,reviewed.length)
  const {models}=require('./home-feature.cjs')(fallback.pages,String,'')
  assert(models.includes('Цена по запросу')&&!models.includes('<img'), 'reference-only homepage')
}
