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
const reviewedLater = new Set(window.dvsReviewRows)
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
  const trail = ofType('BreadcrumbList').itemListElement
  assert.equal(trail.at(-1).item, url, name + ' breadcrumb')
  const collection = ofType('CollectionPage')
  assert.equal(collection.url, url, name)
  assert.equal(collection.mainEntity['@type'], 'ItemList', name)
  const elements = collection.mainEntity.itemListElement
  for (const list of [trail, elements]) list.forEach((entry, i) => {
    assert.equal(entry['@type'], 'ListItem', name)
    assert.equal(entry.position, i + 1, name)
    assert(entry.name?.trim(), name)
  })
  assert.deepEqual(elements.map(e => e.url).sort(), expectedUrls.map(f => base + f).sort(), name + ' ItemList')
  return {body, h1, title, links: links(body)}
}

const qualified=new Map()
for(const [url,p] of products) {
  if(!p.hasOffer||!(p.price>0))continue
  const photo=read('dvigateli/'+url).match(/<img\b[^>]*\bsrc="([^"]+\.webp)"/)?.[1]
  if(photo) qualified.set(url,photo)
}
const pages=reviewed.map(p=>{
  const matching=rows.filter(r=>r[0]===p.brand&&p.rows.includes(r[1])&&qualified.has(r[4]))
  const codes=new Set(matching.map(r=>r[2]))
  const engines=p.engines.filter(([code])=>codes.delete(code))
  for(const code of codes){
    const row=matching.find(r=>r[2]===code)
    const product=products.get(row[4])
    const volume=(row[5]||row[3]).match(/\b(\d[.,]\d{1,2})/)?.[1]
    engines.push([code,volume,product.fuel])
  }
  return {...p,engines}
}).filter(p=>p.engines.length)
const expectedGenerations=new Map()
let direct=0, photos=0
function checkRow(p, [code, volume, fuel], html, target) {
  const key = p.slug + ' ' + code
  const refs = rows.filter(r => r[0] === p.brand && p.rows.includes(r[1]) && r[2] === code).map(r => r[4])
  assert(refs.includes(target), key + ' missing offer')
  const product = products.get(target)
  assert.equal(product?.code, code, key + ' product')
  const offer = refs.includes(target) && product.hasOffer
  const dest = target + (offer ? '' : '#fit-title')
  assert(refs.includes(dest), key + ' fitment')
  assert.deepEqual([...new Set(links(html))], [base + dest], key + ' links')
  const detail = read('dvigateli/' + target)
  assert(detail.includes('rel="canonical" href="' + base + target + '"'), key + ' canonical target')
  assert(text(html).includes('ДВС ' + code), key)
  if(volume)assert(text(html).includes(volume.replace('.', ',') + ' л · ' + fuel), key + ' type')
  else assert.match(text(html),/\d,\d{1,2} л · \S+/,key+' type')
  const price = text(one(html, /<td class="gen-price">(.*?)<\/td>/gs, key + ' price'))
  const status = text(one(html, /<td class="gen-stock">(.*?)<\/td>/gs, key + ' stock'))
  const expected = offer && product.price > 0 ? text(product.price.toLocaleString('ru-RU') + ' ₽') : 'По запросу'
  assert.equal(price, expected, key)
  assert(offer && qualified.has(target),key+' must have a direct offer with cover and price')
  if(!expectedGenerations.has(target))expectedGenerations.set(target,[])
  expectedGenerations.get(target).push(base+file(p))
  {
    direct++
    assert.equal(status, product.status || 'Уточнить наличие', key)
    const cover = detail.match(/<img\b[^>]*\bsrc="([^"]+\.webp)"/)?.[1]
    assert.equal(html.match(/<img\b[^>]*\bsrc="([^"]+)"/)?.[1], cover, key + ' product cover')
    if (cover) {
      assert(fs.existsSync(path.join(root, 'dvigateli', cover)), key + ' missing image')
      photos++
    }
  }
  return target
}

assert(pages.length, 'empty pilot')
unique([hub, ...pages.map(file)], 'duplicate slug')
const index = page(hub, pages.map(file))
assert(links(read('dvigateli/index.html')).includes(base + hub), 'engine catalog → ' + hub)
for (const p of pages) {
  const name = file(p)
  assert(index.links.includes(base + name), hub + ' → ' + name)
  assert(links(read('dvigateli/' + brandFile(p))).includes(base + name), brandFile(p) + ' → ' + name)
  const html = read('dvigateli/' + name)
  const trs = [...html.matchAll(/<tr\b[^>]*\bdata-engine="([^"]+)"[^>]*>(.*?)<\/tr>/gs)]
  const codes = p.engines.map(e => e[0])
  assert(codes.length > 0, name)
  unique(codes, name + ' duplicate engine')
  const offers=p.engines.flatMap(engine=>[...new Set(rows.filter(r=>r[0]===p.brand &&
    p.rows.includes(r[1]) && r[2]===engine[0] && qualified.has(r[4])).map(r=>r[4]))]
    .map(url=>({engine,url})))
  unique(offers.map(o=>o.url),name+' duplicate offer')
  assert.deepEqual(trs.map(m => m[1]), offers.map(o=>o.engine[0]), name + ' comparison')
  const targets = offers.map(({engine,url}, i) => {
    if(offers.some(o=>o.url!==url && o.engine[0]===engine[0]))assert(trs[i][2].includes(products.get(url).sku),url)
    return checkRow(p, engine, trs[i][2],url)
  })
  const current=new Set(rows.filter(r=>r[0]===p.brand&&p.rows.includes(r[1])&&qualified.has(r[4])).map(r=>r[4]))
  assert.deepEqual(new Set(targets),current,name+' all direct offers, no reference links')
  const result = page(name, targets)
  const car = [p.brand==='VW'?'Volkswagen':p.brand, p.model, p.generation].join(' ')
  assert.equal(result.h1, 'Контрактные двигатели ' + car)
  assert(result.title.includes(car), name + ' title')
  for (const back of [hub, brandFile(p)]) assert(result.links.includes(base + back), name + ' → ' + back)
  assert(result.body.includes('data-vehicle="' + car + '"'), name + ' VIN')
}
for(const p of reviewed.filter(p=>!pages.some(active=>file(active)===file(p)))) {
  assert(!sitemap.includes(base+file(p)) && !index.links.includes(base+file(p)),file(p))
}
assert.equal(photos,direct)
// Every direct offer must link back once, even when two SKUs share one code.
// Reference-only rows, inactive generations and unpriced engines cannot add links.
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
console.log('Generation pages OK: %d + hub, %d two-way links, %d distinct engines, %d by code only',pages.length,direct,expectedGenerations.size,qualified.size-expectedGenerations.size)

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
    products.get(other).code !== product.code && pages.some(p=>shared.includes(p)))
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
      photo: one(m[1], /<img src="\.\.\/([^"]+)"/g, url)
    }))
    const min = Math.min(...offers.map(o => o.amount))
    const price = (offers.some(o => o.amount > min) ? 'от ' : '') + min.toLocaleString('ru-RU') + ' ₽'
    assert.equal(text(one(card, /<span>(.*?)<\/span>/gs, url)), text(price), url)
    assert(offers.some(o => o.amount === min && card.includes('src="' + o.photo + '"')), url)
  }
}
