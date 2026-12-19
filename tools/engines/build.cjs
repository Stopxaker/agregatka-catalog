// Bundle a private, portable editor. Never add the output to the Pages release.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const sharp = require('sharp')
const root = path.resolve(__dirname, '../..')
const input = require('../../scripts/catalog.json').products.filter(p=>p.type==='engine')
const families = new Map(require('../../scripts/engine-families.json').map(f=>[f.id,f.primary]))
const {products} = require('../../scripts/consolidate.cjs')(input)
const {photosFor} = require('../../scripts/photos.cjs')
const source = new Map(input.map(p=>[p.id,p]))
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8')
const escJSON = value => JSON.stringify(value).replaceAll('<','\\u003c')
const fields = ['price','mileage','origin','warehouse','status','completeness','compression','endoscopy','fuel']
async function compile(){
 const data = []
 for(const item of products.sort((a,b)=>a.sku.localeCompare(b.sku,'en',{numeric:true}))){
   const id=families.get(item.id)||item.id, p=source.get(id)
   assert(p && item.code===p.code)
   const {sku,code,volume,url}=item
   const values=Object.fromEntries(fields.map(k=>[k,p[k]??(k==='price'?null:k==='compression'?[]:'')]))
   const gallery=photosFor(item)
   const pictures=[]
   for(const [index,entry] of gallery.entries()){
     const source=entry.original.webp
     const bytes=await sharp(path.join(root,source)).rotate()
       .resize(index?280:440,index?210:330,{fit:'inside',withoutEnlargement:true})
       .webp({quality:index?66:76,effort:3}).toBuffer()
     pictures.push({path:source,name:entry.caption,thumb:'data:image/webp;base64,'+bytes.toString('base64')})
   }
   const brands=[...new Set([...item.brand.replace('VAG (','').replace(')','').split(' / '),...item.fitments.map(f=>f.brand)])].filter(Boolean)
   const label=brands.find(b=>sku.startsWith('DVS-'+b.normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-zA-Z0-9]+/g,'-').toUpperCase()+'-'))||brands[0]
   const models=[...new Set(item.fitments.map(r=>r.brand+' '+r.model))].join(', ') || item.models
   data.push({id,sku,code,url,volume,label,brands,models,pictures,electric:!!item.fuelCell||item.fuel==='Электричество',split:!!item.versions&&item.id!==families.get(item.id)&&item.versions.some(v=>families.has(v.id))&&!p.stockItem,values})
 }
 assert.equal(new Set(data.map(p=>p.id)).size,data.length)
 assert.equal(new Set(data.map(p=>p.sku)).size,data.length)
 // A prefilled editor has its own draft storage. Keep the original inventory
 // as the baseline for undo, conflicts, and exporting all pending changes.
 let draft=null
 if(process.argv[3]){
   const blob=await fs.openAsBlob(path.resolve(process.argv[3]))
   const stats=await require('./check-archive.cjs')(blob)
   assert.equal(stats.originals,0,'Для архива с оригиналами используйте «Открыть правки» в редакторе.')
   const files=await require('./archive.js').unpack(blob)
   const {changes,albums}=await require('./gallery.js').unpack(files,new Map(data.map(p=>[p.id,p])),new Map())
   draft={changes,albums:[...albums]}
   console.log('Предзаполнено карточек —',stats.changes,'галерей —',stats.galleries)
 }
 const revision = require('node:crypto').hash('sha256', JSON.stringify(data.map(({pictures,...p})=>p))+(draft?JSON.stringify(draft):'')).slice(0,16)
 const font=range=>fs.readFileSync(path.join(root,'assets/fonts/inter-'+range+'-wght-normal.woff2')).toString('base64')
 const search=read('../../assets/js/dvs-search.js')
 const aliasPart=search.slice(0,search.indexOf('const prefixes='))
 assert(aliasPart.includes('function key('))
 const html=read('editor.html')
   .replace('/*STYLES*/',()=>(read('editor.css')+read('photos.css')).replace('CYRILLIC_FONT',font('cyrillic')).replace('LATIN_FONT',font('latin')))
   .replace('<!--LICENSE-->',()=>'<'+ '!--'+read('../../assets/fonts/Inter-LICENSE.txt').replaceAll('--','—')+'-->')
   .replace('/*DATA*/',()=>escJSON({revision,data,draft}))
   .replace('/*ALIASES*/',()=>aliasPart)
   .replace('/*LOGIC*/',()=>[read('archive.js'), read('gallery.js'),read('editor.js'),read('photos.js')].join('\n;\n'))
 const out=path.resolve(process.argv[2]||path.join(root,'qa/engines/dist/index.html'))
 fs.mkdirSync(path.dirname(out),{recursive:true})
 fs.writeFileSync(out,html)
 console.log(revision,data.length,'cards,',data.filter(p=>p.pictures.length).length,'with photos,',data.filter(p=>p.pictures.length&&!p.values.price).length,'awaiting price,',Buffer.byteLength(html),'bytes')
}
compile().catch(err=>{console.error(err);process.exitCode=1})
