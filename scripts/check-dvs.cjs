const fs=require('fs'),assert=require('assert'),vm=require('vm')
process.chdir(__dirname+'/..')
const read=p=>fs.readFileSync(p,'utf8')
const engines=require('./catalog.json').products.filter(p=>p.type==='engine')
const consolidate=require('./consolidate.cjs')
const catalog=consolidate(engines).products
const byId=new Map(catalog.map(p=>[p.id,p]))
const priced=catalog.filter(p=>p.price>0)
const previewFor=code=>engines.find(p=>p.code===code&&p.thumbnail).thumbnail
// A merged listing keeps its public links when switching to a quoted price.
const cfna=engines.filter(p=>p.code==='CFNA')
for(const price of [null,84000]){
 const {products,redirects}=consolidate(cfna.map(p=>p.thumbnail?{...p,price}:p))
 assert.equal(products.length,1)
 assert.equal(products[0].id,'DVS-CFNA')
 assert.equal(products[0].url,'dvs-cfna.html')
 assert.equal(products[0].price,price)
 for(const p of cfna)assert.equal(redirects.get(p.url),'dvs-cfna.html')
}
global.window={}
require('../assets/js/dvs-data.js')
const rows=window.dvsRows.map(r=>[...r.slice(0,4),r[4].split('#')[0]]),cat=read('dvigateli/index.html'),map=read('sitemap.xml'),titles=new Set()
const groups=Object.groupBy(rows,r=>r[4])
const escaped=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
// Compare the values independently of decimal punctuation and non-breaking spaces.
const normalized=s=>s.replace(/(\d)[.,](\d+)\s*(L\b|л(?![а-я.]))/gi,'$1,$2л').replace(/\s/g,'')
for(const [file,g] of Object.entries(groups)){
 const html=read('dvigateli/'+file),url='https://agregatka77.ru/dvigateli/'+file
 assert(cat.includes('href="'+file+'"')&&map.includes('<loc>'+url+'</loc>')&&html.includes('rel="canonical" href="'+url+'"'),file)
 assert.equal(html.match(/<h1\b/g).length,1)
 assert.equal(html.match(/<tr\b/g).length,g.length+1,file)
 const rendered=[...html.matchAll(/<tr><th scope="row">([^<]+)<\/th><td>([^<]+)<\/td><\/tr>/g)]
 assert.equal(rendered.length,g.length,file)
 for(const [brand,model,code,spec] of g){
  assert(html.includes(escaped(code)),file)
  const label=escaped(brand+' '+model.replace(/ ---$/,''))
  assert(rendered.some(([,name,v])=>name===label&&(!spec||normalized(v)===normalized(escaped(spec)))),file+' '+label+' '+spec)
 }
 titles.add(html.match(/<title>(.*?)<\/title>/)[1])
}
assert.equal(titles.size,Object.keys(groups).length)
for(const html of [cat,read('index.html')]){
 const els={}
 for(const [,id] of html.matchAll(/\bid="([^"]+)"/g))els[id]={value:'',dataset:{prefix:html===cat?'':'dvigateli/'},replaceChildren(){this.value='';this.cards=[]},add(){},append(c){this.cards.push(c)},scrollIntoView(){}}
 for(const el of Object.values(els))el.content={cloneNode(){return {querySelector(k){return this[k]??={dataset:{},classList:{add(){}},previousElementSibling:{},parentElement:{remove(){}},replaceChildren(src){this.src=src}}}}}}
 for(const e of window.dvsStock.filter(e=>!e.tile)){assert(html.includes('id="item-'+e.id+'"'));assert(html.includes('href="'+els.dvsGrid.dataset.prefix+e.url+'"'));for(const f of e.files)assert.equal(f,e.url)}
 for(const e of window.dvsStock){
  if(e.tile){
   const p=byId.get(e.id)
   assert(!html.includes('id="item-'+e.id+'"'))
   assert.deepEqual(e.tile,[p.brand,p.models,p.volume,p.origin,p.compression?.length?p.compression.join(' / ')+' бар':'',p.warehouse])
   for(const k of ['price','mileage','status','url','code'])assert.equal(e[k],p[k],e.id+' '+k)
   continue
  }
  const block=html.split('id="item-'+e.id+'"')[1].split('</template>')[0]
  const item=byId.get(e.id)
  assert(block.includes('class="motor-location">'+escaped(item.warehouse||'Склад уточняется')+'</div>'),e.id)
  assert(block.includes('<strong>'+(item.price>0?item.price.toLocaleString('ru')+' ₽':'Цена по запросу')+'</strong>'),e.id)
  assert(block.includes('class="motor-state '+(item.status==='В наличии'?'ready':'')+'">'+escaped(item.status)+'</span>'),e.id)
  const src=block.match(/<img [^>]*src="([^"]+)"/)?.[1]
  const template=els['item-'+e.id].content,clone=template.cloneNode
  template.cloneNode=()=>Object.assign(clone(),{templateHref:block.match(/<h3><a href="([^"]+)"/)?.[1],preview:src})
  els['item-'+e.id].content.querySelector=k=>k==='.motor-location'?{textContent:block.match(/class="motor-location">([^<]+)/)?.[1]}:src?{cloneNode:()=>src}:null
 }
 const handlers={}
 Object.assign(els.dvsGrid,{clientWidth:340,style:{},classList:{add(){},remove(){}},addEventListener(k,f){handlers[k]=f},setPointerCapture(){}})
 const ctx=require('./catalog-dom.cjs')(els,window)
 let lead
 ctx.openCallbackModal=(subject,details,source)=>{lead={subject,details,source}}
 const listeners={}
 window.addEventListener=(type,fn)=>{listeners[type]=fn}
 const link='https://example.org/'+(html===cat?'dvigateli/':'')+'?utm_source=demo&make=Toyota&q=2zr&page=2&size=1#catalog'
 ctx.location=new URL(link)
 ctx.history.replaceState=ctx.history.pushState=(_state,_title,url)=>{ctx.location.href=url}
 const loadSearch=type=>{
  window.performance={getEntriesByType:()=>[{type}]}
  vm.runInNewContext(read('assets/js/dvs-search.js'),{...ctx})
 }
 let homeLink
 els.catalogTrail.append=first=>{if(first.textContent==='Главная')homeLink=first.href}
 const count=n=>assert.equal(els.catalogCount.textContent,n.toLocaleString('ru'))
 const allCount=titles.size+window.dvsStock.filter(e=>!e.files.length).length-window.dvsStock.reduce((n,e)=>n+Math.max(0,e.files.length-1),0)
 for(const filters of ['make=Nissan&model=Frontier','make=Nissan&model=Frontier&gen=Frontier+D40&q=qr&code=QR25DE&min=1&max=90000&scope=stock&sort=cheap&page=2&size=1','page=3&size=12']){
  ctx.location.search='?utm_source=demo&'+filters+'&yclid=42'
  loadSearch('reload')
  assert.equal(ctx.location.search,'?utm_source=demo&'+filters+'&yclid=42')
  assert.equal(ctx.location.hash,'#catalog')
  for(const [field,k] of Object.entries({filterBrand:'make',filterModel:'model',generation:'gen',filterSearch:'q',filterCode:'code',priceMin:'min',priceMax:'max',scope:'scope',sortDvs:'sort'}))
   assert.equal(els[field].value,ctx.location.searchParams.get(k)||'',field)
 }
 ctx.location.href=link
 loadSearch('navigate')
 assert.equal(ctx.location.href,link)
 assert.equal(els.filterBrand.value,'Toyota')
 assert.equal(els.filterSearch.value,'2zr')
 const logo=html.match(/<header\b[^>]*>[\s\S]*?<a href="([^"]+)"/)[1]
 for(const href of [logo,homeLink]){
  const url=new URL(href,link)
  assert.equal(url.pathname,'/')
  assert.equal(url.search,'')
 }
 els.resetDvs.onclick()
 ctx.location.href=link
 listeners.popstate()
 assert.equal(els.filterBrand.value,'Toyota')
 assert.notEqual(els.catalogCount.textContent,allCount.toLocaleString('ru'))
 assert.equal(els.heroSearchInput.value,'2zr')
 assert.equal(els.filterSearch.value,'2zr')
 els.resetDvs.onclick()
 count(allCount);els.nextDvs.onclick();assert(els.dvsPage.textContent.startsWith('2 /'));els.prevDvs.onclick()
 const drag=(x,y)=>{
 const e={button:0,isPrimary:true,pointerId:1,clientX:150,clientY:100}
 handlers.pointerdown(e)
 e.clientX+=x;e.clientY+=y
 handlers.pointermove(e);handlers.pointerup(e)
 }
 drag(95,0);drag(-25,0);drag(-65,150)
 assert(els.dvsPage.textContent.startsWith('1 /'))
 drag(-95,4);assert(els.dvsPage.textContent.startsWith('2 /'))
 let blocked=false
 handlers.click({detail:1,preventDefault(){blocked=true},stopImmediatePropagation(){}})
 assert(blocked)
 drag(95,3);assert(els.dvsPage.textContent.startsWith('1 /'))
 els.resetDvs.onclick()
 for(const [query,id,selected] of [
   ['Ford Focus CC AODA','MP-1140','Ford Focus CC'],
   ['Ford Focus II седан QQDB','MP-1104','седан'],
   ['VW Tiguan III DXNB','DVS-VW-DXNB','Tiguan III'],
   ['Citroen C1 1KR-FE','DVS-1KR-FE','C1 II']
 ]){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(1)
  const card=els.dvsGrid.cards[0]
  card.button.onclick()
  assert.equal(lead.source,'catalog')
  assert.equal(lead.details.sku,byId.get(id).sku)
  assert(lead.details.selection.includes(selected),query)
  if(id==='MP-1140'){
   assert.equal(lead.details.generation,'Focus CC')
   assert.equal(lead.details.variant,'AODA')
   assert(card.templateHref.endsWith('mp-1140.html'))
   els.scope.value='stock';els.scope.onchange();count(1)
  }else if(id==='DVS-1KR-FE')assert(!lead.details.generation)
 }
 els.resetDvs.onclick()
 els.filterSearch.value='QQDB';els.filterSearch.oninput()
 els.dvsGrid.cards[0].button.onclick()
 assert(!lead.details.selection&&!lead.details.generation)
 // Similar JLR markings must keep separate offers on the home and catalog pages.
 for(const query of ['204PT','Freelander L359 GTDi','Evoque 204PT','EcoBoost 1999']){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(1)
  assert.equal((els.dvsGrid.cards[0].templateHref||els.dvsGrid.cards[0]['h3 a']?.href),els.dvsGrid.dataset.prefix+'dv-204pt.html',query)
  assert(els.dvsGrid.cards[0].preview.endsWith(previewFor('204PT')))
 }
 for(const [query,target] of [
  ['PT204','land-rover-pt204.html'],['Evoque L551 AJ200P','land-rover-pt204.html'],
  ['Jaguar XF Sportbrake AJ20P4','land-rover-pt204.html'],['Defender Ingenium 1997','land-rover-pt204.html'],
  ['Jaguar XE 204PT','dv-204pt.html#fit-title'],['Discovery Sport GTDi','dv-204pt.html#fit-title']
 ]){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(1)
  assert.equal(els.dvsGrid.cards[0]['h3 a'].href,els.dvsGrid.dataset.prefix+target,query)
  els.scope.value='stock';els.scope.onchange();count(0)
 }
 for(const query of ['204PT Ingenium','PT204 GTDi','L551 204PT','Velar 204PT','XJ PT204','Freelander PT204']){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(0)
 }
 for(const [id,target] of [['DV-204PT','DVS-LAND-ROVER-PT204'],['DVS-LAND-ROVER-PT204','DV-204PT']]){
  const item=byId.get(id),other=byId.get(target)
  const detail=read('dvigateli/'+item.url)
  assert(detail.split('class="product-spec product-description"')[1].split('</section>')[0].includes('href="'+other.url+'"'))
  assert(!detail.includes('data-item="'+other.code+' ('+target+')"'))
 }
 for(const query of ['YD22DDTi 136','X-Trail 136 Common Rail','Ниссан Альмера Тино YD22DDTi','Nissan X-Trail T30-FL YD22DDTi','Almera N16 YD22DDTi']){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(1)
  assert.equal((els.dvsGrid.cards[0].templateHref||els.dvsGrid.cards[0]['h3 a']?.href),els.dvsGrid.dataset.prefix+'nissan-yd22ddti.html')
  assert(els.dvsGrid.cards[0].preview.endsWith(previewFor('YD22DDTi')))
 }
 for(const query of ['YD22ETi','DVS-NISSAN-YD22ETI','Икс-Трейл 114 YD22ETi','X-Trail T30 114']){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(1)
  assert.equal((els.dvsGrid.cards[0].templateHref||els.dvsGrid.cards[0]['h3 a']?.href),els.dvsGrid.dataset.prefix+'nissan-yd22eti.html')
  assert(!els.dvsGrid.cards[0].preview?.includes('yd22ddti'))
 }
 for(const query of ['X-Trail YD22ETi 136','X-Trail YD22DDTi 114','Almera YD22ETi']){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(0)
 }
 for(const query of ['Примера P12 YD22DDTi','Nissan Primera YD22DDTi']){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(1)
  assert(els.dvsGrid.cards[0]['h3 a'].href.endsWith('nissan-yd22ddti.html#fit-title'))
  assert.equal(els.dvsGrid.cards[0]['.motor-location'].textContent,'Предложение DVS-NISSAN-YD22DDTI · '+byId.get('DVS-NISSAN-YD22DDTI').displayName+' · В наличии · '+byId.get('DVS-NISSAN-YD22DDTI').warehouse)
  els.scope.value='stock';els.scope.onchange();count(0)
 }
 for(const query of ['Nissan Qashqai J11 MR20DE','Serena C26 MR20DE','Bluebird U14 MR20DE','Bluebird Sylphy G10 MR20DE','X-Trail T32 MR20DE','Suzuki Landy C26 MR20DE']){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(0)
 }
 for(const query of ['Nissan Qashqai J11','Ниссан Кашкай J11-FL','Qashqai J11-FL2','Икс-Трейл HNT32','Ниссан Серена FC26','Serena HFC26','Serena GFNC27','Serena FNC28','Сузуки Лэнди SNC26','Landy SHC26','Suzuki Landy SGNC27','Роуг Спорт J11','Rogue Hybrid T32H','Сентра B18','Sentra B19','Кикс P16','Альтима L34','Теана L33-FL','Teana L34']){
  els.resetDvs.onclick()
  els.filterSearch.value=query+' MR20DD';els.filterSearch.oninput();count(1)
  assert.equal((els.dvsGrid.cards[0].templateHref||els.dvsGrid.cards[0]['h3 a']?.href),els.dvsGrid.dataset.prefix+'nissan-mr20dd.html',query)
  assert(els.dvsGrid.cards[0].preview.endsWith(previewFor('MR20DD')),query)
 }
 for(const query of ['Serena C25','Serena e-POWER','Suzuki Landy C25','Nissan Landy','Suzuki Serena','X-Trail T31','Qashqai J10','Sentra B17','Rogue Sport T32','Teana L33T']){
  els.resetDvs.onclick()
  els.filterSearch.value=query+' MR20DD';els.filterSearch.oninput();count(0)
 }
 for(const query of ['Ниссан Серена CNC25','Дуалис KNJ10','Блюберд Силфи KG11','Лафеста NB30','Сузуки Лэнди SNC25','Кашкай+2 JJ10','Сентра B17','Теана L33T','NV200 M20X']){
  els.resetDvs.onclick()
  els.filterSearch.value=query+' MR20DE';els.filterSearch.oninput();count(1)
  assert(els.dvsGrid.cards[0]['h3 a'].href.endsWith('mp-1152.html#fit-title'),query)
  assert.equal(els.dvsGrid.cards[0]['.motor-id'].textContent,'Арт. DVS-NISSAN-MR20DE')
  assert.equal(els.dvsGrid.cards[0]['.more'].textContent,'Применяемость')
  assert.equal(els.dvsGrid.cards[0].button.textContent,'Проверить')
  els.scope.value='goods';els.scope.onchange();count(0)
  els.scope.value='stock';els.scope.onchange();count(0)
 }
 for(const [make,model,code] of [['Nissan','Serena C25','MR20DE'],['Suzuki','Landy C25','MR20DE'],['Infiniti','ESQ','HR16DE'],['Infiniti','FX35','VQ35DE']]){
  els.resetDvs.onclick()
  els.filterBrand.value=make;els.filterBrand.onchange()
  els.filterSearch.value=model+' '+code;els.filterSearch.oninput();count(1)
  assert(els.dvsGrid.cards[0]['.motor-photo'].src.endsWith(previewFor(code)))
 }
 for(const [query,n] of [['cax',2],['CAXA',1],['DVS-SEAT-CAXA',1],['Audi Toledo CAXA',0],['VW Golf CAXA',1],['Seat Toledo CAXA',1]]){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(n)
  if(n===1){const card=els.dvsGrid.cards[0];assert.equal(card.templateHref,els.dvsGrid.dataset.prefix+'dvs-caxa.html');assert(card.preview.endsWith(previewFor('CAXA')))}
 }
 for(const id of ['DV-4B11','DV-4B12','DV-B4164T']){
 const product=window.dvsStock.find(e=>e.id===id)
 for(const r of rows.filter(r=>product.files.includes(r[4]))){
 els.resetDvs.onclick()
 els.filterBrand.value=r[0];els.filterBrand.onchange()
 els.filterCode.value=r[2];els.filterCode.oninput()
 els.filterSearch.value=r[1];els.filterSearch.oninput()
 count(1)
 // The newly listed PSA 2.0 models share the code, but only Mitsubishi has this offer.
 if(id==='DV-4B11' && ['Peugeot','Citroën'].includes(r[0])){
  assert(els.dvsGrid.cards[0]['h3 a'],'Expected reference hit for '+r.slice(0,3))
  assert(!window.dvsFitments.some(f=>f[0]===r[0] && f[4]===product.url))
 }else assert(!els.dvsGrid.cards[0]['h3 a'],'Expected photographed product for '+r.slice(0,3))
 }
 }
 els.resetDvs.onclick()
 els.priceMin.value='74000';els.priceMin.oninput();count(priced.filter(p=>p.price>=74000).length)
 els.priceMax.value='100000';els.priceMax.oninput();count(priced.filter(p=>p.price>=74000&&p.price<=100000).length)
 els.priceMin.value='101000';els.priceMin.oninput();count(0)
 els.resetDvs.onclick()
 for(const [scope,n] of [['goods',window.dvsStock.length],['request',catalog.length-priced.length],['priced',priced.length],['stock',catalog.filter(e=>e.status==='В наличии').length]]){
 els.scope.value=scope;els.scope.onchange();count(n)
 }
 els.resetDvs.onclick()
 for(const e of window.dvsStock){els.heroSearchInput.value=e.id;window.jumpToCatalogSearch();count(1)}
 els.heroSearchInput.value='DVS-NISSAN-MR20DD';window.jumpToCatalogSearch();count(1)
 els.scope.value='goods';els.scope.onchange();count(1)
 const mr20dd=byId.get('DVS-NISSAN-MR20DD')
 els.scope.value='stock';els.scope.onchange();count(Number(mr20dd.status==='В наличии'))
 els.scope.value='request';els.scope.onchange();count(Number(!mr20dd.price))
 els.scope.value='priced';els.scope.onchange();count(Number(mr20dd.price>0))
 els.resetDvs.onclick()
 els.heroSearchInput.value='Chevrolet Astra';window.jumpToCatalogSearch();count(0)
 els.heroSearchInput.value='nissan xtrail mr-20dd';window.jumpToCatalogSearch();count(1)
 assert.equal((els.dvsGrid.cards[0].templateHref||els.dvsGrid.cards[0]['h3 a']?.href),els.dvsGrid.dataset.prefix+'nissan-mr20dd.html')
 els.resetDvs.onclick();els.filterBrand.value='Nissan';els.filterBrand.onchange();els.filterCode.value='mr20de';els.filterCode.oninput();count(1);assert(!els.dvsGrid.cards[0]['h3 a'])
 els.filterModel.value='X-Trail';els.filterModel.onchange();count(1)
 assert(els.generation.options.some(o=>o.value==='X-Trail T31'))
 els.generation.value='X-Trail T31';els.generation.onchange();count(1)
 els.filterSearch.value='zzzz9999';els.filterSearch.oninput();count(0);els.resetDvs.onclick();count(allCount)
}
console.log('OK',rows.length,titles.size,'home + catalog')
