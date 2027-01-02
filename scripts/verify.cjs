const fs=require('fs'),assert=require('node:assert/strict'),sharp=require('sharp'),z=require('zlib')
process.chdir(__dirname+'/..')
const read=p=>fs.readFileSync(p,'utf8')
global.window={}
require('../assets/js/dvs-data.js')
const create=require('../assets/js/dvs-search.js'),all=window.dvsRows.concat(window.dvsFitments)
const lookup=create(all)
for(const query of ['n','ni','nis','nissan','nissan x','nissan x-trail','nissan x-trail t31','nissan x-trail t32','nissan x-trail','X-Trail','Qashqai','MR-20DE','МР20ДЕ','Кашкай','x','12','0','', 'nonexistent','']){
 const target=create(all)(query)
 assert.deepEqual(lookup(query),target)
}
assert.deepEqual(lookup('Ниссан Кашкай'),lookup('Nissan Qashqai'))
assert(lookup('Ниссан Кашкай').length)
assert.deepEqual(lookup('МР20ДЕ'),lookup('mr20de'))
assert(!lookup('','Nissan','X-Trail T32','MR20DE').length)
const direct=new Set(all.map(r=>r[4]))
for(const e of window.dvsStock){
 const expected=direct.has(e.url)?e.url:e.url+'#fit-title'
 const hits=lookup(e.id)
 assert(hits.some(r=>r[4]===expected),e.id)
 assert(hits.every(r=>r[4].split('#')[0]===e.url),e.id+' ambiguous article')
}
const start=performance.now()
for(let i=0;i<50;i++)for(const q of ['n','ni','nis','niss','nissa','nissan'])lookup(q)
console.log('300 lookups ms',Math.round(performance.now()-start),'index gzip bytes',z.gzipSync(read('assets/js/dvs-data.js')).length)
const files=fs.readdirSync('.').filter(p=>p.endsWith('.html')).concat(...['dvigateli','kpp','spravochnik','baza-znaniy'].map(d=>fs.readdirSync(d).filter(f=>f.endsWith('.html')).map(f=>d+'/'+f)))
const paths=new Set(),bad=new Set()
const aliases=new Set(read('_redirects').trim().split(/\r?\n/).map(line=>line.split(' ')[0]).filter(p=>p.endsWith('.html')))
const legacyPhotos=require('./legacy-photos.json')
const searchAssets=['assets/js/dvs-data.js','assets/js/kpp-data.js','assets/js/dvs-search.js'].map(file=>
 file+'?v='+require('node:crypto').hash('sha256',read(file).replaceAll('\r\n','\n')).slice(0,10))
for(const file of files){
 const s=read(file)
 if(s.includes('id="dvsGrid"'))for(const asset of searchAssets.slice(file.startsWith('kpp/')?1:0))assert(s.includes(asset),file+' '+asset)
 const ids=[...s.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
 assert.equal(new Set(ids).size,ids.length,'Duplicate HTML id in '+file)
 const page='/'+file
 const redirect=aliases.has(page)&&!page.endsWith('/index.html')
 assert.equal(s.includes('<meta http-equiv="refresh"'),redirect,file)
 if(redirect)continue
 if(/^google[a-f0-9]+[.]html$/i.test(file)){
  assert.equal(s.trim(),'google-site-verification: '+file,file)
  continue
 }
 const verification=file.match(/^yandex_([a-f0-9]+)[.]html$/i)
 if(verification){
  assert(s.includes('Verification: '+verification[1]),file)
  continue
 }
 const knowledge=file==='index.html'||file.startsWith('baza-znaniy/')||s.includes('class="kb-questions"')
 const warehouse=file==='index.html'||file==='adres-sklada.html'
 const contacts=file==='kontakty.html'
 const calculator=file==='index.html'||file==='dostavka.html'
 const directory=file==='dvigateli/index.html'||file==='kpp/index.html'
 const generations=/class="gen-(?:catalog-link|related|page)\b/.test(s)
 assert.equal(s.includes('assets/css/generations.min.css?v='),generations,file)
 assert.equal(s.includes('assets/js/generations.js?v='),s.includes('class="gen-page'),file)
 const guide=file.startsWith('spravochnik/')
 assert.equal(s.includes('assets/css/guide.min.css?v='),guide,file)
 assert.equal((s.match(/rel="stylesheet"/g)||[]).length,1+Number(knowledge||contacts)+Number(warehouse)+Number(calculator)+Number(directory)+Number(generations)+Number(file==='index.html')+Number(guide),file)
 assert.equal(s.includes('assets/css/home-feature.min.css?v='),file==='index.html',file)
 assert.equal(s.includes('assets/js/home-feature.js?v='),file==='index.html',file)
 assert.equal(s.includes('assets/js/home-card-data.js?v='),file==='index.html',file)
 if(file==='index.html')assert(s.includes('assets/js/home-card-data.js?v='+require('node:crypto').hash('sha256',read('assets/js/home-card-data.js')).slice(0,10)))
 assert.equal(s.includes('assets/css/calculator.min.css?v='),calculator,file)
 assert.equal(s.includes('assets/js/calculator.js?v='),calculator,file)
 assert.equal(s.includes('assets/css/brand-directory.min.css?v='),directory,file)
 assert.equal(s.includes('assets/js/brand-directory.js?v='),directory,file)
 assert.equal(s.includes('assets/css/warehouse.min.css?v='),warehouse,file)
 assert.equal(s.includes('id="warehouse"'),warehouse,file)
 assert.equal(s.split('assets/js/warehouse.js?v=').length-1,Number(warehouse),file)
 assert.equal(s.includes('assets/css/contacts.min.css?v='),contacts,file)
 assert.equal(s.includes('assets/css/knowledge.min.css?v='),knowledge,file)
 assert(s.includes('assets/css/site.min.css?v='),file)
 assert(!/fonts\.googleapis|cdn\.tailwindcss|search-index\.js|engine-catalog\.js|catalog-search\.js|<style>/.test(s),file)
 assert(s.includes('inter-cyrillic-wght-normal.woff2'),file)
 for(const [,attribute,raw] of s.matchAll(/\b(href|src|srcset)="([^"]+)"/g)){
 const targets=attribute==='srcset'?raw.split(',').map(part=>part.trim().split(/\s+/)[0]):[raw]
 for(const target of targets){
 const value=target.split(/[?#]/)[0]
 if(!value)continue
 const url=new URL(value,'https://agregatka77.ru/'+file)
 if(url.hostname!=='agregatka77.ru'&&url.hostname!=='www.agregatka77.ru')continue
 assert(!aliases.has(url.pathname),file+' links to redirected URL '+target)
 const p=url.pathname.slice(1)+(url.pathname.endsWith('/')?'index.html':'')
 assert(!Object.hasOwn(legacyPhotos,p),file+' uses old image URL '+p)
 if(paths.has(p))continue
 paths.add(p)
 if(!fs.existsSync(p))bad.add(file+' '+p)
 }
 }
}
console.log(files.length,'pages',paths.size,'links',bad.size,'broken',[...bad].slice(0,6))
assert(!bad.size)
for(const [file,anchors] of Object.entries(require('./legacy-generation-ids.json'))){
 const html=read('spravochnik/'+file.replace('.json','.html'))
 const ids=new Map([...html.matchAll(/<details id="g-(\d+)"[^>]*><summary>(.*?)<\/summary>/g)].map(m=>[+m[1],m[2]]))
 for(const [key,id] of Object.entries(anchors)){
  const gen=key.split('|')[1]||'Модификации'
  assert.equal(ids.get(id),gen.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),file+'#g-'+id)
 }
}
const css=read('assets/css/site.min.css')
for(const n of ['.glass-card','.hidden','.flex','@font-face','font-display:swap','.lg\\:grid-cols-4','.md\\:grid-cols-2'])assert(css.includes(n),n)
for(const f of fs.readdirSync('assets/fonts').filter(f=>f.endsWith('woff2'))){
 const b=fs.readFileSync('assets/fonts/'+f)
 assert.equal(b.toString('ascii',0,4),'wOF2')
 assert.equal(b.readUInt32BE(8),b.length)
 assert(css.includes(f))
}
;(async()=>{
const expected=new Set()
for(const p of require('./catalog.json').products){
 if(p.thumbnail)expected.add('small:'+p.thumbnail)
 for(const file of p.photos)expected.add(file)
 for(const file of p.archivedPhotos||[])expected.add(file)
}
assert.deepEqual(new Set(Object.keys(require('./media.json'))),expected)
let sm=0,old=0,av=0
for(const [k,a] of Object.entries(require('./media.json'))){
 if(k.startsWith('small:')){
 old+=fs.statSync(k.slice(6)).size
 sm+=fs.statSync(a.avif||a.webp).size
 if(a.avif)av++
 }
 assert.equal(a.webp,k.replace(/^small:/,""))
 for(const p of [a.webp,a.avif].filter(Boolean)){
 const {info}=await sharp(p).raw().toBuffer({resolveWithObject:true})
 assert(info.width===a.width&&info.height===a.height)
 }
}
let thumbs=0,bytes=0
for(const folder of fs.readdirSync('assets/thumbs')){
 for(const f of fs.readdirSync('assets/thumbs/'+folder)){
  const file='assets/thumbs/'+folder+'/'+f
  const {width,height,format}=await sharp(file).metadata()
  assert(format==='webp' && width<=128 && height<=128, file)
  thumbs++
  bytes+=fs.statSync(file).size
 }
}
console.log({webpBytes:old,previewBytes:sm,avif:av,thumbs,thumbBytes:bytes})
})().catch(e=>{console.error(e);process.exitCode=1})
