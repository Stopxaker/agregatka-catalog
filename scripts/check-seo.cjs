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
assert(products>2100)
console.log({urls:urls.length,products,blocks})
