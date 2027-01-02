const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const crypto=require('node:crypto')
process.chdir(__dirname+'/..')
const read=file=>fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')
global.window={}
require('../assets/js/dvs-data.js')
require('../assets/js/kpp-data.js')
const create=require('../assets/js/dvs-search.js')
// Vehicle fitments, counts and group labels are not evidence of a product brand.
{
 const {productIdentity}=require('./merchant.cjs')
 const unknown={sku:'MISSING-IDENTITY',code:'G4KD',brand:'Hyundai / Kia',makes:['Kia','Hyundai'],
  fitments:[{brand:'Kia',model:'A'},{brand:'Kia',model:'B'},{brand:'Hyundai',model:'C'}]}
 assert.equal(productIdentity(unknown).brand,undefined)
 assert.equal(productIdentity({...unknown,brand:'VAG (VW / Audi / Skoda)'}).brand,undefined)
 assert.equal(productIdentity({...unknown,makes:['Kia'],productBrand:'Kia'}).brand,undefined)
 assert.equal(productIdentity({...unknown,manufacturer:'Test'}).manufacturer,undefined)
 // The seller can confirm different brands for two offers of the same model.
 const g4fc={sku:'DVS-HYUNDAI-G4FC',code:'G4FC'}
 assert.equal(productIdentity(g4fc).brand,'Hyundai Motor Group')
 assert.equal(productIdentity({...g4fc,sku:g4fc.sku+'-V2'}).brand,'Hyundai')
 assert.equal(productIdentity({...g4fc,sku:g4fc.sku+'-V3'}).brand,undefined)
 assert.equal(productIdentity({sku:'DVS-AUDI-CAXA',code:'CAXA'}).brand,'VAG Group')
 assert.equal(productIdentity({sku:'DVS-TOYOTA-1KR-FE',code:'1KR-FE'}).brand,'Toyota')
 const known={sku:'DVS-NISSAN-MR20DE',code:'MR20DE'}
 assert.equal(productIdentity(known).brand,'Nissan')
 assert.equal(productIdentity({...known,sku:known.sku+'-V2'}).brand,undefined)
 assert.throws(()=>productIdentity({...known,code:'MR20DD'}),/Review product identity/)
 assert.equal(productIdentity({...known,productBrand:'Test',brandSource:'https://example.org/'}).brand,'Test')
}
// Rebuild the same page both ways. Pictures and stock must never stand in for a price.
for(const gear of [false,true]){
 const site='https://agregatka77.ru/',dir=gear?'kpp/':'dvigateli/',path=dir+'test.html'
 const {decorate}=require('./storefront.cjs')({site,gear,dir,brands:new Map(),searchRows:[],fitments:[],esc:String})
 const name='Test A1',crumbs=[['Главная',''],[name,path]]
 const item={sku:'TEST',code:'A1',status:gear?'Уточнить наличие':'В наличии',
  gallery:gear?[]:[{webp:'assets/test.webp',alt:name,width:640,height:480}]}
 if(gear){
  const box={...item,id:'TEST',brand:'Test',type:'transmission',kind:'АКПП',aliases:[],url:'test.html',photos:[],
   description:name,price:65000,fitments:[{brand:'Test',model:'Example',engine:'A1',drive:'2WD',source:'https://example.org/'}]}
  const build=p=>require('./transmissions.cjs')([p],[['Test','Example','A1','','a1.html']],String,new Map([['a1.html',{}]]))
  const family=build(box)
  assert(!family.products[0].hasOffer&&!family.rows.some(r=>r[8]))
  assert.throws(()=>build({...box,status:'В наличии'}),/Incomplete transmission/)
  assert.throws(()=>build({...box,offerDrive:'4WD',offerEngine:'A1'}),/Incomplete transmission/)
  Object.assign(item,family.products[0])
 }
 for(const price of [null,65000,null,0,undefined,-1]){
  item.price=price
  const page=decorate('<html><head></head></html>',path,name,{item,name,description:name,crumbs})
  const graph=JSON.parse(page.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph']
  const trail=graph.find(n=>n['@type']==='BreadcrumbList'),entity=graph.find(n=>n!==trail)
  assert.equal(graph.length,2)
  assert.equal(trail.itemListElement.at(-1).item,site+path)
  assert.deepEqual(entity.image,gear?undefined:[site+'assets/test.webp'])
  if(price===65000){
   assert.equal(entity['@type'],'Product')
   assert(!('brand' in entity||'manufacturer' in entity||'mpn' in entity))
   assert.equal(entity.offers.shippingDetails.hasShippingService['@id'],site+'dostavka.html#shipping')
   assert.equal(entity.offers['@type'],'Offer')
   assert.equal(entity.offers.price,price)
   assert.equal(entity.offers.availability,gear?undefined:'https://schema.org/InStock')
  }else{
   assert.equal(entity['@type'],'WebPage')
   assert(!('brand' in entity))
   assert.equal(trail['@id'],site+path+'#breadcrumb')
   assert.deepEqual(entity.breadcrumb,{'@id':trail['@id']})
   assert(!('offers' in entity))
  }
 }
}
// A later offer with a cover must outrank partial offers, without losing ties.
{
 const ready={status:'В наличии',price:100,photo:true}
 const cases=[{...ready,status:'В пути'},{...ready,price:null},{...ready,photo:false},
  {...ready,reference:true},{...ready,price:0},{...ready,price:250},ready]
 const order=mode=>{
  const {offers,others}=create.prioritizeOffers(cases,mode,item=>item.photo)
  assert.deepEqual(offers,[cases[5],ready])
  return offers.concat(others).map(item=>cases.indexOf(item))
 }
 assert.deepEqual(order(''),[5,6,0,1,2,3,4])
 assert.deepEqual(order('available'),[5,6,1,2,4,0,3])
 const chassis={...ready,code:'1KR-FE'}
 const pair=[{...ready,code:'276DT Euro 4',id:'first'},{...ready,code:'276DT Euro 4',id:'second'}]
 const hints=create.prioritizeOffers([chassis,...cases.slice(0,5),...pair],'',item=>item.photo,'276')
 assert.deepEqual(hints.offers,[...pair,chassis])
 assert.deepEqual(hints.others,cases.slice(0,5))
 const partial={code:'M54B25'},exact={code:'M54'},alias={code:'N63B44TU',engineAliases:['N63B44O1']}
 const sample=create.prioritizeOffers([chassis,{code:'A1'},partial,exact],'',item=>item.photo,'M54')
 assert.deepEqual(sample.offers,[chassis])
 assert.deepEqual(sample.others.slice(0,2),[exact,partial])
 assert.deepEqual(sample.markings,[exact,partial])
 assert(sample.reserve)
 assert(create.prioritizeOffers([alias],'',()=>false,'44o').reserve)
}
// The comparison uses full model lists, even when only the first two are expanded.
const same=(key,...values)=>create.sameSpec(key,values.map(value=>({[key]:value})))
assert(same('models',['A','B','C'],['C','B','A']))
assert.deepEqual(create.sharedModels([{models:['Discovery 3','Discovery 4']},{models:['Discovery 4','Discovery 3','Range Rover Sport']},{models:['Discovery 4','Range Rover Sport L320']}]),['Discovery 4'])
assert.deepEqual(create.sharedModels([{models:['Sport']},{models:['Sport L320']}]),[])
assert.deepEqual(create.sharedModels([{models:['A']},{models:[]}]),[])
assert(same('volume','1.6L MPI (Gamma)','1,6 л MPI (Gamma)'))
assert.equal(create.engineSpec('2.7L TDV6 (190 л. с.)'),'2,7\u00a0л TDV6 (190\u00a0л.с.)')
assert(!same('models',['A','B','C'],['A','B','D']))
assert(same('drive','AWD, FWD','FWD, AWD'))
assert(same('mileage','59 000 км','59\u00a0000 км'))
assert(!same('mileage','59 000 км','59 000 км',undefined))
assert(same('warehouse',undefined,''))
assert(same('volume','2.7 л TDV6 (190 л.с.)','2,7 л TDV6 (190 л. с.)'))
assert(!same('volume','1,6 л MPI (110 л. с.)','1,6 л MPI (90 л. с.)'))
assert(!same('origin','Япония','Япония','Корея'))
for(const key of ['price','photo','sku'])assert(!same(key,'x','x'))
const bundledCss=read('assets/css/site.min.css')
for(const file of ['index.html','dostavka.html']){
 const html=read(file)
 assert.equal(html.split('id="callbackCity"').length,2,file)
 const form=html.match(/<form id="callbackRequestForm".*?<\/form>/s)?.[0] || ''
 assert.match(form,/<input [^>]*id="callbackCity" name="Город доставки" [^>]*disabled/,file)
}
for(const file of ['dvigateli/index.html','kpp/index.html','kontakty.html']){
 assert(!read(file).includes('id="callbackCity"'),file)
}
assert(bundledCss.includes('#dvsGrid:empty{min-height:'),'Reserve space before loading the catalog')
assert(bundledCss.includes('#compareDialog tr[hidden]{display:none}'),'Hidden rows must stay hidden on mobile')
let n=0
for(const [folder,items,rows] of [['dvigateli',window.dvsProducts,window.dvsRows.concat(window.dvsFitments)],['kpp',window.kppProducts,window.kppRows]]){
 const find=create(rows)
 const models=create.indexModels(rows,new Set(folder==='dvigateli'?window.dvsReviewRows:[]))
 const published=new Set(items.map(p=>p.sku))
 for(const p of items){
  const html=read(folder+'/'+p.url)
  const title=html.match(/<h1[^>]*>(.*?)<\/h1>/)[1].replaceAll('&amp;','&').replaceAll('&#39;',"'")
  assert(!/\d л(?=$|[\s,.)/])/.test(title),p.url)
  const faq=html.includes('<section id="questions"')
  assert(html.includes('class="lb-item"') && html.includes('class="lb-vin"'),p.url)
  assert.equal(html.includes('class="lb-photo-request"'), !html.includes('class="product-gallery"'),p.url)
  const label=[null,html.match(/<p class="product-models">([^<]+)<\/p>/)?.[1],html.match(/<div class="lb-item-links">(<a href="#[^"]+"[^>]*>.*?<\/a>)/)?.[1]]
  assert(label?.[1] && label[2] && html.includes('id="fit-title"'),p.url)
  assert(html.includes('href="#lb-details"')&&html.includes('href="#lb-delivery"'),p.url)
  assert.match(html,/<button [^>]*data-quote="[^"]+"[^>]*onclick="openCallbackModal\('Расчёт доставки[^"]*, 'delivery'\)"/,p.url)
  assert.equal(html.split('id="callbackCity"').length,2,p.url)
  assert.match(html,/<input [^>]*id="callbackCity" name="Город доставки" [^>]*disabled/,p.url)
  if(faq){
   assert.match(label[2],/^<a href="#questions" class="product-questions-link">Вопросы и ответы <svg .*aria-hidden="true">.*<\/svg><\/a>$/,p.url)
   assert.equal((html.match(/id="questions"/g)||[]).length,1,p.url)
   assert(html.includes('tabindex="-1" data-native-scroll'),p.url)
  }else assert.match(label[2],/^<a href="#fit-title">Применяемость по моделям <svg .*aria-hidden="true">.*<\/svg><\/a>$/,p.url)
  assert.equal(label[1].replaceAll('&amp;','&').replaceAll('&#39;',"'"),models.get(p.url)||'Модели уточняются',p.url)
  if(folder==='dvigateli'){
   assert.match(p.sku,/^DVS-[A-Z0-9]+(?:-[A-Z0-9]+)+$/)
   for(const number of published.has(p.id)?[p.sku]:[p.id,p.sku]){
    const urls=find(number.toLowerCase()).map(r=>r[4].split('#')[0])
    assert.deepEqual([...new Set(urls)],[p.url],number)
   }
  }
  const badge='Арт. '+(p.sku||p.id)
  assert.deepEqual([...new Set(find(badge).map(r=>r[4].split('#')[0]))],[p.url],badge)
  for(const term of [p.sku||p.id,p.code,title,...p.aliases||[]]){
   assert(find(term).some(r=>r[4].split('#')[0]===p.url),term+' → '+p.url)
   n++
  }
 }
}
const skuById=new Map(window.dvsProducts.map(p=>[p.id,p.sku]))
assert.equal(new Set(skuById.values()).size,window.dvsProducts.length)
for(const [id,sku] of [
 ['DVS-TOYOTA-1WW','DVS-TOYOTA-1WW'],['MP-1140','DVS-FORD-AODA'],['DVS-1KR-FE','DVS-TOYOTA-1KR-FE'],
 ['DV-4B11','DVS-MITSUBISHI-4B11'],['DVS-BMW-BMW-I3-EDRIVE','DVS-BMW-I3-EDRIVE'],
 ['DVS-AUDI-CGGA','DVS-VW-CGGA-GOLF-PLUS'],['DVS-FORD-G8DA-HATCHBACK','DVS-FORD-G8DA-HATCHBACK']
])assert.equal(skuById.get(id),sku)
// The catalog selector and the legacy model links must resolve the same
// applications, even when two versions share a chassis or have different labels.
require('../assets/js/vehicle-data.js')
{
 const index=window.vehicleIndex,engines=window.dvsRows.concat(window.dvsFitments),gears=window.kppRows
 const rows=engines.concat(gears),families=new Map()
 for(const [make,variant] of rows){
  if(!families.has(make))families.set(make,new Map())
  families.get(make).set(create.familyName(variant),new Set())
 }
 const picker=require('../assets/js/vehicle-search.js')({index,engines,gears,families,...create})
 assert.equal(picker.resolve('Mercedes-Benz','MERCEDES BENZ C-Class'),'C-Class')
 assert.equal(picker.resolve('Mercedes-Benz','MERCEDES BENZ C-Klasse'),'C-Klasse')
 const grouped=Map.groupBy(rows,r=>r[0])
 let total=0
 for(const [make,file,models] of index){
  const html=read('spravochnik/'+file.replace('.json','.html'))
  for(const [raw,gens,e,k] of models){
   const model=picker.resolve(make,raw)
   assert(html.includes('make='+encodeURIComponent(make)+'&amp;model='+encodeURIComponent(raw)+'#catalog'),raw)
   assert(picker.makesFor.get(model).has(make),make+' '+model)
   const linked=(grouped.get(make)||[]).filter(r=>picker.includes(r,model))
   assert.deepEqual(linked,e.map(i=>engines[i]).concat(k.map(i=>gears[i])),make+' '+raw)
   for(const [,id] of gens)assert(html.includes('id="'+id+'"'),file+'#'+id)
   total++
  }
 }
 for(const [make,name,code] of [['VW','Golf R','DNNF'],['Ford','Focus','G8DA'],['VW','Polo','MQ200'],['Audi','A4','ALT']]){
  const links=rows.filter(r=>r[0]===make&&picker.includes(r,name))
  assert(links.some(r=>r[2]===code),make+' '+name+' '+code)
  assert.deepEqual(picker.find({make,name,text:'',rows:links}).map(c=>c.model),[name])
 }
 assert(!rows.some(r=>r[0]==='Audi'&&r[2]==='CPNB'&&picker.includes(r,'A6 Avant')))
 assert(!rows.some(r=>r[0]==='VW'&&r[2]!=='DNNF'&&picker.includes(r,'Golf R')))
 const z=engines.filter(r=>r[2]==='Z18XER')
 assert.deepEqual(picker.find({text:'Z18XER',rows:z}),[])
 assert.deepEqual([...new Set(z.map(r=>r[4].split('#')[0]))],['opel-z18xer.html'])
 assert.deepEqual([...new Set(z.map(r=>r[0]))].sort(),['Chevrolet','Holden','Opel','Vauxhall'])
 console.log('Verified selector and direct model links:',total)
}
const {inModel,makeOf}=require('./guide-links.cjs')
for(const [make,label,model,expected] of [
 ['Mazda','2 DE','2 / Demio',true],['Mazda','Demio DY','2 / Demio',true],
 ['Mazda','Axela BL','Axela',true],['Mazda','3 BK','3',true],
 ['Mazda','Axela BL','3',false],['Mazda','3 BK','Axela',false],
 ['Mazda','Axela BL','2 / Demio',false],['Mazda','3 MPS BK','3',false],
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
// The same fields feed tiles, comparison, vehicle selection and detailed pages.
for(const name of ['catalog','product-questions','generations','photo-captions']){
 assert.doesNotMatch(read('scripts/'+name+'.json'),/л\.\s+с\./iu,'Use «л.с.» consistently in '+name)
}
const engines=db.products.filter(p=>p.type==='engine')
const base=join(engines)
for(const p of base.products){
 assert.equal(p.url,p.sku.slice(4).toLowerCase()+'.html',p.sku)
 assert(p.fitments.every(f=>f.url===p.url),p.url)
}
for(const p of db.products.filter(p=>p.type==='transmission')){
 assert.equal(p.url,(p.sku||p.code).toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.html',p.id)
}
assert.equal(base.redirects.get('mp-1152.html'),'nissan-mr20de.html')
assert.equal(base.redirects.get('dv-204pt.html'),'land-rover-204pt.html')
for(const code of ['EP6','DCBE','198A4000','CNKA','CUPA','A25A-FXS']){
 const original=engines.filter(x=>x.code===code).map(x=>x.id)
 assert(original.length>=2&&original.every(id=>base.products.some(p=>p.id===id)),code)
}
assert(base.products.some(p=>p.code==='M16A'&&p.brand.includes('Suzuki')&&p.brand.includes('Fiat')))
for(const code of ['YD22ETI','YD22DDTI','MR20DE','MR20DD'])
 assert(base.products.some(p=>p.code.toUpperCase()===code),code)
// Toyota Aygo X shares the 1KR-FE listing. Keep old URLs out of the index.
{
 const old='toyota-1kr-fe2.html',page='toyota-1kr-fe.html'
 const find=create(window.dvsRows.concat(window.dvsFitments))
 const urls=q=>[...new Set(find(q).map(r=>r[4].split('#')[0]))]
 assert.equal(base.redirects.get(old),page)
 assert(read('_redirects').includes('/dvigateli/'+old+' /dvigateli/'+page+' 301'))
 assert(read('dvigateli/'+old).includes('content="0;url='+page+'"'))
 assert(!read('sitemap.xml').includes('/'+old+'</loc>'))
 assert(!window.dvsRows.some(r=>r[2]==='1KR-FE2'||r[4]===old))
 for(const q of ['1KR-FE2','1krfe','DVS-TOYOTA-1KR-FE2','Aygo X KGB70','Тойота Пассо M700A','Дайхатсу Бун M700S','Субару Джасти M910F','Peugeot 108 1KR-FE','Citroën C1 1KR-FE'])
  assert.deepEqual(urls(q),[page],q)
 for(const q of ['Toyota M700S 1KR-FE','Daihatsu M700A 1KR-FE','Toyota RAV4 XA40 A25A-FXS','RAV4 XA50 M20A-FXS','RAV4 XA30 1AD-FTV','Avensis T250 2AZ-FE','Avensis T250 1AZ-FE','bZ4X AWD XEAM10','bZ4X FWD YEAM15','C-HR AX50','GR86 FA20','GT86 FA24','Lexus IS 220d 2AD-FTV'])
  assert.deepEqual(urls(q),[],q)
 for(const [q,code] of [
  ['Тойота Рав4 XA40 гибрид','2AR-FXE'],['Тойота Приус ZVW60','2ZR-FXE'],['Лексус NX 300h','2AR-FXE'],
  ['Landy ZWR90C','2ZR-FXE'],['C-HR MAXH21','M20A-FXS (PHEV)'],['C-HR ZYX20','2ZR-FXE'],
  ['Солтерра YEAM15X','1YM'],['bZ4X XEAM10','1XM'],['Ленд Крузер Прадо J150 2.8','1GD-FTV'],
  ['Toyota Supra A90 3.0','B58B30'],['Toyota Supra A80 3.0','2JZ-GE'],
  ['Subaru BRZ ZC6','4U-GSE'],['Subaru BRZ ZD8','FA24']
 ])assert.deepEqual([...new Set(find(q).map(r=>r[2]))],[code],q)
 assert.deepEqual(new Set(find('Toyota Supra 3.0').map(r=>r[2])),new Set(['B58B30','2JZ-GE']))
 for(const [query,target] of [
  ['2JZGE','toyota-2jz-ge.html'],['3ZRFE','toyota-3zr-fe.html'],['4A91','mitsubishi-4a91.html'],
  ['4G93','mitsubishi-4g93.html'],['4g93 ТНВД MD367149','mitsubishi-4g93.html'],['BME','vw-bme.html'],['D22DTR','ssangyong-d22dtr.html'],
  ['K24A','honda-k24a.html'],['ZFA 955A2.000','fiat-955a2-000.html'],['955A2000','fiat-955a2-000.html']
 ])assert.deepEqual(urls(query),[target],query)
 assert.equal(urls('K20A')[0],'honda-k20a.html')
 assert.deepEqual(urls('K20A2'),['honda-k20a2.html'])
 const guide=read('spravochnik/150.html')
 for(const [model,url] of [['Aygo X',page],['GR Supra','toyota-b48b20.html'],['GR 86','toyota-fa24.html'],['GT 86','toyota-4u-gse.html'],['Land Cruiser / Prado','toyota-1gd-ftv.html']]){
  const section=guide.split('>'+model+'</summary>')[1]?.split('<details')[0]
  assert(section?.includes('../dvigateli/'+url),model)
 }
}
// Typing the last W must restore wagon results after matching the sedan.
{
 const find=create(window.dvsRows.concat(window.dvsFitments))
 const listings=q=>[...new Set(find(q).map(r=>r[4].split('#')[0]))]
 for(const q of ['1узфе','Тойота Аристо UZS143','Краун Маджеста UZS143','Цельсиор UCF20','Тойота Соарер 1UZ-FE','Lexus SC400','Лексус ЛС400','Lexus GS 400 1UZ-FE'])
  assert.deepEqual(listings(q),['toyota-1uz-fe.html'],q)
 for(const q of ['BMW X4 F26 N20B20A','БМВ 528i F10 N20B20A','BMW 428i F36 N20B20A','BMW N20B20A Turbo'])
  assert.deepEqual(listings(q),['bmw-n20b20a.html'],q)
 for(const q of ['N55B30','N55 B30 A','BMW 335i F30 N55B30A','БМВ 535i F10 N55B30A','BMW X4 M40i F26','BMW X5 E70 N55B30A'])
  assert.deepEqual(listings(q),['bmw-n55b30a.html'],q)
 assert.deepEqual(listings('BMW X5 G05 N55B30A'),[])
 for(const q of ['Toyota Aristo S160 1UZ-FE','Lexus GS S140 1UZ-FE','BMW X1 F48 N20B20A'])
  assert.deepEqual(listings(q),[],q)
 assert(find('BMW X4 F26 N20B20A').every(r=>r[4]==='bmw-n20b20a.html#fit-title'))
 const frames=q=>[...new Set(find(q,'Toyota').filter(r=>r[2]==='1JZ-GE').map(r=>r[1]))]
 for(const [code,model] of [['JZX115','Mark II'],['JZX115W','Mark II Wagon Blit'],['JZS173','Crown'],['JZS173W','Crown Estate']])
  assert.deepEqual(frames(code),[model+' '+code],code)
 for(const q of ['Progres JCG10 4WD','Progres JCG15 RWD','Progres 1JZ-FSE','1JZ-GTE','Supra 1JZ-GE'])
  assert.deepEqual(frames(q),[],q)
}
// P300e is a vehicle designation. The combustion engine depends on the model.
{
 const find=create(window.dvsRows.concat(window.dvsFitments))
 const codes=query=>[...new Set(find(query,'Land Rover').map(r=>r[2]))]
 for(const q of ['Discovery Sport P300e','Evoque P270e','PT153 1.5','AJ20P3 1,5л','DVS-LAND-ROVER-PT153'])
  assert.deepEqual(codes(q),['PT153'],q)
 for(const q of ['Defender P300e','Range Rover L405 P400e','Velar P400e','PT204 2,0','AJ20P4 2.0L'])
  assert.deepEqual(codes(q),['PT204'],q)
 for(const q of ['PT153 2.0','PT204 1,5','PT153 Defender','PT204 Evoque P300e','PT204 Discovery Sport PHEV'])
  assert.deepEqual(codes(q),[],q)
 assert.deepEqual(codes('204PT'),['204PT'])
 const previous='land-rover-pt204-phev.html',current='land-rover-pt153.html'
 assert.equal(base.redirects.get(previous),current)
 assert(!window.dvsRows.some(r=>r[2]==='PT204-PHEV'||r[4]===previous))
 assert(read('dvigateli/'+previous).includes('content="0;url='+current+'"'))
 const sitemap=read('sitemap.xml')
 assert(sitemap.includes('/'+current+'</loc>')&&!sitemap.includes('/'+previous+'</loc>'))
}
{
 const find=create(window.dvsRows.concat(window.dvsFitments))
 const page='mazda-zy-ve.html'
 const models=q=>find(q,'Mazda').filter(r=>r[4]===page).map(r=>r[1])
 for(const [q,model] of [
  ['ZYVE BK5P','Axela BK'],['Аксела BL5FW','Axela BL'],['ZY-VE BL5FP','Axela BL'],
  ['Демио DY5R','Demio DY'],['ZYVE DY5W','Demio DY'],['DE5FS 1.5','Demio DE'],
  ['Вериса DC5R','Verisa DC'],['ZYVE DC5W','Verisa DC']
 ])assert.deepEqual(models(q),[model],q)
 for(const q of ['Axela DE5FS','Demio BL5FW','ZY-VE 1.3'])assert.deepEqual(models(q),[],q)
 const guide=read('spravochnik/94.html')
 for(const name of ['2 / Demio','Axela','Verisa']){
  const section=guide.split('>'+name+'</summary>')[1]?.split('<details')[0]
  assert(section?.includes('../dvigateli/'+page),name)
 }
 assert(!guide.includes('3 / Axela'))
 for(let i=3922;i<=3931;i++)assert(guide.includes('id="g-'+i+'"'))
}
{
 const motors=window.dvsRows.concat(window.dvsFitments),gears=window.kppRows
 const guide=window.vehicleIndex.find(([make])=>make==='Mazda')[2]
 const expected={
  '3 BK':['L3-VDT','L3C1','LF-DE','LF-VE','Y6','Z6'],
  '3 BL':['L3-VDT','L5-VE','LF-DE','LF-VE','R2AA','Y6','Z6'],
  '3 BM':['P5-VPS','PE-VPS','SH-VPTS'],
  '3 BP':['HF-VPH','PE-VPS','PE-VPS-MH','S8-DPTS'],
  'Axela BK':['LF-VE','ZY-VE'],'Axela BL':['LF-VE','ZY-VE']
 }
 const find=create(motors),boxes=create(gears)
 const filenames=rows=>[...new Set(rows.map(r=>r[4].split('#')[0]))].sort()
 const codes=rows=>[...new Set(rows.map(r=>r[2]))].sort()
 assert.deepEqual(guide.filter(([n])=>['3','3 / Axela','Axela'].includes(n)).map(r=>r[0]),['3','Axela'])
 for(const name of ['3','Axela']){
  const [,,e,k]=guide.find(([n])=>n===name)
  const target=motors.filter(r=>r[0]==='Mazda'&&r[1].startsWith(name+' '))
  assert.deepEqual(e.map(i=>motors[i]),target)
  assert.deepEqual([...new Set(target.map(r=>r[1]))].sort(),Object.keys(expected).filter(v=>v.startsWith(name+' ')))
  for(const [gen,items] of Object.entries(expected).filter(([g])=>g.startsWith(name+' '))){
   assert.deepEqual(codes(target.filter(r=>r[1]===gen)),items,gen)
   assert.deepEqual(codes(find('Mazda '+gen)),items,gen)
  }
  const transmissions=k.map(i=>gears[i])
  assert.deepEqual(codes(transmissions),name==='3'?['C66M-R','F35M-R','FN4A-EL','FS5A-EL','FW6A-EL']:[])
  if(name==='3')assert.deepEqual(transmissions.filter(r=>r[2]==='FW6A-EL').map(r=>[r[1],r[5],r[6],r[8]]),[['3 BM','PE-VPS','2WD',true]])
  const queries=name==='3'?['Mazda 3','Мазда 3','Mazda3','Мазда3','купить двигатель мазда 3']:
   ['Axela','Мазда Аксела','Аксэла','Mazda 3 / Axela','3/Axela','мазда 3 аксела']
  for(const q of queries){
   assert.deepEqual(filenames(find(q)),filenames(target),q)
   assert.deepEqual(filenames(boxes(q)),filenames(transmissions),q)
  }
  assert.deepEqual(filenames(find(name,'Mazda')),filenames(target))
 }
 for(const text of ['Mazda 3 ZY-VE','Mazda Axela Z6','Axela BP','Мазда 3 CX-30'])assert.deepEqual(find(text),[],text)
 for(const text of ['Mazda','Mazda 3','Mazda 32','Mazda 323','Mazda 3','Mazda 3 / Axela','Mazda 3.0','Mazda 3 MPS'])
  assert.deepEqual(find(text),create(motors)(text),text)
 assert.equal(find('Mazda 3 LF-VE').length,2)
 assert(find('Mazda 3 LF-VE').every(r=>r[4].endsWith('#fit-title')))
 assert(find('Mazda Axela LF-VE').every(r=>!r[4].includes('#')))
}
{
 const find=create(window.dvsRows.concat(window.dvsFitments))
 const page='nissan-vq25de.html'
 const applications=(q,brand)=>find(q,brand).filter(r=>r[4]===page).map(r=>r[1])
 for(const [q,make,model] of [
  ['Теана J32 2.5 V6','Nissan','Teana J32'],['Цефиро WPA32','Nissan','Cefiro Wagon WA32'],
  ['Элгранд MNE51','Nissan','Elgrand E51'],['Фуга 250GT','Nissan','Fuga Y50'],
  ['Самсунг SM525V','Renault Samsung','SM5 KPQ'],['СМ7 L47','Renault Samsung','SM7 L47'],
  ['Галю J32','Mitsuoka','Galue J32']
 ])assert.deepEqual(applications(q,make),[model],q)
 for(const q of ['Teana J32 4WD','TNJ32','Cefiro A33','Fuga Y51','SM7 EX2','VQ25HR','VQ25DD','QR25DE'])
  assert.deepEqual(applications(q),[],q)
 assert(find('Teana J32 4WD','Nissan').some(r=>r[2]==='QR25DE'))
 assert(!applications('VQ25DE','Infiniti').length)
 assert(read('spravochnik/105.html').includes('../dvigateli/'+page))
 const samsung=read('spravochnik/132.html')
 for(const name of ['SM 5','SM 7']){
  const section=samsung.split('>'+name+'</summary>')[1]?.split('<details')[0]
  assert(section?.includes('../dvigateli/'+page),name)
 }
 assert(!inModel('Renault Samsung','SM7 L47','SM 5'))
 const qr=base.products.find(p=>p.id==='DV-QR25DE')
 assert(read('dvigateli/'+page).includes('href="'+qr.url+'"'))
 assert(read('dvigateli/'+qr.url).includes('href="'+page+'"'))
}
{
 const find=create(window.dvsRows.concat(window.dvsFitments))
 for(const [make,q,code,model] of [
  ['Nissan','Кубик YGZ11','HR15DE','Cube Cubic Z11'],
  ['Nissan','Ноут E12 DIG-S','HR12DDR','Note E12'],
  ['Nissan','Мурано Z51 3.5','VQ35DE','Murano Z51'],
  ['Nissan','Патрол Y62','VQ40DE','Patrol Y62'],
  ['Nissan','Лиф AZE0','EM57','Leaf AZE0'],
  ['Nissan','Серена HC27 e-POWER','EM57','Serena C27'],
  ['Nissan','Микра HR09DET','H4Bt','Micra K14'],
  ['Nissan','Таунстар XFK EV','5AQ 60','Townstar NFK'],
  ['Nissan','Таунстар DIG-T','H5H E4','Townstar NFK'],
  ['Nissan','Примастар X83 1.9','F9Q','Primastar X83'],
  ['Mazda','Фамилия Y12 1.5','HR15DE','Familia Van Y12'],
  ['Datsun','GO+','HR12DE','GO+ I']
 ])assert(find(q,make).some(r=>r[2]===code && r[1]===model),make+' '+q)
 for(const p of base.products.filter(p=>p.fuel==='Электричество'||p.fuelCell)){
  const html=read('dvigateli/'+p.url)
  assert(!/компресси|ДВС/i.test(html),p.code)
  // The Product taxonomy is only present with a price. Check the visible heading on every page.
  assert.match(html,p.fuelCell?/<h1>Блок топливных элементов\s/:/<h1>Электро(?:двигатель|привод|мотор)\s/,p.code)
 }
 for(const sku of ['DVS-ALFA-ROMEO-939A-000','DVS-ALFA-ROMEO-939A000']){
  const page=window.dvsProducts.find(p=>p.id===sku).url
  assert.deepEqual([...new Set(find(sku.toLowerCase()).map(r=>r[4]))],[page])
 }
 // A retired SKU must not match the longer YD22DDTi SKU by prefix.
 const removed='nissan-yd22ddt.html'
 assert(!window.dvsProducts.some(p=>p.url===removed||p.sku==='DVS-NISSAN-YD22DDT'))
 assert(!read('sitemap.xml').includes('/'+removed+'</loc>'))
 assert(read('dvigateli/'+removed).includes('content="0;url=marka-nissan.html"'))
 for(const name of ['Ниссан Альмера YD22DDT','DVS-NISSAN-YD22DDT','YD22DDT']){
  assert.deepEqual(find(name),[],name)
  assert.deepEqual([...new Set(find(name+'i').map(r=>r[2]))],['YD22DDTi'],name+'i')
 }
 assert.deepEqual(find('','Nissan','','YD22DDT'),[])
 assert(find('','Nissan','','YD22DDTi').some(r=>r[2]==='YD22DDTi'))
 for(const q of ['Ariya EM57','Leaf ZE0','Leaf E12 EM57','Note E13 EM57','Townstar JE0','Serena C28 HR12DE'])
  assert(!find(q,'Nissan').length,q)
 for(const [label,model] of [['Frontier D40','Navara / Frontier'],['Tiida C11','Tiida / Versa'],['Pulsar C13','Almera / Pulsar']])
  assert(inModel('Nissan',label,model),label)
 assert(!inModel('Nissan','Almera Classic B10','Almera / Pulsar'))
 for(const p of base.products.filter(p=>p.offerMake && join.hasOffer(p))){
  const rows=window.dvsRows.filter(r=>r[4].split('#')[0]===p.url)
  const makes=[p.offerMake,...p.additionalOfferMakes||[]]
  for(const make of makes)assert(rows.some(r=>r[0]===make),p.code+' '+make)
  for(const row of rows)assert.equal(row[4].endsWith('#fit-title'),!makes.includes(row[0]),p.code+' '+row[0])
 }
}
{
 const find=create(window.dvsRows.concat(window.dvsFitments))
 const mitsubishi=q=>[...new Set(find(q,'Mitsubishi').map(r=>r[2]))]
 for(const [q,code] of [
  ['Дигнити VQ35HR','VQ35HR'],['Лансер Эволюшн X','4B11T'],['Лансер Эво 9','4G63T'],['Паджеро 4 V93W','6G72'],['Спейс Стар A05A','3A90'],['Space Star A03A','3A92'],['Кольт M134.910','3A91'],['Colt M135.930','4A90'],
  ['Лансер CS3W','4G18'],['Лансер Эволюшн CT9A','4G63T'],['Эволюшн CZ4A','4B11T'],
  ['Делика D5 CV4W','4B11'],['Делика CV2W','4J11'],['Галант Фортис CY3A','4B10'],
  ['Паджеро V64W','4D56'],['Паджеро Спорт 3.2','4M41'],['eK Space B11A','3B20'],
  ['Эклипс Кросс GL3W','4B12'],['i-MiEV HA3W','Y4F1'],['Лансер Карго CVAY12','CR12DE']
 ])assert.deepEqual(mitsubishi(q),[code],q)
 for(const q of ['Space Star 3B20','Space Star 3A91','Space Star A05A 3A92','Lancer Evolution X 4G63T','Lancer Evolution CZ4A 4G63T','Lancer 10 4G18','Паджеро 3 4N15','Lancer 4G18 VIII','ASX 4B11T','Colt 3A90'])
  assert.deepEqual(mitsubishi(q),[],q)
 for(const [label,model] of [['L200 IV','L 200'],['Airtrek CU2W','Outlander / Airtrek'],['RVR GA3W','ASX / RVR / Outlander Sport'],['3000GT Z16','3000 GT'],['Pajero iO','Pajero Pinin / Shogun Pinin / Montero iO']])
  assert(inModel('Mitsubishi',label,model),label)
 assert(!inModel('Mitsubishi','Pajero Sport KS','Pajero'))
 assert(!inModel('Mitsubishi','Outlander Sport GA','Outlander / Airtrek'))
 for(const [alias,page] of [['mitsubishi-m134-910.html','mitsubishi-3a91.html'],['mitsubishi-m135-930.html','mitsubishi-4a90.html']]){
  assert.equal(base.redirects.get(alias),page)
  assert(!read('sitemap.xml').includes('/'+alias+'</loc>'))
  assert(read('dvigateli/'+alias).includes('content="0;url='+page+'"'))
 }
}
{
 const find=create(window.dvsRows.concat(window.dvsFitments))
 const unique=(q,b='Ford')=>[...new Set(find(q,b).map(r=>r[2]))]
 for(const [q,code] of [
  ['Форд Ка FD4','169A1000'],['Ka RU8 BAAA','169A1000'],['Ка 2 169A1.000','169A1000'],
  ['Фиеста 1.25','SNJA'],['Фиеста 1,25','SNJA'],['Фокус 3 SFDB','SFDB'],['Мондео IV HUBA','HUBA'],['Фиеста 6 SFJA','SFJA'],
  ['Галакси 1 AFN','AFN'],['Куга 2 TXDA','TXDA'],['Эверест 3.2','Duratorq-3.2-TDCi'],
  ['Focus 2 HYDA','HYDA'],['Гранд С-Макс XWDB','XWDB'],['Пума ST 1.5 YZJA-PUMA','YZJA-PUMA']
 ])assert.deepEqual(unique(q),[code],q)
 assert.deepEqual(unique('Форд Ка+').sort(),['B2KA','YSKD'])
 assert.deepEqual(unique('Ford Ka').sort(),['169A1000','JAJA'])
 for(const q of ['Ka RU8 199A3000','Фокус 4 TXDA','Fiesta 1.5 SFJA','Puma XWDB','Focus 3 HYDA','Kuga III M8MA','Focus III HJBA','Galaxy HUWA'])
  assert.deepEqual(unique(q),[],q)
 unique('Ford Ka')
 assert.deepEqual(unique('Ford Ka+').sort(),['B2KA','YSKD'])
 unique('Фиеста 1.2')
 assert.deepEqual(unique('Фиеста 1.25'),['SNJA'])
 for(const id of ['FD4','BAAA','169A1000'])assert(find('','Ford','Ka RU8',id).some(r=>r[2]==='169A1000'),id)
 for(const [brand,q,code] of [['Fiat','Panda 169','169A1000'],['Fiat','500 312','169A1000'],['Seat','Alhambra 7M','AFN'],['VW','Sharan I','1Z']])
  assert(unique(q,brand).includes(code),q)
 assert.equal(base.redirects.get('ford-199a3000.html'),'ford-169a1000.html')
 assert(!inModel('Ford','Capri EV','Capri'))
 for(const [label,model] of [['Capri EV','Capri SUV'],['Fusion JU2','Fusion European'],['Focus ST DYB','Focus ST'],['Ranger Raptor III','Raptor Ranger']])
  assert(inModel('Ford',label,model),label)
}
{
 const find=create(window.dvsRows.concat(window.dvsFitments))
 const unique=q=>[...new Set(find(q,'Audi').map(r=>r[2]))]
 for(const [q,code] of [
  ['Ауди А3 8P BSE','BSE'],['A3 8P BZB','BZB'],['A4 B5 AWT','AWT'],['A4 B5 AFN','AFN'],
  ['A3 8L ASZ','ASZ'],['A4 B6 2,0 AWA','AWA'],['S4 B7 BBK','BBK'],['RS 4 B8 CFSA','CFSA'],
  ['RS5 CFSA','CFSA'],['Ку 7 4M CVZA','CVZA'],['Ауди Ку5 CTBA','CTBA'],['A3 8Y DGEA','DGEA'],
  ['РС 3 8V CZGB','CZGB'],['RS Q3 8U CTSA','CTSA'],['TT RS CEPB','CEPB'],['Q6 е-трон 285','Audi-Q6ET-285']
 ])assert.deepEqual(unique(q),[code],q)
 for(const q of ['A3 8L BSE','A4 B7 BSE','A3 8L AFN','A1 8X CAVE','A4 B7 BMP','A4 B6 BBK',
  'S4 B8 CFSA','Q7 CZAC','TT 8J CCZB','S3 8V CZGB','A6 C7 CNCD','S5 CFSA','A4 1.8 AWA'])
  assert.deepEqual(unique(q),[],q)
 for(const [label,name] of [['RS4 B8','RS 4 Avant'],['Q6 e-tron J3','Q6'],['S8 D4','S8 Plus'],['RS3 8Y','RS 3']])
  assert(inModel('Audi',label,name),name)
 assert(!inModel('Audi','RS4 B8','S4'))
}
{
 const search=create(window.dvsRows.concat(window.dvsFitments))
 const unique=q=>[...new Set(search(q,'BMW').map(r=>r[2]))]
 for(const [q,code] of [
  ['БМВ 3 серия F30 318i','B38B15'],['BMW 3 Series F30 320i N20B20A','N20B20A'],
  ['BMW M550d F10','N57D30S1'],['M550d G30','B57D30'],['X3 M F97','S58B30'],
  ['БМВ Х5 М F85','S63B44'],['М8 F92','S63B44T4'],['iX I20','BMW-Gen5-Dual'],
  ['iX3 G08','BMW-Gen5-Single'],['BMW X1 F48 B48A20','B48A20'],['X2 F39 18i','B38A15M1'],
  ['F87 Competition','S55B30'],['Z3 M E36/8 S54B32','S54B32'],['BMW i3 IB1P25B','BMW-i3-eDrive']
 ])assert.deepEqual(unique(q),[code],q)
 for(const q of ['M3 G20','X3 F97','X5 M E53','X3 G08','G30 N57D30S1','M8 G15','E65 N74B60',
  'F48 B48B20','F45 B38B15','F40 B47D20','X1 E84 N13B16','iX I20 Gen5-Single'])
  assert.deepEqual(unique(q),[],q)
 for(const [label,name] of [['1er F20','1 Series'],['2er F45','2 Series Active Tourer'],
  ['2er F46','2 Series Gran Tourer'],['4er F36','4 Series Gran'],['M8 F93','M8 Gran']])
  assert(inModel('BMW',label,name),name)
 assert(!inModel('BMW','M3 E90','3 Series'))
 assert(!inModel('BMW','2er F44','2 Series Active Tourer'))
 assert(!inModel('BMW','M2 F87','M2 CS','базовая версия'))
}
{
 const search=create(window.dvsRows.concat(window.dvsFitments))
 const unique=(q,b='Audi')=>[...new Set(search(q,b).map(r=>r[2]))]
 assert(!inModel('Audi','A6 C7','A6 Avant','седан 4G25CA, Северная Америка'))
 assert(inModel('Audi','A6 C7','A6','седан 4G25CA, Северная Америка'))
 assert(inModel('VW','Golf VIII','Golf R','Golf R 20 Years 4Motion'))
 assert(!inModel('VW','Golf VIII','Golf R','GTD'))
 assert(inModel('Seat','Leon 1M','Leon Cupra R','Cupra R'))
 // Retired applications have no verified successor. Keep the actual product
 // pages and the unrelated, reviewed aliases independent of these old URLs.
 const rules=new Map(read('_redirects').trim().split('\n').map(line=>line.split(' ')))
 for(const name of ['awx-176','cdmd','cmsa-449','ctga-w12','cxza','dctb',
  'dhra','dkzf-150','dnxb','dtha-220','aga-120','dcsa','dhnf','djtb',
  'dkwb','dkzf','dtpa-257']){
  const old='audi-'+name+'.html'
  assert(!base.redirects.has(old),old)
  assert.equal(rules.get('/dvigateli/'+old),'/dvigateli/marka-audi.html',old)
  assert(read('dvigateli/'+old).includes('href="marka-audi.html"'),old)
 }
 for(const [old,page] of [
  ['audi-dkge.html','audi-deua.html'],['audi-cduc-184.html','audi-cdud.html'],
  ['audi-btr-235.html','audi-bvn.html'],['audi-crte-190.html','audi-ctba.html']
 ])assert.equal(base.redirects.get(old),page,old)
 for(const [q,code,brand] of [
  ['A3 8P 1.4 CMSA','CMSA'],['A6 C5 1.9 AWX','AWX'],['Q3 F3 DXNB','DXNB'],
  ['SQ7 DCUE','DCUE'],['RS4 B9 DECC','DECC'],['RS7 DJPB','DJPB'],['SQ8 DHVA','DHVA'],
  ['Q5 8R CPNB','CPNB'],['A5 8F CDHB','CDHB'],['Q3 Sportback DTHA','DTHA'],
  ['A8 D4 CTGA','CTGA'],['TT 8N BAM','BAM'],['A7 4K DTPA','DTPA'],
  ['Golf VIII DNNF','DNNF','VW'],['Octavia 5E CXXA','CXXA','Skoda'],
  ['Leon 5F CXXA','CXXA','Seat'],['CXZA','CXZA','Porsche']
 ])assert.deepEqual(unique(q,brand),[code],q)
 for(const q of ['A1 CXXA','A3 DNNF','R8 CMSA','TT AWX','A8 6.3 CTGA','S6 DECC','RS6 DCUE',
  'S8 DHVA','A6 3.0 DTHA','RS4 DXNB','A3 8Y DKZA','A5 8T CVMD','S6 DTPA','RS Q8 DJPB','A5 DKWB'])
  assert.deepEqual(unique(q),[],q)
}
const publishedPath=(result,file)=>result.redirects.get(file)||file
const inactive=join(engines.map(p=>({...p,price:null,status:'Нет в наличии',photos:[],thumbnail:''})))
for(const family of require('./engine-families.json'))for(const id of family.separate||[]){
 const published=base.products.find(p=>p.id===id)
 assert(published&&inactive.products.some(p=>p.id===id&&p.url===published.url&&p.sku===published.sku),id)
}
const offers=new Map(base.products.filter(join.hasOffer).map(p=>[p.url,p.id]))
const pool=engines.filter(x=>!join.hasOffer(x)&&offers.has(publishedPath(base,x.url)))
const identity=result=>result.products.map(p=>[p.url,p.id,p.sku,p.status])
assert.deepEqual(identity(join(engines.map(p=>({...p,photos:[],thumbnail:''})))),identity(base))
for(const item of pool){
 const url=publishedPath(base,item.url)
 const updated=engines.map(p=>p.id===item.id?{...p,price:123456}:p)
 const result=join(updated)
 assert(result.products.some(p=>p.url===url&&p.id===offers.get(url)),url)
 const main=result.products.find(p=>p.url===url),extra=result.products.find(p=>p.id===item.id)
 assert.equal(extra.price,123456)
 assert.equal(extra.url,item.url===url?url.replace('.html','-v2.html'):item.url)
 assert(main.versions.some(v=>v.url===extra.url)&&extra.versions.some(v=>v.url===main.url))
 assert.equal(main.sku,skuById.get(main.id))
 assert.notEqual(main.sku,extra.sku)
 const testRows=[main,extra].map(p=>[p.brand,p.fitments[0]?.model||p.models,p.code,'',p.url])
 const lookup=create(testRows,{dvsProducts:[extra,main]})
 for(const p of [main,extra])assert.deepEqual(lookup(p.sku).map(r=>r[4]),[p.url])
 assert(!result.redirects.has(item.url))
 const undo=join(updated.map(p=>p.id===item.id?item:p))
 assert.deepEqual(identity(undo),identity(base))
 assert.equal(publishedPath(undo,item.url),url)
 const rows=result.products.flatMap(p=>p.fitments.map(f=>[f.brand,f.model,f.code,f.spec,f.url]))
 const {stock,byUrl}=require('./cards.cjs')(String,result.products)
 require('./transmissions.cjs')(db.products.filter(p=>p.type==='transmission'),rows.concat(require('./fitments.cjs')(rows,stock)),String,byUrl)
}
let links=0
for(const v of db.vehicles){
 const page=read('spravochnik/'+v.file.replace('.json','.html'))
 const ids=new Set([...page.matchAll(/id="(g-[^"]+)"/g)].map(m=>m[1]))
 const requests=[...page.matchAll(/#([^"]+)">Подобрать по VIN<\/a>/g)]
 assert.equal(requests.length,page.split('>Подобрать по VIN</a>').length-1,v.file)
 for(const [,hash] of requests){
  const a=new URLSearchParams(hash.replaceAll('&amp;','&'))
  assert.deepEqual([...a.keys()].sort(),['engine-request','generation','variant'],hash)
  // The decoded subject goes straight into the callback dialog title.
  assert(a.get('engine-request').startsWith(makeOf(v.name)+' '),hash)
  assert(ids.has(a.get('generation')),hash)
  assert(a.get('variant')?.length<=240&&a.get('variant').trim(),hash)
  assert(a.get('engine-request').length+' — agregatka77.ru'.length<=160,hash)
  links++
 }
}
assert(links>0)
const count=require('./check-calculator.cjs')(read)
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
 for(const date of [r.sourceCheckedOn,r.checkedOn])if(date!=null){
  assert.match(date,/^\d{4}-\d{2}-\d{2}$/,p.id)
  assert.equal(new Date(date).toISOString().slice(0,10),date,p.id)
 }
 if(r.sourceCheckedOn&&r.checkedOn)assert.equal(r.sourceCheckedOn,r.checkedOn,p.id)
 if(r.checkedOn){
  assert(previousFields.every(k=>r[k]&&r[k].trim()),p.id+' '+r.model)
  assert.equal(new Date(r.checkedOn).toISOString().slice(0,10),r.checkedOn)
 }
 if(r.axis)assert(r.drive==='2WD'&&['FWD','RWD'].includes(r.axis),p.id)
}

// The privacy guard must run before analytics, even for an incoming URL.
const home=read('index.html')
const scrub=home.match(/<script>\s*(\/\/ Remove personal search terms[\s\S]*?)<\/script>/)[1]
const guard={window:{},URL,location:new URL('https://example.org/')}
vm.runInNewContext(scrub,guard)
for(const p of window.dvsProducts.concat(window.kppProducts)){
 for(const sku of [p.id,p.sku].filter(Boolean))for(const label of [sku,'Арт. '+sku])assert(!guard.window.privateTerm(label),label)
}
for(const [q,kept] of [['ABC121234567',false],['BK5P1234567',false],['+7 (999) 555-12-34',false],['ABC123456789DEF12',false],['ABC12-1234567',false],['test@example.invalid',false],['JF011E',true],['Nissan Qashqai J11 MR20DD',true]]){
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
assert.equal(report.fieldVitals.unversioned['catalog/mobile/CLS'].status,'small_sample')
assert.equal(inspect({}).fieldVitals.unversioned['home/mobile/INP'].status,'no_data')
assert.equal(inspect({pages:[{url:'/spravochnik/',selected:'/spravochnik/index.html',system:'google'}]}).canonical['google/plain/canonical'],1)
const slow=inspect({vitals:Array(30).fill({template:'home',device:'mobile',score:2501,name:'LCP',build:'1234567890-1234567890'})})
assert.equal(slow.fieldVitals['1234567890-1234567890']['home/mobile/LCP'].status,'over_limit')
assert.equal(report.sales['google/mobile/product_entry/vin/won'],1)
assert.equal(report.sales['unknown/unknown/unknown/chat/lost'],1)
assert(!/private|JF011E|local/.test(JSON.stringify(report)))

// Every published make/model/code query must retain its own target, including direct offers.
{
 const rows=window.dvsRows.concat(window.dvsFitments)
 const motor=create(rows)
 assert.equal(window.dvsSpecs.length,rows.length)
 for(const [make,model,code,from,to,hp,trim] of require('./engine-specs.json')){
  for(const year of new Set([from,to])){
   const query=[make,model,code,trim,year,hp&&hp+' л.с.'].filter(Boolean).join(' ')
   assert(motor(query).some(r=>r[0]===make&&r[1]===model&&r[2]===code&&!r[4].includes('#')),query)
  }
 }
 for(const [q,code] of [
  ['Н55В30А','N55B30A'],['Н55Б30А','N55B30A'],['БМВ Н55','N55B30A'],
  ['Н55В30А 306 л. с.','N55B30A'],['BMW N55B30A F30 2013','N55B30A'],
  ['BMW 335i 2013','N55B30A'],['BMW 328i 2013 245 лс','N20B20A'],
  ['BMW X4 M40i 2017 360 лс','N55B30A'],['Г4ФЦ','G4FC'],['СВВА','CWVA'],['КР25ДЕ','QR25DE'],
  ['МР20ДЕ','MR20DE'],['Фокус 2 2009 145 лс','AODA'],['Солярис 2014 123 лс','G4FC'],
  ['М274.920 W205 2016 211 л.с.','M274.920'],['508PS','508PS']
 ])assert(motor(q).some(r=>r[2]===code&&!r[4].includes('#')),q)
 for(const q of ['BMW 320i 2013 245 л.с.','BMW 335i F30 2022','BMW X4 M40i 306 лс',
  'BMW 335i 2013 184 лс','N55B30A 1306 лс','Solaris G4FC 2022','BMW 335i 2013 2021'])assert.deepEqual(motor(q),[],q)
 for(const [part,code] of [['M4','M40B18'],['M5','M54B30'],['M6','M62B44'],['ka','B2KA'],['А18Х','A18XER']]){
  assert(motor(part).some(r=>r[2]===code),part)
 }
 assert(!motor('BMW M5').some(r=>r[2]==='M54B30'))
 assert(motor('Peugeot 2008').some(r=>r[1].startsWith('2008 ')))
 assert.equal(new Set(motor('Рио 2013 123 л.с.').filter(r=>r[2]==='G4FC').map(r=>r[4])).size,2)
 assert(motor('N55B30A 306 л.с.').length>0)
 assert(motor('N55B30A').some(r=>r[1]==='M2 F87'),'removing a power filter restores all matching versions')
 for(const vol of ['1.6L','1,6 л','1.6 L','1,6л']){
  assert.deepEqual([...new Set(motor('G4FC '+vol).map(r=>r[4]))].sort(),['hyundai-g4fc-v2.html','hyundai-g4fc.html'])
 }
 for(const unit of ['л.с.','л. с.','лс']){
  const found=motor('276DT 190 '+unit)
  assert.deepEqual([...new Set(found.map(r=>r[4]))].sort(),['land-rover-276dt-euro-4-v2.html','land-rover-276dt-euro-4.html'])
  assert(found.every(r=>r[0]==='Land Rover'))
 }
 assert(motor('BMW MINI/MINI Countryman F60 B38A15').some(r=>r[4].split('#')[0]==='bmw-b38a15.html'))
 let paths=0
 for(const [data,find] of [[rows,motor],[window.kppRows,create(window.kppRows)]]){
  for(const [b,m,c,,file] of data){
   const q=[b,m,c].join(' ')
   assert(find(q).some(r=>r[4].split('#')[0]===file.split('#')[0]),q+' -> '+file)
   paths++
  }
 }
 for(const [left,right] of [['дизельный','дизель'],['бензиновый','бензин'],['электрический','электричество']])
  assert.deepEqual(motor(left),motor(right))
 const electric=new Set(base.products.filter(p=>p.fuel==='Электричество').map(p=>p.url))
 const nonIce=new Set([...electric,...base.products.filter(p=>p.fuelCell).map(p=>p.url)])
 const urls=rs=>new Set(rs.map(r=>r[4].split('#')[0]))
 assert.deepEqual(urls(motor('электромотор')),electric)
 assert.deepEqual(motor('двс'),motor('двигатели').filter(r=>!nonIce.has(r[4].split('#')[0])))
 assert(urls(motor('Citroen электро')).has('citroen-em-100.html'))
 assert(!urls(motor('Citroen ДВС')).has('citroen-em-100.html'))
 assert(urls(motor('Citroen')).has('citroen-em-100.html'))
 for(const q of ['Ford Focus II седан QQDB','Ford Focus II универсал QQDB'])assert(motor(q).some(r=>r[4]==='ford-qqdb.html'),q)
 assert(!motor('Ford Focus II кабриолет QQDB').some(r=>r[4]==='ford-qqdb.html'))
 for(const [make,model,code,sku] of window.dvsFitments){
  const item=window.dvsStock.find(x=>x.id===sku)
  assert(motor([make,model,code].join(' ')).some(r=>r[4]===item.url),sku+' '+model)
 }
 // The mobile switch reuses the desktop navigation and works before scripts run.
 for(const [file,active] of [['index.html',0],['dvigateli/index.html',0],['kpp/index.html',1],['dostavka.html',-1]]){
  const group=read(file).match(/<div class="store-catalog">([\s\S]*?)<\/div>/)?.[1]
  assert(group,file)
  const links=[...group.matchAll(/<a ([^>]+)>([\s\S]*?)<\/a>/g)]
  assert.equal(links.length,2,file)
  for(const [i,[,attrs,body]] of links.entries()){
   const url=new URL(attrs.match(/href="([^"]+)"/)[1],'https://agregatka77.ru/'+file)
   assert.equal(url.pathname+url.hash,i?'/kpp/#catalog':'/dvigateli/#catalog',file)
   assert.equal(attrs.includes('aria-current="true"'),i===active,file)
   assert.match(body,/<svg [^>]*aria-hidden="true"/)
   assert(body.endsWith(i?'КПП':'ДВС'),file)
  }
 }
 const css=read('assets/css/site.min.css')
 assert(css.includes('.review-heading')&&css.includes('.compact-contact')&&css.includes('overflow-wrap:anywhere'))
 assert.equal((home.match(/aria-label="5 из 5"/g)||[]).length,3)
 const facts=home.match(/<dl class="hero-facts">([\s\S]*?)<\/dl>/)?.[1]||''
 const pairs=[...facts.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>(.*?)<\/dd>/g)].map(([,label,value])=>[label,value].map(s=>s.replace(/<[^>]*>/g,'').trim()))
 const count=[...window.dvsProducts,...window.kppProducts].filter(p=>p.status==='В наличии').length
 assert(facts.includes('href="#warranty"')&&home.includes('id="warranty"'))
 assert.deepEqual(pairs,[
  ['В наличии',count.toLocaleString('ru-RU')+' ДВС и КПП'],
  ['Гарантия','до 180 дней']
 ])
 assert.equal((facts.match(/<div\b/g)||[]).length,2,'Only stock and warranty in the hero')
 assert(!home.includes('3827485'))
 const {htmlBytes,limits,pages,checkSizes,median,checkLoad}=require('./performance-budget.cjs')
 assert.deepEqual(pages.map(p=>p.url),['/','/dvigateli/'])
 for(const page of pages){
  const {file,budget}=page
  const sizes=htmlBytes(fs.readFileSync(file))
  console.log(file,'HTML bytes',sizes)
  checkSizes(sizes,page)
  // Accept the exact limit and reject even a one-byte overrun in any format.
  checkSizes(budget,page)
  for(const [format,max] of Object.entries(budget)){
   assert.throws(()=>checkSizes({...budget,[format]:max+1},page),e=>e.message.startsWith(file+' '+format+':'))
   assert.throws(()=>checkSizes({...budget,[format]:undefined},page))
  }
 }
 assert.equal(median([1000,9000,1250]),1250)
 assert.doesNotThrow(()=>checkLoad(limits.lcp))
 for(const bad of [0,null,NaN,Infinity,limits.lcp+1])assert.throws(()=>checkLoad(bad))
 assert(Buffer.byteLength(read('dvigateli/marka-isuzu.html'))<135000,'Over template budget dvigateli/marka-isuzu.html')
 assert(require('node:zlib').gzipSync(read('assets/js/dvs-data.js')).length<125000,'Over search index budget')
 assert(Buffer.byteLength(read('index.html'))<130000,'Over compact home HTML budget')
 assert(require('node:zlib').gzipSync(read('assets/js/home-card-data.js')).length<10000,'Over home card data budget')
 for(const r of engines.flatMap(p=>p.fitments))assert(r.source||(r.sourceScope==='review'&&r.referenceOnly),r.model)
 for(const p of base.products)assert(p.description?.trim(),p.id)
 const redirects=new Map()
 for(const line of read('_redirects').trim().split('\n')){
  const [from,to,status]=line.split(/\s+/)
  if(!from.startsWith('/dvigateli/')||from.endsWith('/index.html'))continue
  assert(!redirects.has(from)&&status==='301',from)
  redirects.set(from,to)
 }
 const map=read('sitemap.xml')
 for(const [from,to] of redirects){
  assert(!redirects.has(to)&&map.includes('agregatka77.ru'+to+'</loc>'),from)
  const stub=read(from.slice(1)),target=to.split('/').pop()
  const head=stub.match(/<head>([\s\S]*?)<\/head>/)?.[1]
  const refresh='<meta http-equiv="refresh" content="0;url='+target+'">'
  const replace='<script>location.replace('+JSON.stringify(target)+'+location.search+location.hash)</script>'
  assert(head&&!head.includes('<noscript'),from)
  assert.deepEqual(head.match(/<meta http-equiv="refresh"[^>]*>/g),[refresh],from)
  assert(head.includes(replace)&&head.indexOf(replace)<head.indexOf(refresh),from)
  assert(stub.includes('<a href="'+target+'">'),from)
 }
 for(const key of ['min=1','max=2','size=12','sort=cheap']){
  const report=require('./measurements.cjs')({pages:[{url:'https://agregatka77.ru/dvigateli/?'+key,system:'google'}]})
  assert.equal(report.canonical['google/filtered/unreported'],1,key)
 }
 console.log('Audit checks:',paths,'queries,',redirects.size,'single-hop redirects')
}

// Resolve the vehicle from the destination product, never from untrusted URL text.
{
 const data=read('dvigateli/ford-aoda.html').match(/data-options="([^"]+)"/)[1].replaceAll('&quot;','"').replaceAll('&amp;','&')
 const location=new URL('https://example.org/dvigateli/ford-aoda.html')
 const window={addEventListener(){}}
 const document={getElementById(){},addEventListener(){},querySelector(){return {dataset:{options:data}}}}
 vm.runInNewContext(read('assets/js/requests.js'),{window,document,URLSearchParams,location})
 assert.equal(window.productSelection(),undefined)
 location.search='?fit=Ford+Focus+CC&version=other'
 const {selection,generation,variant}=window.productSelection()
 assert.deepEqual([selection,generation,variant],['Ford Focus CC','Focus CC','AODA'])
 location.search='?fit=bad'
 assert.equal(window.productSelection(),undefined)
}
{
 const expected=require('./lead-contract.json')
 const reply={schema:expected.schema,consent:expected.consent,handler:expected.files['index.js']}
 const {verify}=require('./lead-contract.cjs')
 verify(reply)
 for(const key of Object.keys(reply))assert.throws(()=>verify({...reply,[key]:'outdated'}))
}
