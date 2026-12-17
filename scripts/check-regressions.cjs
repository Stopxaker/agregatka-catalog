const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const crypto=require('node:crypto')
process.chdir(__dirname+'/..')
const read=file=>fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')
global.window={}
require('../assets/js/dvs-data.js')
require('../assets/js/kpp-data.js')
const create=require('../assets/js/dvs-search.js')
let n=0
for(const [folder,items,rows] of [['dvigateli',window.dvsProducts,window.dvsRows.concat(window.dvsFitments)],['kpp',window.kppProducts,window.kppRows]]){
 const find=create(rows)
 for(const p of items){
  const html=read(folder+'/'+p.url)
  const title=html.match(/<h1[^>]*>(.*?)<\/h1>/)[1].replaceAll('&amp;','&').replaceAll('&#39;',"'")
  for(const term of [p.id,p.code,title,...p.aliases||[]]){
   assert(find(term).some(r=>r[4].split('#')[0]===p.url),term+' → '+p.url)
   n++
  }
 }
}
const {inModel}=require('./guide-links.cjs')
for(const [make,label,model,expected] of [
 ['Nissan','Rogue Sport J11','Rogue',false],['Nissan','Almera Tino V10','Almera',false],
 ['Toyota','Corolla Cross XG10','Corolla',false],['Opel','Astra H','Astra',true],
 ['Nissan','Serena C26','Serena',true],['Nissan','Qashqai+2 JJ10','Qashqai',false]
])assert.equal(inModel(make,label,model),expected,label)
for(const [make,label,model,other] of [
 ['Mercedes-Benz','A-Klasse W168','MERCEDES BENZ A-Klasse','MERCEDES BENZ A-Klasse AMG'],
 ['Skoda','Citigo AA','SKODA Citigo','SKODA Octavia'],
 ['Citroën','Berlingo II','CITROEN Berlingo','CITROEN C3'],
 ['MINI','MINI Clubman F54','Clubman','Countryman']
]){
 assert(inModel(make,label,model),label)
 assert(!inModel(make,label,other),other)
}
const db=require('./catalog.json'),join=require('./consolidate.cjs')
const engines=db.products.filter(p=>p.type==='engine')
const base=join(engines)
for(const code of ['EP6','DCBE','198A4000','CNKA','CUPA','A25A-FXS']){
 const original=engines.filter(x=>x.code===code).map(x=>x.id)
 assert(original.length>=2&&original.every(id=>base.products.some(p=>p.id===id)),code)
}
assert(base.products.some(p=>p.code==='M16A'&&p.brand.includes('Suzuki')&&p.brand.includes('Fiat')))
for(const code of ['YD22ETI','YD22DDTI','MR20DE','MR20DD'])
 assert(base.products.some(p=>p.code.toUpperCase()===code),code)
const offers=new Map(base.products.filter(join.hasOffer).map(p=>[p.url,p.id]))
const pool=engines.filter(x=>!join.hasOffer(x)&&offers.has(base.redirects.get(x.url)))
const identity=result=>result.products.map(p=>[p.url,p.id,p.status])
assert.deepEqual(identity(join(engines.map(p=>({...p,photos:[],thumbnail:''})))),identity(base))
for(const item of pool){
 const url=base.redirects.get(item.url)
 const updated=engines.map(p=>p.id===item.id?{...p,price:123456}:p)
 const result=join(updated)
 assert(result.products.some(p=>p.url===url&&p.id===offers.get(url)),url)
 assert(result.products.some(p=>p.url===item.url&&p.price===123456),item.url)
 assert(!result.redirects.has(item.url))
 const undo=join(updated.map(p=>p.id===item.id?item:p))
 assert.deepEqual(identity(undo),identity(base))
 assert.equal(undo.redirects.get(item.url),url)
 const rows=result.products.flatMap(p=>p.fitments.map(f=>[f.brand,f.model,f.code,f.spec,f.url]))
 const {stock}=require('./cards.cjs')(String,result.products)
 require('./transmissions.cjs')(db.products.filter(p=>p.type==='transmission'),rows.concat(require('./fitments.cjs')(rows,stock)),String)
}
let links=0
for(const v of db.vehicles){
 const page=read('spravochnik/'+v.file.replace('.json','.html'))
 const ids=new Set([...page.matchAll(/id="(g-[^"]+)"/g)].map(m=>m[1]))
 for(const [,hash] of page.matchAll(/#(engine-request=[^"]+)"/g)){
  const a=new URLSearchParams(hash.replaceAll('&amp;','&'))
  assert(ids.has(a.get('generation')),hash)
  assert(a.get('variant')?.length<=240&&a.get('variant').trim(),hash)
  assert(a.get('engine-request').length+' — agregatka77.ru'.length<=160,hash)
  links++
 }
}
assert(links>0)
const html=read('scripts/calculator.html').trim()
for(const file of ['index.html','dostavka.html'])assert(read(file).includes(html),file)
const options=[...html.matchAll(/<option value="([^"]+)"([^>]*)>([^<]+)<\/option>/g)]
 .map(([,value,a,textContent])=>({value,textContent,dataset:{days:a.match(/data-days="([^"]+)"/)?.[1]}}))
const buttons=[...html.matchAll(/selectCarrier\(this,([\d.]+)\)"[^>]*>([^<]+)</g)].map(([,k,textContent])=>
 ({textContent,k:+k,classList:{toggle(){}},setAttribute(name,value){this[name]=value}}))
let delivery,count=0
const fields={calcCity:{selectedIndex:0},calcWeight:{selectedIndex:0},deliveryPrice:{},deliveryDays:{}}
const context={document:{getElementById:id=>fields[id],querySelectorAll:()=>buttons,querySelector:()=>buttons.find(b=>b['aria-pressed']==='true')||buttons[0]}}
context.window=context
context.openCallbackModal=(subject,info)=>{delivery=info.delivery}
fields.calcCity.options=[options[0]]
fields.calcWeight.options=[options.at(-2)]
fields.calcWeight.value=options.at(-2).value
vm.runInNewContext(read('assets/js/calculator.js'),context)
assert.equal(fields.deliveryPrice.textContent.replace(/\D/g,''),'3900')
for(const city of options.filter(o=>o.dataset.days))for(const weight of options.filter(o=>!o.dataset.days))for(const b of buttons){
 fields.calcCity.options=[city]
 fields.calcWeight.options=[weight]
 fields.calcWeight.value=weight.value
 context.selectCarrier(b,b.k)
 context.requestDelivery()
 const price=Math.round(+weight.value * +city.value * b.k/100)*100
 assert.equal(fields.deliveryPrice.textContent.replace(/\D/g,''),String(price))
 assert.equal(buttons.filter(btn=>btn['aria-pressed']==='true').length,1)
 for(const value of [city.textContent,weight.textContent,b.textContent,fields.deliveryPrice.textContent,city.dataset.days])assert(delivery.includes(value),value)
 count++
}
assert(count>0)
const seen=new Map()
for(const [,url] of read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)){
 const file=new URL(url).pathname.slice(1).replace(/(^|\/)$/, '$1index.html')
 const page=read(file)
 for(const [,asset,v] of page.matchAll(/(?:src|href)="(?:\.\.\/)?(assets\/(?:js|css)\/[^"?]+)(?:\?v=([^"]+))?"/g)){
  if(!seen.has(asset))seen.set(asset,crypto.hash('sha256',read(asset)).slice(0,10))
  assert.equal(v,seen.get(asset),file+' → '+asset)
 }
}
console.log('Regressions OK:',n,'lookups,',pool.length,'offer transitions both ways,',links,'requests,',count,'quotes,',seen.size,'asset hashes')
const urls=require('./release-urls.cjs')
const sample='<loc>https://agregatka77.ru/</loc>',before=sample+'<loc>https://agregatka77.ru/kpp/jf011e.html</loc>'
assert.throws(()=>urls(before,sample,new Map()),/Lost URL .*jf011e/)
assert.throws(()=>urls(before,sample,new Map([['/kpp/jf011e.html','/missing.html']])),/Lost URL .*jf011e/)
const previousFields=['source','market','sourcePeriod','checkedOn']
for(const p of db.products)for(const r of p.fitments){
 if(r.source)assert(/^https?:\/\//.test(r.source),p.id+' '+r.model)
 if(r.checkedOn){
  assert(previousFields.every(k=>r[k]&&r[k].trim()),p.id+' '+r.model)
  assert.equal(new Date(r.checkedOn).toISOString().slice(0,10),r.checkedOn)
 }
 if(r.axis)assert(r.drive==='2WD'&&['FWD','RWD'].includes(r.axis),p.id)
}

// The privacy guard must run before analytics, even for an incoming URL.
const home=read('index.html')
const scrub=home.match(/<script>\s*(\/\/ Remove personal search terms[\s\S]*?)<\/script>/)[1]
for(const [q,kept] of [['+7 (999) 555-12-34',false],['ABC123456789DEF12',false],['JF011E',true],['Nissan Qashqai J11 MR20DD',true]]){
 const url=new URL('https://example.test/?utm_source=test#catalog')
 url.searchParams.set('q',q)
 let actual=url
 vm.runInNewContext(scrub,{URL,window:{},location:url,history:{replaceState:(_,__,v)=>{actual=v}}})
 assert.equal(actual.searchParams.has('q'),kept)
 assert.equal(actual.searchParams.get('utm_source'),'test')
 assert.equal(actual.hash,'#catalog')
}

const inspect=require('./measurements.cjs')
const report=inspect({
 pages:[{system:'google',url:'/kpp/?q=private',selected:'/kpp/'}],
 vitals:[50,60,90,250].map(score=>({name:'CLS',score,device:'mobile',template:'catalog',origin:'search',navigation:'navigate'})),
 requests:[{request_id:'local',fields:{form_type:'vin',attribution:{source:'google',device:'mobile',first_sku:'JF011E',search:false}}},
  {channel:'chat',provider_id:'local'}],
 outcomes:[{channel:'vin',request_id:'local',status:'won'},{channel:'chat',provider_id:'local',status:'lost'}]
})
assert.equal(report.performance['catalog/mobile/search/navigate/CLS'].p75,0.09)
assert.equal(report.canonical['google/filtered/canonical'],1)
assert.equal(report.sales['google/mobile/product_entry/vin/won'],1)
assert.equal(report.sales['unknown/unknown/unknown/chat/lost'],1)
assert(!/private|JF011E|local/.test(JSON.stringify(report)))
