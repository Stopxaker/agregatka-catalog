const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
process.chdir(__dirname+'/..')
const read = p => fs.readFileSync(p,'utf8')
const data = {}
for (const name of ['kpp','dvs']) vm.runInNewContext(read('assets/js/'+name+'-data.js'),{window:data})
vm.runInNewContext(read('assets/js/home-card-data.js'),{window:data})
const homeCardData=data.homeCardData
delete data.homeCardData
const {hasOffer}=require('./consolidate.cjs')
const items = require('./catalog.json').products.filter(p=>p.type==='transmission')
const rows = data.kppRows
const search = require('../assets/js/dvs-search.js')(rows,data)
// Check every public gearbox marking and fitment-specific number. Different
// offers can share a code, and punctuation is optional in the search field.
const {key}=require('../assets/js/dvs-search.js')
const fragments=new Map()
for(const p of data.kppProducts){
 const names=new Set([p.code,...p.aliases||[]])
 for(const row of rows)if(row[4]===p.url)for(const number of row[3].split(' '))if(number)names.add(number)
 for(const name of names){
  const k=key(name)
  for(let i=0;i<k.length;i++)for(let end=i+2;end<=k.length;end++){
   const fragment=k.slice(i,end)
   if(!fragments.has(fragment))fragments.set(fragment,new Set())
   fragments.get(fragment).add(p.url)
  }
 }
}
for(const [part,files] of [...fragments].sort()){
 const hits=new Set(search(part).map(r=>r[4]))
 for(const url of files)assert(hits.has(url),part+' '+url)
}
const home = read('index.html'), catalog = read('kpp/index.html')
assert(home.includes('href="kpp/#catalog"'))
assert(!catalog.includes('/dvs-data.js'))
assert.equal(items.length,data.kppProducts.length)
assert.equal(rows.length,items.flatMap(p=>p.fitments).length)
assert.equal(new Set(items.map(p=>p.description)).size,items.length)
const engines = data.dvsRows.concat(data.dvsFitments)
const brands = new Set(rows.map(r=>r[0]))
const pictured = new Set(items.filter(p=>p.thumbnail).map(p=>'item-'+p.id))
const originOf = item => item?.origin || 'По запросу'
const priceNotes = new Set()
for(const item of items){
 const html = read('kpp/'+item.url)
 const notes = [...html.matchAll(/<p [^>]*data-price-note>(.*?)<\/p>/g)]
 assert.equal(notes.length, item.price > 0 && hasOffer(item) ? 1 : 0, item.id)
 if(notes.length){
  const note = notes[0][1].replaceAll('&nbsp;', ' ')
  assert(/class="product-sku">[^<]+<\/span>\s*<\/div>\s*$/.test(html.slice(0,notes[0].index)),item.id)
  for(const value of [item.offerDrive,...[].concat(item.offerEngine)]) assert(note.includes(value),item.id+' '+value)
  if(item.sku && item.sku!==item.code) assert(note.includes(item.mileage),item.id)
  assert(!priceNotes.has(note),'Duplicate price note for '+item.id)
  priceNotes.add(note)
 }
 assert(catalog.includes('href="'+item.url+'"'),item.id)
 assert(html.includes('Описание КПП') && html.includes('Применяемость КПП '+item.code), item.id)
 assert(!html.includes('>Рассчитать доставку</a>'),item.id)
 assert(!/<dt>Документы/i.test(html),item.id)
 assert(!html.includes('<dt>Двигатель</dt>'),item.id)
 assert.deepEqual([...html.matchAll(/<dt>Страна вывоза<\/dt><dd>([^<]*)<\/dd>/g)].map(m=>m[1]),
  html.includes('class="lb-item"')?[originOf(item),originOf(item)]:[originOf(item)],item.id)
 assert.equal(data.kppProducts.find(p=>p.id===item.id).origin||'',item.origin||'',item.id)
 assert(html.includes('<th scope="col">Двигатель и привод</th>'),item.id)
 assert.deepEqual([...html.matchAll(/<dt>Гарантия<\/dt><dd>([^<]*)<\/dd>/g)].map(m=>m[1]),['30 дней'],item.id)
 assert(!/Компрессия|Эндоскопия|Запрос ДВС|Описание двигателя/.test(html), item.id)
 assert.equal(html.split('<th scope="row">').length-1,item.fitments.length)
 for(const name of [item.code,item.id,...item.aliases]){
  assert(search(name).some(r=>r[4]===item.url),name)
 }
 for(const r of item.fitments){
  const {brand,model,engine,drive}=r
  const targets=engines.filter(x=>x[0]===brand&&x[1]===model&&x[2].toUpperCase()===engine.toUpperCase()).map(x=>x[4])
  const files = new Set(targets.map(url=>url.split('#')[0]))
  assert(files.size>0,JSON.stringify(r))
  for(const file of files){
   const target=targets.includes(file)?file:file+'#fit-title'
   const reference=item.stockItem&&!item.fitments.some(row=>row.engine===engine&&row.offer)
   const motor=data.dvsProducts.find(p=>p.url===file)
   const label=files.size===1?engine:engine+' · '+(motor.mileage||motor.sku)
   assert(html.includes('href="../dvigateli/'+target+'">'+label+'</a>'),item.id+' '+engine)
   assert(read('dvigateli/'+file).includes('href="../kpp/'+item.url+(reference?'#fit-title':'')+'"'),file+' '+item.id)
  }
  assert(search(engine+' '+drive,brand,model,item.code).some(x=>x[4]===item.url&&x[8]===!!r.offer),JSON.stringify(r))
 }
}
// Match the family across engines without offering a 2WD Cruze unit for a 4WD Mokka.
const gmRows=q=>search(q).filter(r=>r[4]==='6t40.html')
const gmModels='Chevrolet Cruze (2WD), Orlando (2WD) · Opel Mokka (4WD)'
assert.equal(require('../assets/js/dvs-search.js').indexModels(rows).get('6t40.html'),gmModels)
assert(read('kpp/6t40.html').includes(gmModels))
assert.equal(homeCardData[data.kppProducts.find(p=>p.code==='6T40').id].models,gmModels)
for(const engine of ['Z18XER','F18D4']){
 const cruze=gmRows('6T40 '+engine).filter(r=>r[0]==='Chevrolet'&&r[1].startsWith('Cruze '))
 assert.deepEqual(cruze.map(r=>r[1]).sort(),['Cruze J300','Cruze J305','Cruze J308'])
 assert(cruze.every(r=>r[5]===engine&&r[6]==='2WD'))
}
for(const q of ['6T40 A18XER','MHB','MNK']){
 const matches=gmRows(q)
 assert.equal(matches.length,1,q)
 const [make,model,,,,engine,drive,,offer]=matches[0]
 assert.deepEqual([make,model,engine,drive,offer],['Opel','Mokka A','A18XER','4WD',false])
}
assert(gmRows('1CHW').some(r=>r[5]==='F18D4'&&r[6]==='2WD'&&r[8]))
for(const q of ['1CHW 4WD','Mokka 1CHW','MH8 A18XER','6T40 A18XER 2WD'])assert.equal(gmRows(q).length,0,q)
for(const make of brands){
 const file='marka-'+make.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.html'
 const html=read('kpp/'+file)
 assert(catalog.includes('href="'+file+'"'))
 const links=html.split('<div class="brand-cards">')[1].split('</div>')[0]
 for(const p of items){
  const reference=p.stockItem&&!p.fitments.some(r=>r.brand===make&&r.offer)
  assert.equal(links.includes('href="'+p.url+(reference?'#fit-title':'')+'"'),p.fitments.some(r=>r.brand===make),make+' '+p.code)
 }
}
function visit(path, query='', navigation='navigate',products=data.kppProducts){
 const html=read(path),els={}
 assert(!/\bid="(?:filterCode|scope)"/.test(html),path)
 for(const [,id] of html.matchAll(/\bid="([^"]+)"/g)){
  els[id]={value:'',dataset:{},replaceChildren(){this.cards=[]},add(){},append(node){this.cards.push(node)},scrollIntoView(){},
   content:{querySelector(selector){return selector==='.motor-photo img' && pictured.has(id) ? {} : null},cloneNode(){return {id,querySelector(selector){return this[selector]??={dataset:{},style:{},classList:{add(){}},previousElementSibling:{},parentElement:{remove(){}},replaceChildren(...nodes){this.children=nodes}}}}}}}
 }
 els.dvsGrid.dataset={prefix:path==='index.html'?'dvigateli/':'',kppPrefix:html.match(/data-kpp-prefix="([^"]*)"/)[1],make:html.match(/data-make="([^"]*)"/)[1]}
 els.filterBrand.closest=()=>({})
 const window={kppRows:rows,kppProducts:data.kppProducts,innerWidth:1350,performance:{getEntriesByType:()=>[{type:navigation}]}}
 if(!els.gearType)Object.assign(window,data)
 window.kppProducts=products
 if(path==='index.html')window.homeCardData=homeCardData
 if(path==='index.html')els.dvsGrid.append=function(card){
  const href=card['.more']?.href
  const p=products.find(p=>href===this.dataset.kppPrefix+p.url)
  if(p&&homeCardData[p.id])card.id='item-'+p.id
  this.cards.push(card)
 }
 const ctx=require('./catalog-dom.cjs')(els,window)
 ctx.location=new URL('https://example.org/'+path+query)
 ctx.history.replaceState=ctx.history.pushState=(_state,_title,url)=>{ctx.location.href=url}
 vm.runInNewContext(read('assets/js/dvs-search.js'),ctx)
 return {els,window,ctx}
}
// Photo-only listings retain the origin and drive without becoming stock offers.
for(const p of items.filter(p=>p.thumbnail&&!hasOffer(p))){
 for(const path of ['index.html','dvigateli/index.html','kpp/index.html']){
  const {els,window}=visit(path)
  els.heroSearchInput.value=p.code
  window.jumpToCatalogSearch()
  const card=els.dvsGrid.cards.find(c=>c.id==='item-'+p.id)
  assert(card,path+' '+p.code)
  assert.equal(card['.gear-origin'].textContent,originOf(p))
  assert.equal(card['.gear-drive'].textContent,[...new Set(p.fitments.map(r=>r.drive))].join(', '))
  assert(window.lookupDvs(p.code).some(r=>r[4]===p.url))
 }
}
// Stock and reference cards share one set of fields and actions on every catalog surface.
const offerItems=items.filter(hasOffer)
assert(!home.includes('<template id="item-'))
for(const p of offerItems){
 const e=data.kppProducts.find(e=>e.id===p.id)
 assert.equal(homeCardData[e.id].make,p.brand)
 assert.equal(homeCardData[e.id].warehouse,p.warehouse)
 assert.equal(homeCardData[e.id].drive,p.offerDrive||p.drives)
 for(const k of ['price','status','mileage','origin','url'])assert.equal(e[k]??'',p[k]??'',p.id+' '+k)
}
for(const page of [catalog,read('dvigateli/index.html')]){
 for(const id of ['kppCard',...offerItems.map(p=>'item-'+p.id)]){
  const tile=page.split('<template id="'+id+'">')[1].split('</template>')[0]
  assert.deepEqual([...tile.matchAll(/<dt>([^<]+)<\/dt>/g)].map(m=>m[1]),['Тип КПП','Привод','Страна вывоза','Пробег'],id)
  const p=offerItems.find(p=>'item-'+p.id===id)
  assert(tile.includes('<dd class="gear-origin">'+originOf(p)+'</dd>'),id)
  assert(tile.includes('>Подробнее</a>') && tile.includes('>Запросить КПП</button>'),id)
  if(id==='kppCard'){
   assert(tile.includes('>По запросу</dd>')&&tile.includes('>Цена по запросу</strong>'))
   continue
  }
  for(const label of [p.status,p.warehouse,p.mileage,p.price>0?p.price.toLocaleString('ru')+' ₽':'Цена по запросу',
      'Арт. '+(p.sku||p.code),p.displayName||[p.kind,p.brand,p.code,p.offerDrive].join(' ')].filter(Boolean)){
   assert(tile.includes('>'+label+'<'),id+' '+label)
  }
 }
}
for(const engine of ['HWDA','AODA']){
 const path='?code=4F27E&make=Ford&model=Focus&drive=2WD&engine='+engine+'&scope=request'
 for(const file of ['kpp/index.html','kpp/marka-ford.html']){
  const {els,ctx}=visit(file,path)
  assert.equal(els.filterSearch.value,'4F27E')
  assert.equal(ctx.location.searchParams.get('q'),'4F27E')
  assert(!ctx.location.searchParams.has('scope')&&!ctx.location.searchParams.has('code'))
  const [tile]=els.dvsGrid.cards
  assert.equal(els.dvsGrid.cards.length,1)
  assert.equal(tile.id,'item-KPP-4F27E')
  assert.equal(tile['.motor-models'].textContent,'Ford Focus')
  let selected
  ctx.openCallbackModal=(_subject,context)=>{selected=context}
  tile.button.onclick()
  assert.equal(selected.sku,'4F27E')
  assert.equal(selected.variant,'4F27E · '+engine+' · 2WD')
  els.gearDrive.value='4WD'
  els.gearDrive.onchange()
  assert.equal(els.catalogCount.textContent,'0')
 }
}
const jfModels='Nissan Qashqai, X-Trail, Serena, Juke · Renault Samsung QM5'
for(const path of ['index.html','dvigateli/index.html','spravochnik/index.html']){
 const legacy=visit(path,'?code=JF011E&scope=request&min=99999999&max=1&priced=1&ready=1&utm_source=qa')
 assert.equal(legacy.els.productGear.checked,true,path)
 assert.equal(legacy.els.dvsGrid.cards[0].id,'item-JF011E',path)
 assert.equal(legacy.ctx.location.searchParams.get('q'),'JF011E')
 assert.equal(legacy.ctx.location.searchParams.get('utm_source'),'qa')
 for(const key of ['scope','code','min','max','ready','priced']){
  assert(!legacy.ctx.location.searchParams.has(key))
  assert(!new URL(legacy.els.openGearCatalog.href,'https://example.org/').searchParams.has(key))
 }
 const {els,window,ctx}=visit(path)
 const check=(gear,count)=>{
  assert.equal(els.productGear.checked,gear)
  assert.equal(els.productEngine.checked,!gear)
  assert.equal(els.catalogCount.textContent,count.toLocaleString('ru'))
  assert(window.lookupDvs().every(row=>!!row[7]===gear))
 }
 check(false,data.dvsProducts.length)
 els.productEngine.checked=false
 els.productGear.checked=true
 els.productGear.onchange()
 check(true,items.length)
 assert.equal(ctx.location.searchParams.get('product'),'gear')
 assert.deepEqual(new Set(els.makeLinks.children.slice(1).map(a=>a.dataset.make)),brands)
 const click=a=>a.onclick({preventDefault(){}})
 click(els.makeLinks.children.find(a=>a.dataset.make==='Nissan'))
 assert.equal(els.filterBrand.value,'Nissan')
 const models=els.makeLinks.children.slice(1).map(a=>a.dataset.model)
 assert(models.includes('Qashqai')&&models.includes('X-Trail'))
 assert(models.every(name=>window.lookupDvs('','Nissan',name).length))
 click(els.makeLinks.children.find(a=>a.dataset.model==='Qashqai'))
 assert.equal(els.filterModel.value,'Qashqai')
 assert.deepEqual(els.makeLinks.children.slice(1).map(a=>a.dataset.model),models)
 click(els.backToMakes)
 check(true,items.length)
 assert.deepEqual(new Set(els.makeLinks.children.slice(1).map(a=>a.dataset.make)),brands)
 els.resetDvs.onclick()
 check(false,data.dvsProducts.length)
 // Type from the engine catalog first. A full query followed by Backspace
 // would leave the gear radio selected and mask a missing partial-code match.
 for(const text of ['a4af','А4АФ','A4-AF','4AF3','Hyundai a4af','купить a4af']){
  els.resetDvs.onclick()
  els.filterSearch.value=text
  els.filterSearch.oninput()
  assert.equal(els.productGear.checked,true,path+' '+text)
  assert.deepEqual(els.dvsGrid.cards.map(c=>c.id),['item-KPP-A4AF3-68760','item-KPP-A4AF3-70060'],text)
 }
 els.resetDvs.onclick()
 for(const [text,gear] of [['Audi A4',false],['Audi RS5',false],['Passat B6',false],['6t4',true],['G4FC',false],['fw6a',true],['MR20DE',false],['JF011E',true],['MR20DE',false]]){
  els.filterSearch.value=text
  els.filterSearch.oninput()
  assert.equal(els.productGear.checked,gear,text)
  assert(els.dvsGrid.cards.length,text)
 }
 // Type and paste unambiguous gearbox fragments after an engine search.
 for(const [text,code] of [['MTX','MTX75'],['МТХ','MTX75'],['dps','DPS6'],['power','DPS6'],
  ['easy','F17-MTA'],['55-51','55-51SN'],['55355','AF17'],['AF17T','AF17'],['af17 tb','AF17'],
  ['31020-1','1XT2D'],['4af','A4AF3'],['a4a','A4AF3'],['RS5F','RS5F92R'],['mhb','6T40']]){
  for(const term of ['G4FC',text]){
   els.filterSearch.value=term
   els.filterSearch.oninput()
   assert.equal(els.productGear.checked,term!=='G4FC',path+' '+term)
  }
  assert(window.lookupDvs(text).some(r=>r[2]===code),path+' '+text)
  assert(els.dvsGrid.cards.length,text)
 }
 for(const [part,code] of [['RS5','RS5F92R'],['U25','U250E']]){
  els.resetDvs.onclick()
  els.filterSearch.value=part
  els.filterSearch.oninput()
  assert(!els.productGear.checked,part)
  const hint='КПП '+code
  assert(window.catalogHints(6).labels.has(hint),part)
  els.filterSearch.value=hint
  els.filterSearch.oninput()
  assert(els.productGear.checked&&window.lookupDvs(hint).some(r=>r[2]===code),hint)
 }
 // Neither a previous gearbox search nor an engine in its fitments may trap
 // an unambiguous partial engine search in the transmission catalog.
 for(const [text,code] of [['MR20','MR20DE'],['G4F','G4FC'],['Н55Б','N55B30A'],
  ['CWV','CWVB'],['276','276DT'],['M274.9','M274.920'],['1KR-F','1KR-FE'],['54B3','M54B30']]){
  for(const term of ['a4af',text]){
   els.filterSearch.value=term
   els.filterSearch.oninput()
   assert.equal(els.productGear.checked,term==='a4af',path+' '+term)
  }
  assert(window.lookupDvs(text).some(r=>r[2]===code),path+' '+text)
  assert(els.dvsGrid.cards.length,text)
 }
 for(const prefix of ['B6','DSG']){
  els.filterSearch.value=prefix
  els.filterSearch.oninput()
  assert(els.productGear.checked)
  const hint=[...window.catalogHints(6).labels].find(t=>t.startsWith('ДВС '+prefix))
  assert(hint,prefix)
  els.filterSearch.value=hint
  els.filterSearch.oninput()
  assert(!els.productGear.checked&&els.dvsGrid.cards.length,hint)
 }
}
for(const path of ['index.html','dvigateli/index.html','kpp/index.html','kpp/marka-nissan.html']){
 const {els,window}=visit(path)
 for(const q of ['jf011e','вариатор JF-011E','купить КПП JF011E','RE0F10A','Ниссан Кашкай J10 JF011E','JF011E MR20DE 4WD']){
  els.heroSearchInput.value=q
  window.jumpToCatalogSearch()
  assert.equal(els.dvsGrid.cards[0].id,'item-JF011E',q+' '+path)
  assert.equal(els.dvsGrid.cards[0]['.motor-models'].textContent,jfModels,q+' '+path)
  if(els.openGearCatalog){
   const url=new URL(els.openGearCatalog.href, 'https://example.org/'+path)
   assert.equal(url.pathname,'/kpp/')
   assert.equal(url.searchParams.get('q'),q)
  }
 }
 els.heroSearchInput.value='Nissan JF011E QR25DE'
 window.jumpToCatalogSearch()
 assert.equal(els.catalogCount.textContent,'2')
 const [offer,reference]=els.dvsGrid.cards
 assert.equal(offer.id,'item-KPP-1XF1C',path)
 assert.equal(reference['.more'].href,els.dvsGrid.dataset.kppPrefix+'jf011e.html#fit-title')
 assert.equal(reference['.gear-origin'].textContent,'По запросу',path)
 assert.equal(reference['.motor-models'].textContent,jfModels,path)
 els.resetDvs.onclick()
 assert.equal(els.heroSearchInput.value,'')
}
for(const path of ['index.html','kpp/index.html']){
 const {els,window,ctx}=visit(path)
 els.heroSearchInput.value='a4af'
 window.jumpToCatalogSearch()
 assert.equal(els.catalogCount.textContent,'2')
 assert.equal(ctx.location.searchParams.get('q'),'a4af')
 const restored=visit(path,'?q=a4af')
 assert.equal(restored.els.catalogCount.textContent,'2')
 els.resetDvs.onclick()
 els.heroSearchInput.value='A4AF3'
 window.jumpToCatalogSearch()
 const ids=['A4AF3-68760','A4AF3-70060']
 assert.deepEqual(els.dvsGrid.cards.map(tile=>tile.id),ids.map(sku=>'item-KPP-'+sku))
 for(const [i,sku] of ids.entries()){
  let selected
  ctx.openCallbackModal=(_subject,context)=>{selected=context.sku}
  els.dvsGrid.cards[i].button.onclick()
  assert.equal(selected,sku)
  assert.deepEqual([...new Set(window.lookupDvs(sku).map(r=>r[4]))],[sku.toLowerCase()+'.html'])
 }
}
for(const [query,file] of [['Koleos 2TR','1xf1c.html'],['Serena NC25','1xt0d.html'],['310201XT2D','1xt2d.html']]){
 assert(search(query).some(r=>r[4]===file),query)
}
assert(!search('Nissan 2TR').some(r=>r[4]==='1xf1c.html'))
assert(!search('F4A51').some(r=>r[4]==='f4a42.html'))
const query='?make=Nissan&model=Qashqai&gen=Qashqai+J10&type=Вариатор&engine=MR20DE&drive=4WD'
// Simulate a known origin for the 4WD offer only, and for a non-stock gearbox.
const withOrigin=data.kppProducts.map(p=>p.id==='KPP-JF015E'?{...p,origin:'Япония',price:65000}:
 p.id==='JF011E'?{...p,origin:'Япония'}:p)
const {els}=visit('kpp/index.html',query,'navigate',withOrigin)
assert.equal(els.catalogCount.textContent,'3')
assert.deepEqual(els.dvsGrid.cards.map(c=>c.id),['item-JF011E','item-KPP-1XT2D','kppCard'])
assert(els.dvsGrid.cards[2]['.more'].href.endsWith('1xt0d.html#fit-title'))
els.gearDrive.value='2WD'
els.gearDrive.onchange()
assert.equal(els.dvsGrid.cards[0].id,'kppCard')
assert.equal(els.dvsGrid.cards[0]['.gear-origin'].textContent,'По запросу')
assert.equal(els.dvsGrid.cards[0].strong.textContent,'Цена по запросу')
assert.equal(els.dvsGrid.cards[0]['h3 a'].textContent,'Вариатор Nissan JF011E 2WD')
assert.equal(els.dvsGrid.cards[0]['.motor-id'].textContent,'Арт. JF011E')
els.gearType.value='МКПП'
els.gearType.onchange()
assert.equal(els.dvsGrid.cards[0]['.more'].href,'rs6f94r.html')
els.gearDrive.value='4WD'
els.gearDrive.onchange()
assert.equal(els.dvsGrid.cards[0]['.more'].href,'rs6f52a.html')
els.resetDvs.onclick()
assert.equal(+els.catalogCount.textContent,items.length)
require('./catalog-dom.cjs').checkModelLabels(els,items.length)
const fresh=visit('kpp/index.html',query+'&utm_source=demo','reload')
const known=visit('kpp/index.html','?q=JF015E','navigate',withOrigin)
assert.equal(known.els.dvsGrid.cards[0]['.gear-origin'].textContent,'Япония')
assert.equal(known.els.dvsGrid.cards[0].strong.textContent,(65000).toLocaleString('ru')+' ₽')
assert.equal(fresh.ctx.location.search,new URL('https://example.org/'+query+'&utm_source=demo').search)
assert.equal(fresh.els.gearEngine.value,'MR20DE')
assert.equal(fresh.els.gearDrive.value,'4WD')
assert.equal(fresh.els.generation.value,'Qashqai J10')
console.log('KPP OK',items.length,'products,',brands.size,'brands,',rows.length,'fitments')

// Suggestions and the final result must agree, including reference-only trims.
{
 const {els,window,ctx}=visit('kpp/index.html','?min=100000&max=1&priced=1&ready=1&utm_source=qa')
 assert.equal(ctx.location.search,'?utm_source=qa')
 assert.equal(+els.catalogCount.textContent,items.length)
 const hits=q=>window.lookupDvs(q,'','','').filter(row=>row[2]==='JF011E')
 assert(hits('JF011E полный привод').length)
 assert(hits('JF011E передний привод').length)
 assert(!hits('двигатель').length)
 assert(hits('JF011E 2WD').length)
 assert(hits('JF011E 4WD').length)
 els.gearDrive.value='4WD';els.gearDrive.onchange()
 assert(!hits('JF011E 2WD').length)
 assert(hits('JF011E 4WD').length)
 els.gearDrive.value='2WD';els.gearDrive.onchange()
 assert(hits('JF011E 2WD').length)
 assert(!hits('JF011E 4WD').length)
}
{
 const {window}=visit('dvigateli/index.html')
 assert(window.lookupDvs('дизель','','','').length)
}
