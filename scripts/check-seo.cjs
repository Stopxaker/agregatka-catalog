const fs=require('fs'),assert=require('node:assert/strict')
process.chdir(__dirname+'/..')
const read=p=>fs.readFileSync(p,'utf8')
const urls=[...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
assert.equal(urls.length,new Set(urls).size)
let products=0,blocks=0
for(const url of urls){
 const p=new URL(url).pathname.slice(1)+(url.endsWith('/')?'index.html':'')
 const html=read(p)
 assert.deepEqual([...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m=>m[1]),[url],p)
 for(const re of [/<title>[^<]+<\/title>/g,/<h1\b/g,/<meta name="description" content="[^"]+"/g])assert.equal((html.match(re)||[]).length,1,p)
 for(const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){
 const graph=JSON.parse(match[1])['@graph']
 for(const entry of graph){
 if(entry['@type']==='BreadcrumbList')assert.equal(entry.itemListElement.at(-1).item,url)
 if(entry['@type']==='Product'){products++;assert(html.includes('data-quote='),p)}
 }
 blocks++
 }
}
global.window={}
require('../assets/js/dvs-data.js')
assert.equal(products,window.dvsProducts.length)
const photoRedirects=new Map()
const redirects=new Map()
for(const line of read('_redirects').trim().split('\n')){
 const [old,to,status]=line.split(' ')
 assert.equal(status,'301')
 if(old.startsWith('/assets/')){
  assert(!photoRedirects.has(old.slice(1)),old)
  photoRedirects.set(old.slice(1),to.slice(1))
  continue
 }
 const url='https://agregatka77.ru'+to
 assert(urls.includes(url)&&!urls.includes('https://agregatka77.ru'+old),old)
 const stub=read(old.slice(1))
 assert(stub.includes('rel="canonical" href="'+url+'"')&&stub.includes('0;url='+to.split('/').pop()+'"'),old)
 redirects.set(old.split('/').pop(),to.split('/').pop())
}
assert.deepEqual(Object.fromEntries(photoRedirects),require('./legacy-photos.json'))
const source=require('./catalog.json').products.filter(p=>p.type==='engine')
const expected=source.flatMap(p=>p.fitments).sort((a,b)=>a.index-b.index).map(r=>[r.brand,r.model,r.code,r.spec,redirects.get(r.url)||r.url])
assert.deepEqual(window.dvsRows.map(r=>[...r.slice(0,4),r[4].split('#')[0]]),expected)
for(const product of source.filter(p=>p.metaDescription)){
 const html=read('dvigateli/'+(redirects.get(product.url)||product.url))
 const meta=product.metaDescription.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 assert(html.includes('<meta name="description" content="'+meta+'">')&&html.includes('<meta property="og:description" content="'+meta+'">'),product.url)
}
const original=require('./cards.cjs')(null,null,source).stock
const extra=require('./fitments.cjs')(source.flatMap(p=>p.fitments.map(r=>[r.brand,r.model,r.code,r.spec,r.url])),original)
for(const row of extra)assert(window.dvsFitments.some(r=>JSON.stringify(r)===JSON.stringify(row)),row.join(' '))

console.log({urls:urls.length,products,blocks})
