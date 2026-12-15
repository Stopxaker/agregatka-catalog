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
const redirects=new Map(read('_redirects').trim().split('\n').map(line=>{
 const [old,to,status]=line.split(' ')
 assert.equal(status,'301')
 const url='https://agregatka77.ru'+to
 assert(urls.includes(url)&&!urls.includes('https://agregatka77.ru'+old),old)
 const stub=read(old.slice(1))
 assert(stub.includes('rel="canonical" href="'+url+'"')&&stub.includes('0;url='+to.split('/').pop()+'"'),old)
 return [old.split('/').pop(),to.split('/').pop()]
}))
const source=require('./catalog.json').products.filter(p=>p.type==='engine')
const expected=source.flatMap(p=>p.fitments).sort((a,b)=>a.index-b.index).map(r=>[r.brand,r.model,r.code,r.spec,redirects.get(r.url)||r.url])
assert.deepEqual(window.dvsRows.map(r=>[...r.slice(0,4),r[4].split('#')[0]]),expected)
const original=require('./cards.cjs')(null,null,source).stock
const extra=require('./fitments.cjs')(source.flatMap(p=>p.fitments.map(r=>[r.brand,r.model,r.code,r.spec,r.url])),original)
for(const row of extra)assert(window.dvsFitments.some(r=>JSON.stringify(r)===JSON.stringify(row)),row.join(' '))

console.log({urls:urls.length,products,blocks})
