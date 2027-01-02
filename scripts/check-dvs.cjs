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
 assert.equal(products[0].url,'vw-cfna.html')
 assert.equal(products[0].price,price)
 assert.equal(redirects.get('dvs-cfna.html'),'vw-cfna.html')
 for(const p of cfna)assert.equal(redirects.get(p.url)||p.url,'vw-cfna.html')
}
global.window={}
require('../assets/js/dvs-data.js')
require('../assets/js/home-card-data.js')
const homeCardData=window.homeCardData
const rows=window.dvsRows.map(r=>[...r.slice(0,4),r[4].split('#')[0]]),cat=read('dvigateli/index.html'),map=read('sitemap.xml'),titles=new Set()
const groups=Object.groupBy(rows,r=>r[4])
const directFiles=new Set([...window.dvsRows,...window.dvsFitments].map(r=>r[4]))
const escaped=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
// Compare the values independently of decimal punctuation and non-breaking spaces.
const normalized=s=>s.replace(/(\d)[.,](\d+)\s*(L\b|л(?![а-я.]))/gi,'$1,$2л').replace(/\s/g,'')
for(const [file,g] of Object.entries(groups)){
 const html=read('dvigateli/'+file),url='https://agregatka77.ru/dvigateli/'+file
 const href=directFiles.has(file)?file:file+'#fit-title'
 if(href!==file)assert(html.includes('id="fit-title"')&&directFiles.has(href),file+' reference target')
 assert(cat.includes('href="'+href+'"')&&map.includes('<loc>'+url+'</loc>')&&html.includes('rel="canonical" href="'+url+'"'),file)
 assert.equal(html.match(/<h1\b/g).length,1)
 assert.equal(html.match(/<tr\b/g).length,g.length+1,file)
 const table=html.replace(/(<th scope="row">)<a [^>]+>([^<]+)<\/a>(?=<\/th>)/g,'$1$2')
 const rendered=[...table.matchAll(/<tr><th scope="row">([^<]+)<\/th><td>([^<]+)<\/td><\/tr>/g)]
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
 assert(!/\bid="(?:filterCode|scope)"/.test(html))
 const els={}
 const compactHome=html!==cat
 window.homeCardData=compactHome?homeCardData:undefined
 if(compactHome){assert(!html.includes('<template id="item-'));assert.equal((html.match(/<article class="glass-card motor-tile" data-sku=/g)||[]).length,12)}
 for(const [,id] of html.matchAll(/\bid="([^"]+)"/g))els[id]={value:'',dataset:{prefix:html===cat?'':'dvigateli/'},replaceChildren(){this.value='';this.cards=[]},add(){},append(c){this.cards.push(c)},scrollIntoView(){}}
 for(const el of Object.values(els))el.content={cloneNode(){return {querySelector(k){return this[k]??={dataset:{},style:{},classList:{add(){}},previousElementSibling:{},parentElement:{remove(){}},replaceChildren(src){this.src=src}}}}}}
 for(const e of window.dvsStock.filter(e=>!e.tile)){
  if(compactHome)assert(homeCardData[e.id], e.id)
  else {assert(html.includes('id="item-'+e.id+'"'));assert(html.includes('href="'+els.dvsGrid.dataset.prefix+e.url+'"'))}
  for(const f of e.files)assert.equal(f,e.url)
 }
 for(const e of window.dvsStock){
  if(e.tile){
   const p=byId.get(e.id)
   assert(!html.includes('id="item-'+e.id+'"'))
   assert.deepEqual(e.tile,[p.brand,p.volume,p.origin,p.compression?.length?p.compression.join(' / ')+' бар':'',p.warehouse])
   for(const k of ['price','mileage','status','url','code'])assert.equal(e[k],p[k],e.id+' '+k)
   continue
  }
  const item=byId.get(e.id)
  if(compactHome){
   assert.deepEqual(homeCardData[e.id].specs,[item.brand,item.volume,item.origin,item.compression?.length?item.compression.join(' / ')+' бар':'',item.warehouse],e.id)
   for(const k of ['price','mileage','status','url','sku'])assert.equal(e[k],item[k],e.id+' '+k)
   continue
  }
  const block=html.split('id="item-'+e.id+'"')[1].split('</template>')[0]
  assert(block.includes('class="motor-location">'+escaped(item.warehouse||'Склад уточняется')+'</div>'),e.id)
  assert(block.includes('<strong>'+(item.price>0?item.price.toLocaleString('ru')+' ₽':'Цена по запросу')+'</strong>'),e.id)
  assert(block.includes('class="motor-state '+(item.status==='В наличии'?'ready':'')+'">'+escaped(item.status)+'</span>'),e.id)
  const src=block.match(/<img [^>]*src="([^"]+)"/)?.[1]
  const template=els['item-'+e.id].content,clone=template.cloneNode
  const summary=JSON.parse(block.match(/data-summary='([^']+)'/)[1].replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&'))
  assert.deepEqual(summary,[item.brand,item.volume,item.origin,item.compression?.length?item.compression.join(' / ')+' бар':''],e.id)
  assert.equal(e.sku,item.sku)
  assert.equal(e.mileage,item.mileage)
  const templateHref=block.match(/<h3><a href="([^"]+)"/)?.[1]
  template.cloneNode=()=>Object.assign(clone(),{
   templateHref,preview:src,'.motor-models':{textContent:'',style:{}},
   link:{href:templateHref},querySelectorAll(k){return k==='a[href]'?[this.link]:[]}
  })
  els['item-'+e.id].content.querySelector=k=>k==='.motor-location'?{textContent:block.match(/class="motor-location">([^<]+)/)?.[1]}:src?{cloneNode:()=>src}:null
 }
 if(compactHome){
  const clone=els.dvsCard.content.cloneNode
  els.dvsCard.content.cloneNode=()=>Object.assign(clone(),{
   querySelectorAll(k){if(k!=='a[href]')return [];this.link={href:this['h3 a'].href};return [this.link]}
  })
 }
 if(compactHome)els.dvsGrid.append=function(card){
  const photo=card['.motor-photo']?.src?.children?.find(e=>e.src)
  if(photo){card.preview=photo.src;card.templateHref=card['h3 a'].href}
  this.cards.push(card)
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
 const byURL=new Map(catalog.map(p=>[els.dvsGrid.dataset.prefix+p.url,p]))
 const cardPrice=card=>byURL.get(card.templateHref||card['h3 a'].href).price
 const allCount=titles.size+window.dvsStock.filter(e=>!e.files.length).length-window.dvsStock.reduce((n,e)=>n+Math.max(0,e.files.length-1),0)
 for(const [filters,expectedQuery] of [
  ['make=Nissan&model=Frontier'],
  ['make=Nissan&model=Frontier&gen=Frontier+D40&q=qr&code=QR25DE&min=1&max=90000&ready=1&priced=1&scope=stock&sort=cheap&page=2&size=1','qr QR25DE'],
  ['page=3&size=12'],
  ['scope=request&code=MR20DE','MR20DE'],
  ['q=Qashqai+MR20DE&code=MR20DE&scope=priced','Qashqai MR20DE']
 ]){
  const search='?utm_source=demo&'+filters+'&yclid=42'
  ctx.location.search=search
  loadSearch('reload')
  if(expectedQuery===undefined)assert.equal(ctx.location.search,search)
  else{
   const expected=new URLSearchParams(search)
   for(const k of ['scope','code','min','max','ready','priced'])expected.delete(k)
   expected.set('q',expectedQuery)
   assert.deepEqual([...ctx.location.searchParams].sort(),[...expected].sort())
   assert.equal(els.heroSearchInput.value,expectedQuery)
   if(expectedQuery.endsWith('MR20DE'))count(1)
  }
  assert.equal(ctx.location.hash,'#catalog')
  for(const [field,k] of Object.entries({filterBrand:'make',filterModel:'model',generation:'gen',filterSearch:'q',sortDvs:'sort'}))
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
 count(allCount)
 // Opening a make replaces the complete list with its models. Back restores every make.
 const makes=new Set(window.dvsRows.concat(window.dvsFitments).map(row=>row[0]))
 const quickMakes=()=>new Set(els.makeLinks.children.slice(1).map(a=>a.dataset.make))
 const click=a=>a.onclick({preventDefault(){}})
 assert.deepEqual(quickMakes(),makes)
 if(html!==cat){
  const picker=window.homeCatalog
  // Home free-text submissions should skip model suggestions and close the keyboard.
  for(const [term,expected] of [['276',4],['276DT',2]]){
   els.heroSearchInput.value=term
   ctx.document.activeElement=els.heroSearchInput
   window.jumpToCatalogSearch()
   count(expected)
   assert.equal(picker.marking,term==='276DT'?'276DT Euro 4':'')
   assert.equal(ctx.document.activeElement,els['catalog-results'])
   assert.equal(ctx.location.hash,'#catalog-results')
   assert.equal(ctx.location.searchParams.get('q'),term)
  }
  els.resetDvs.onclick()
  assert.deepEqual(new Set(picker.makes),makes)
  let scrolled
  els.makeLinks.parentElement={scrollIntoView(){scrolled=true}}
  for(const [term,brand,model] of [[' Субару ','Subaru','BRZ'],['Шкода','Skoda','Fabia'],['Škoda','Skoda','Kodiaq'],['Фольксваген','VW','Golf']]){
   const names=picker.models(brand)
   assert(names.length>1&&names.includes(model),brand)
   els.heroSearchInput.value=term
   scrolled=false
   ctx.document.activeElement=els.heroSearchInput
   window.jumpToCatalogSearch()
   assert.equal(ctx.document.activeElement,els['catalog-results'],term)
   assert(!scrolled,term)
   assert.equal(els.filterBrand.value,brand)
   assert.equal(ctx.location.searchParams.get('make'),brand)
   for(const key of ['model','gen','q','page','size'])assert(!ctx.location.searchParams.has(key),key)
   assert.equal(els.backToMakes.hidden,false)
   picker.open(brand)
   assert(scrolled,brand)
   assert.deepEqual(els.makeLinks.children.slice(1).map(a=>a.dataset.model),[...names])
   click(els.makeLinks.children.find(a=>a.dataset.model===model))
   assert.equal(els.filterModel.value,model)
  }
  delete els.makeLinks.parentElement
  click(els.backToMakes)
  assert.deepEqual(quickMakes(),makes)
 }
 click(els.makeLinks.children.find(a=>a.dataset.make==='Nissan'))
 assert.equal(els.filterBrand.value,'Nissan')
 assert.equal(els.backToMakes.hidden,false)
 const modelLinks=els.makeLinks.children.slice(1)
 assert(modelLinks.every(a=>a.dataset.model&&!('make' in a.dataset)))
 click(modelLinks.find(a=>a.dataset.model==='X-Trail'))
 assert.equal(els.filterModel.value,'X-Trail')
 assert.equal(ctx.location.searchParams.get('model'),'X-Trail')
 click(els.backToMakes)
 assert.equal(els.filterBrand.value,'')
 assert.equal(els.filterModel.value,'')
 assert.equal(els.backToMakes.hidden,true)
 assert.deepEqual(quickMakes(),makes)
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
   assert(card.templateHref.endsWith('ford-aoda.html'))
  }else if(id==='DVS-1KR-FE')assert(!lead.details.generation)
 }
 els.resetDvs.onclick()
 els.filterSearch.value='QQDB';els.filterSearch.oninput()
 els.dvsGrid.cards[0].button.onclick()
 assert(!lead.details.selection&&!lead.details.generation)
 // The model list stays on the tile while the customer's selection goes to the request.
 const jz=byId.get('DVS-TOYOTA-1JZ-GE')
 const jzHref=els.dvsGrid.dataset.prefix+jz.url
 const jzModels='Progres, Mark II, Mark II Wagon Blit, Chaser, Cresta, Crown, Crown Estate, Crown Station Wagon'
 assert.deepEqual(window.dvsFitments.filter(r=>r[4]===jz.url).map(r=>r[1]),['Progres JCG15'])
 for(const query of ['1jzge','Тойота Прогрес JCG15','Progres NC250 Four 4WD','Арт. DVS-TOYOTA-1JZ-GE']){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(1)
  const card=els.dvsGrid.cards[0]
  assert.equal(card.templateHref,jzHref,query)
  assert.equal(card['.motor-models'].textContent,jzModels)
  assert(card.preview.endsWith(previewFor('1JZ-GE')),query)
 }
 for(const query of ['Progres JCG10','Чайзер JZX105','Креста JZX93','Марк2 JZX115','Марк Блит JZX115W','Краун Эстейт JZS173W']){
  els.resetDvs.onclick()
  els.filterSearch.value=query+' 1JZ-GE';els.filterSearch.oninput();count(1)
  const card=els.dvsGrid.cards[0]
  assert.equal(card.templateHref,jzHref,query)
  assert(card.preview.endsWith(jz.thumbnail),query)
  assert.equal(card['.motor-models'].textContent,jzModels,query)
  card.button.onclick()
  assert.equal(lead.details.sku,jz.sku)
  assert(lead.details.selection.endsWith(query.split(' ').at(-1)),query)
 }
 els.resetDvs.onclick()
 els.filterBrand.value='Toyota';els.filterBrand.onchange()
 els.filterModel.value='Mark II';els.filterModel.onchange()
 count(1)
 const mark=els.dvsGrid.cards[0]
 assert.equal(mark.templateHref,jzHref)
 assert.equal(mark['.motor-models'].textContent,jzModels)
 mark.button.onclick()
 assert.equal(lead.details.selection,'Toyota Mark II')
 assert(!lead.details.generation)
 assert(window.lookupDvs('','Toyota','Mark II','1JZ-GE').length)
 els.generation.value='Mark II JZX105';els.generation.onchange();count(1)
 els.dvsGrid.cards[0].button.onclick()
 assert.equal(lead.details.generation,'Mark II JZX105')
 assert.equal(lead.details.variant,jz.code)
 // Similar JLR markings must keep separate offers on the home and catalog pages.
 for(const query of ['204PT','Freelander L359 GTDi','Evoque 204PT','EcoBoost 1999']){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(1)
  assert.equal((els.dvsGrid.cards[0].templateHref||els.dvsGrid.cards[0]['h3 a']?.href),els.dvsGrid.dataset.prefix+'land-rover-204pt.html',query)
  assert(els.dvsGrid.cards[0].preview.endsWith(previewFor('204PT')))
 }
 for(const [query,target] of [
  ['PT204','land-rover-pt204.html'],['Evoque L551 AJ200P','land-rover-pt204.html'],
  ['Jaguar XF Sportbrake AJ20P4','land-rover-pt204.html'],['Defender Ingenium 1997','land-rover-pt204.html'],
  ['Jaguar XE 204PT','land-rover-204pt.html#fit-title'],['Discovery Sport GTDi','land-rover-204pt.html#fit-title'],
  ['BME','vw-bme.html'],['A18XER','opel-a18xer.html'],['Opel Astra J A18XER','opel-a18xer.html#fit-title']
 ]){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(1)
  const foundCard=els.dvsGrid.cards[0]
  assert.equal(foundCard.templateHref||foundCard['h3 a'].href,els.dvsGrid.dataset.prefix+target.split('#')[0],query)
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
  assert(els.dvsGrid.cards[0].templateHref.endsWith('nissan-yd22ddti.html'))
  assert(els.dvsGrid.cards[0].preview.endsWith(previewFor('YD22DDTi')))
 }
 for(const query of ['Nissan Qashqai J11 MR20DE','Serena C26 MR20DE','Bluebird U14 MR20DE','Bluebird Sylphy G10 MR20DE','X-Trail T32 MR20DE','Suzuki Landy C26 MR20DE']){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(0)
 }
 for(const [filters,model,total] of [
  ['','Axela',2],['&code=Z6','3',1],['&q=Mazda+3','3',14],['&q=3+BK','3',6],
  ['&gen=3+BL&q=Mazda+3+%2F+Axela','3',7],['&gen=Axela+BK','Axela',2]
 ]){
  ctx.location.search='?make=Mazda&model=3+%2F+Axela&utm_source=demo'+filters
  listeners.popstate()
  count(total)
  assert.equal(els.filterModel.value,model)
  assert.equal(ctx.location.searchParams.get('model'),model)
  assert.equal(ctx.location.searchParams.get('utm_source'),'demo')
 }
 for(const [query,name,total] of [['Мазда Аксела','Axela',2],['Mazda 3 LF-VE','3',1]]){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(total)
  for(const card of els.dvsGrid.cards){
   const url=new URL(card.link.href)
   assert.equal(url.searchParams.get('fit'),'Mazda '+name)
   assert.equal(url.hash,name==='3'?'#fit-title':'')
   assert.equal(card['.motor-models'].textContent.includes('VIN'),name==='3')
   card.button.onclick()
   assert.equal(lead.details.selection,'Mazda '+name)
   assert(!lead.details.generation)
  }
 }
 const mrModels='Nissan Qashqai, X-Trail, Serena, Rogue, Rogue Sport, Sentra, Kicks, Teana, Altima · Suzuki Landy'
 els.resetDvs.onclick()
 els.filterBrand.value='Nissan';els.filterBrand.onchange()
 els.filterModel.value='Sentra';els.filterModel.onchange()
 els.generation.value='Sentra B18';els.generation.onchange()
 els.filterSearch.value='MR20DD';els.filterSearch.oninput();count(1)
 const sentra=els.dvsGrid.cards[0]
 assert.equal(sentra['.motor-models'].textContent,mrModels)
 assert(!/\.motor-models\s*\{[^}]*line-clamp/.test(read('assets/css/site.min.css')))
 const mrPage=read('dvigateli/nissan-mr20dd.html')
 assert(mrPage.includes('<p class="product-models">'+mrModels+(mrPage.includes('class="lb-item"')?'</p>':' <a href="#fit-title">')))
 assert(mrPage.includes('href="#fit-title"'))
 assert.equal(new URL(sentra.link.href).searchParams.get('fit'),'Nissan Sentra B18')
 sentra.button.onclick()
 assert.equal(lead.details.selection,'Nissan Sentra B18')
 assert.equal(lead.details.generation,'Sentra B18')
 for(const query of ['Nissan Qashqai J11','Ниссан Кашкай J11-FL','Qashqai J11-FL2','Икс-Трейл HNT32','Ниссан Серена FC26','Serena HFC26','Serena GFNC27','Serena FNC28','Сузуки Лэнди SNC26','Landy SHC26','Suzuki Landy SGNC27','Роуг Спорт J11','Rogue Hybrid T32H','Сентра B18','Sentra B19','Кикс P16','Альтима L34','Теана L33-FL','Teana L34']){
  els.resetDvs.onclick()
  els.filterSearch.value=query+' MR20DD';els.filterSearch.oninput();count(1)
  assert.equal((els.dvsGrid.cards[0].templateHref||els.dvsGrid.cards[0]['h3 a']?.href),els.dvsGrid.dataset.prefix+'nissan-mr20dd.html',query)
  assert(els.dvsGrid.cards[0].preview.endsWith(previewFor('MR20DD')),query)
  assert.equal(els.dvsGrid.cards[0]['.motor-models'].textContent,mrModels,query)
 }
 for(const query of ['Serena C25','Serena e-POWER','Suzuki Landy C25','Nissan Landy','Suzuki Serena','X-Trail T31','Qashqai J10','Sentra B17','Rogue Sport T32','Teana L33T']){
  els.resetDvs.onclick()
  els.filterSearch.value=query+' MR20DD';els.filterSearch.oninput();count(0)
 }
 for(const query of ['Ниссан Серена CNC25','Дуалис KNJ10','Блюберд Силфи KG11','Лафеста NB30','Сузуки Лэнди SNC25','Кашкай+2 JJ10','Сентра B17','Теана L33T','NV200 M20X']){
  els.resetDvs.onclick()
  els.filterSearch.value=query+' MR20DE';els.filterSearch.oninput();count(1)
  const card=els.dvsGrid.cards[0]
  assert(card.templateHref.endsWith('nissan-mr20de.html'),query)
  assert(card.preview.endsWith(previewFor('MR20DE')))
  card.button.onclick()
  assert.equal(lead.details.sku,'DVS-NISSAN-MR20DE')
 }
 for(const [make,model,code] of [['Nissan','Serena C25','MR20DE'],['Suzuki','Landy C25','MR20DE'],['Infiniti','ESQ','HR16DE'],['Infiniti','FX35','VQ35DE']]){
  els.resetDvs.onclick()
  els.filterBrand.value=make;els.filterBrand.onchange()
  els.filterSearch.value=model+' '+code;els.filterSearch.oninput();count(1)
  assert(els.dvsGrid.cards[0].preview.endsWith(previewFor(code)))
 }
 // These engines can have the same price, but each must keep its own photo and URL.
 const caxCards=new Map([['CAXA','audi-caxa.html'],['CAXC','audi-caxc.html']])
 for(const [query,codes] of [['cax',['CAXA','CAXC']],['CAXA',['CAXA']],['CAXC',['CAXC']],['DVS-AUDI-CAXC',['CAXC']],['DVS-SEAT-CAXA',['CAXA']],['Audi Toledo CAXA',[]],['VW Golf CAXA',['CAXA']],['Seat Toledo CAXA',['CAXA']]]){
  els.resetDvs.onclick()
  els.filterSearch.value=query;els.filterSearch.oninput();count(codes.length)
  for(const code of codes){
   const card=els.dvsGrid.cards.find(c=>c.templateHref===els.dvsGrid.dataset.prefix+caxCards.get(code))
   assert(card?.preview?.endsWith(previewFor(code)),query+' '+code)
  }
 }
 for(const query of ['Audi A3 8P1','Ауди А3 Спортбэк 8PA','A3 Cabriolet 8P7','SEAT Altea 5P1','Сеат Альтеа XL 5P5','Сеат Леон 1P1','SEAT Toledo 5P2','Шкода Суперб 3T4','Škoda Superb Combi 3T5']){
  els.resetDvs.onclick()
  els.filterSearch.value=query+' CAXC';els.filterSearch.oninput();count(1)
  const card=els.dvsGrid.cards[0]
  assert.equal(card.templateHref,els.dvsGrid.dataset.prefix+'audi-caxc.html',query)
  assert(card.preview.endsWith(previewFor('CAXC')),query)
  assert(cardPrice(card)>0)
 }
 for(const query of ['A3 8V','Leon 5F','Toledo KG','Superb 3V','Octavia','VW Golf']){
  els.resetDvs.onclick()
  els.filterSearch.value=query+' CAXC';els.filterSearch.oninput();count(0)
 }
 for(const make of ['Opel','Chevrolet','Vauxhall','Holden']){
  els.resetDvs.onclick()
  els.filterBrand.value=make;els.filterBrand.onchange()
  els.filterSearch.value='Z18XER';els.filterSearch.oninput();count(1)
  const tile=els.dvsGrid.cards[0]
  assert(tile.templateHref.endsWith('opel-z18xer.html'))
  assert(tile.preview.endsWith(previewFor('Z18XER')))
  tile.button.onclick()
  assert.equal(lead.details.sku,'DVS-OPEL-Z18XER')
  assert.equal(cardPrice(tile),98000)
 }
 for(const id of ['DV-4B11','DV-4B12','DV-B4164T']){
 const product=window.dvsStock.find(e=>e.id===id)
 for(const r of rows.filter(r=>product.files.includes(r[4]))){
 els.resetDvs.onclick()
 els.filterBrand.value=r[0];els.filterBrand.onchange()
 els.filterSearch.value=r[1]+' '+r[2];els.filterSearch.oninput()
 count(1)
 // The newly listed PSA 2.0 models share the code, but only Mitsubishi has this offer.
 if(id==='DV-4B11' && ['Peugeot','Citroën'].includes(r[0])){
  assert(els.dvsGrid.cards[0].templateHref.endsWith(product.url),'Expected the same SKU for '+r.slice(0,3))
  assert.match(els.dvsGrid.cards[0]['.motor-models'].textContent,/Peugeot 4007, 4008 · Citroën C4 Aircross/)
  assert(!window.dvsFitments.some(f=>f[0]===r[0] && f[4]===product.url))
 }else if(compactHome)assert(els.dvsGrid.cards[0].preview&&els.dvsGrid.cards[0].templateHref.endsWith(product.url),'Expected photographed product for '+r.slice(0,3))
 else assert(!els.dvsGrid.cards[0]['h3 a'],'Expected photographed product for '+r.slice(0,3))
 }
 }
 els.resetDvs.onclick()
 // Prioritize both 276DT offers over the L276 chassis match and unpriced M276.
 els.filterSearch.value='276';els.filterSearch.oninput()
 const firstPair=els.dvsGrid.cards.slice(0,2)
 assert.equal(firstPair.length,2)
 assert(firstPair.every(c=>c.preview&&cardPrice(c)>0&&c.templateHref.includes('276dt')),html===cat?'catalog':'home')
 assert.notEqual(firstPair[0].templateHref,firstPair[1].templateHref)
 els.resetDvs.onclick()
 // Changing the order must keep the entire inventory, including unpriced cards.
 for(const [sort,direction] of [['cheap',1],['expensive',-1]]){
  els.sortDvs.value=sort;els.sortDvs.onchange();count(allCount)
  const prices=els.dvsGrid.cards.map(cardPrice)
  assert(prices.length>1)
  assert.deepEqual(prices,priced.map(p=>p.price).sort((a,b)=>direction*(a-b)).slice(0,prices.length))
 }
 els.resetDvs.onclick()
 // Old bookmarks should still work without silently restricting the catalog.
 for(const retired of ['scope=goods','scope=request','scope=priced','scope=stock','min=99999999','max=1','ready=1','priced=1','min=2&max=1&priced=1&ready=1']){
  ctx.location.search='?'+retired+'&utm_source=demo'
  listeners.popstate()
  count(allCount)
  assert.equal(ctx.location.search,'?utm_source=demo')
 }
 els.resetDvs.onclick()
 for(const e of window.dvsStock){
  els.heroSearchInput.value=e.id;window.jumpToCatalogSearch();count(1)
  const models=els.dvsGrid.cards[0]['.motor-models'].textContent
  if(e.code==='MR20DD')assert.equal(models,mrModels)
  if(e.code==='QR25DE')assert(!models.includes('QM5'))
  if(e.code==='D4CB')assert(!models.includes('i800'))
 }
 els.heroSearchInput.value='DVS-NISSAN-MR20DD';window.jumpToCatalogSearch();count(1)
 const mr20dd=byId.get('DVS-NISSAN-MR20DD')
 assert(els.dvsGrid.cards[0].templateHref.endsWith(mr20dd.url))
 assert.equal(cardPrice(els.dvsGrid.cards[0]),mr20dd.price)
 els.resetDvs.onclick()
 els.heroSearchInput.value='Chevrolet Astra';window.jumpToCatalogSearch();count(0)
 for(const [query,file] of [
  ['купить двигатель AUK','audi-auk.html'],
  ['КУПИТЬ  двигатель MR20DE','nissan-mr20de.html'],
  ['МР20ДЕ купить','nissan-mr20de.html'],
  ['купить Арт. DVS-AUDI-AUK','audi-auk.html'],
  ['купить X-Trail T32 MR20DE',null],
  ['купить',null],
  ['купитьAUK',null]
 ]){
  for(const field of [els.heroSearchInput,els.filterSearch]){
   field.value=query;field.oninput();count(file?1:0)
   assert.equal(els.heroSearchInput.value,query)
   assert.equal(els.filterSearch.value,query)
   if(file){
    const card=els.dvsGrid.cards[0]
    assert.equal(card.templateHref||card['h3 a']?.href,els.dvsGrid.dataset.prefix+file,query)
   }
  }
 }
 els.heroSearchInput.value='nissan xtrail mr-20dd';window.jumpToCatalogSearch();count(1)
 assert.equal((els.dvsGrid.cards[0].templateHref||els.dvsGrid.cards[0]['h3 a']?.href),els.dvsGrid.dataset.prefix+'nissan-mr20dd.html')
 els.resetDvs.onclick();els.filterBrand.value='Nissan';els.filterBrand.onchange();els.filterSearch.value='mr20de';els.filterSearch.oninput();count(1);if(compactHome)assert(els.dvsGrid.cards[0].preview.endsWith(previewFor('MR20DE')));else assert(!els.dvsGrid.cards[0]['h3 a'])
 els.filterModel.value='X-Trail';els.filterModel.onchange();count(1)
 assert(els.generation.options.some(o=>o.value==='X-Trail T31'))
 els.generation.value='X-Trail T31';els.generation.onchange();count(1)
 els.filterSearch.value='zzzz9999';els.filterSearch.oninput();count(0);els.resetDvs.onclick();count(allCount)
 require('./catalog-dom.cjs').checkModelLabels(els,window.dvsProducts.length)
}
console.log('OK',rows.length,titles.size,'home + catalog')
