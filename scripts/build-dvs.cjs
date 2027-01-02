const fs=require('fs')
process.chdir(__dirname+'/..')
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')
const save=(p,s)=>fs.writeFileSync(p,s)
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const contacts=require('./contacts.cjs')
const sections=contacts.template(read('scripts/home-template.txt'),esc).replaceAll('\r\n','\n').split(/^<!-- section (\w+) -->\n/gm)
const layout={}
for(let i=1;i<sections.length;i+=2){
 if(Object.hasOwn(layout,sections[i]))throw Error('Repeated section '+sections[i])
 layout[sections[i]]=sections[i+1]
}
for(const key of 'head title header intro searchForm content footer scripts'.split(' '))if(!layout[key]?.trim())throw Error('Empty section '+key)
function fill(text, key, value) {
 const token='{{'+key+'}}'
 if(text.split(token).length!==2)throw Error('Missing or repeated template field '+key)
 return text.replace(token,()=>value)
}
layout.intro=fill(layout.intro,'searchForm',layout.searchForm)
const calculator=read('scripts/calculator.html')
const deliveryNote=read('scripts/delivery-note.html').trim()
function withCalculator(template){
 return fill(fill(template,'calculator',calculator),'deliveryNote',deliveryNote)
}
layout.content=withCalculator(layout.content)
const knowledge=require('./knowledge.cjs')
const warehouse=require('./warehouse.cjs')
const warehousePhoto=require('./warehouse-photo.cjs')
layout.intro=fill(layout.intro,'warehouseUrl',warehousePhoto.webp)
layout.intro=fill(layout.intro,'warehousePreview',warehousePhoto.picture(esc))
layout.intro=fill(layout.intro,'warehouseFull',warehousePhoto.picture(esc,true))
const addresses=warehouse.warehouses.map(({city,street,name},i)=>
 `<p class="text-xs leading-relaxed text-slate-700 mt-${i?1:2}">${esc(`г. ${city}, ${street} (${name})`)}</p>`
).join('')
layout.footer=fill(layout.footer,'warehouseAddresses',addresses)
const view=require('./product-view.cjs')
const db=require('./catalog.json')
const {products:items,redirects}=require('./consolidate.cjs')(db.products.filter(p=>p.type==='engine'))
const applications=items.flatMap(e=>e.fitments).sort((a,b)=>a.index-b.index)
const rows=applications.map(r=>[r.brand,r.model,r.code,r.spec,r.url])
if(new Set(db.products.map(e=>e.id.toLowerCase())).size!==db.products.length)throw Error('Duplicate product')

const groups=new Map(),brands=new Map()
for(const r of rows){
 const [b,m,c]=r
 if(!b||!c||r.length!==5)throw Error(r)
 const file=r[4]
 if(!groups.has(file)){
 groups.set(file,[])
 }
 if(!groups.get(file).some(x=>x[0]===b)){
 if(!brands.has(b))brands.set(b,[])
 brands.get(b).push([file,c])
 }
 const g=groups.get(file)
 if(g.length&&(g[0][2]!==c))throw Error(file)
 g.push(r)
}
const {stock,products,byUrl,templates,card}=require('./cards.cjs')(esc,items)
// Preserve compatibility anchors in static directories. The grid groups by product URL.
const searchRows=rows.map((r,i)=>{
 const item=byUrl.get(r[4])
 const approved=item.offerMake===r[0]&&item.offerApplications?.includes(r[1])
 const reference=(item.hasOffer && (applications[i].sourceScope==='review'||applications[i].referenceOnly)) || (item.offerModels&&!approved) || (item.hasOffer && item.offerMake && item.offerMake!==r[0] && !item.additionalOfferMakes?.includes(r[0]))
 return reference ? [...r.slice(0,4),r[4]+'#fit-title'] : r
})
const fitments=require('./fitments.cjs')(rows,stock)
const kppDir='kpp/'
fs.mkdirSync(kppDir,{recursive:true})
const gearItems=db.products.filter(p=>p.type==='transmission').map(p=>({...p,warranty:db.transmissionWarranty}))
const gears=require('./transmissions.cjs')(gearItems,searchRows.concat(fitments),esc,byUrl)
// Count distinct published offers in the same post-consolidation data as the catalog.
const availableCount=products.concat(gears.products).filter(p=>p.status==='В наличии').length
layout.intro=fill(layout.intro,'availableCount',availableCount.toLocaleString('ru-RU'))
// Generate exceptions only for real public numbers rejected by this exact guard.
const privacy=require('./private-term.cjs')
layout.header=fill(layout.header,'sensitive',privacy.toString().replaceAll('\r\n','\n'))
const numbers=[...new Set([...products,...gears.products].flatMap(p=>[p.id,p.sku]).filter(Boolean).map(n=>n.toUpperCase()))]
layout.header=fill(layout.header,'publicNumbers',JSON.stringify(numbers.filter(n=>privacy(n)||privacy('Арт. '+n))).replaceAll('<','\\u003c'))
const engineRows=searchRows.concat(fitments)
const {indexModels,pickerOrder,labelMake}=require('../assets/js/dvs-search.js')
const initialModels=indexModels(engineRows,new Set(applications.flatMap((r,i)=>r.sourceScope==='review'?[i]:[])))
// Mirror the unfiltered catalog's ordering: exact offer rows first, then
// the remaining distinct products in fitment order, then photo/price priority.
const directFiles=new Set(fitments.map(r=>r[4]))
const firstOrder=stock.filter(p=>directFiles.has(p.url)).concat([...new Set(searchRows.map(r=>r[4].split('#')[0]))].filter(url=>!directFiles.has(url)).map(url=>byUrl.get(url)))
const initialCards=firstOrder.filter(p=>p.status==='В наличии'&&p.price>0&&p.gallery.length).slice(0,12).map(p=>card(p,'dvigateli/',true,initialModels.get(p.url))).join('')
const fileOf=r=>r[4].split('#')[0]
function scope(rows,make){return make?new Set(rows.filter(r=>r[0]===make).map(fileOf)):null}
save('assets/js/kpp-data.js','window.kppProducts='+JSON.stringify(gears.index)+';window.kppRows='+JSON.stringify(gears.rows)+';')
const searchData={
 dvsRows:searchRows,
 dvsSpecs:require('./engine-specs.cjs')(engineRows,applications),
 // Unverified applications remain searchable, but are omitted from tile subtitles.
 dvsReviewRows:applications.flatMap((r,i)=>r.sourceScope==='review'?[i]:[]),
 dvsProducts:products.map(({id,sku,url,price,status,mileage,hasOffer,displayName,summarySpec,searchAliases,engineAliases,searchExclusions,code,files,brand,fuel,fuelCell,tile,offerMake})=>
   ({id,sku,url,price,status,mileage,tile,offerMake,displayName,summarySpec,searchAliases,engineAliases,searchExclusions,fuelCell,fuel:fuel||undefined,searchTitle:brand.includes(" / ") ? (displayName||"Двигатель "+brand+" "+code) : undefined,...(hasOffer?{hasOffer,code,files:files.length===1&&files[0]===url?undefined:files}:{})})),
 dvsFitments:fitments
}
save('assets/js/dvs-data.js',Object.entries(searchData).map(([name,value])=>'window.'+name+'='+JSON.stringify(value)+';').join('')+
 // Each consolidated offer usually has one canonical URL. Keep empty lists explicit.
 'window.dvsStock=window.dvsProducts.filter(p=>p.hasOffer);for(const p of window.dvsStock)p.files??=[p.url];')
save('assets/js/home-card-data.js','window.homeCardData='+JSON.stringify(Object.fromEntries(products.concat(gears.products).filter(p=>p.detail).map(p=>[p.id,p.detail])))+';')
function script(file){
 const version=require('node:crypto').hash('sha256',read(file).replaceAll('\r\n','\n')).slice(0,10)
 // Footer scripts run in dependency order. Only field monitoring waits for the full document.
 const timing=file==='assets/js/vitals.js'?' defer':''
 return '<script'+timing+' src="'+file+'?v='+version+'"></script>'
}
const vehicleIndex=require('./vehicle-index.cjs')(db.vehicles,engineRows,gears.rows)
save('assets/js/vehicle-data.js','window.vehicleIndex='+JSON.stringify(vehicleIndex)+';')
const gearScripts=['assets/js/kpp-data.js','assets/js/vehicle-data.js','assets/js/vehicle-search.js','assets/js/dvs-search.js'].map(script).join('')
const searchScripts=script('assets/js/dvs-data.js')+gearScripts
function sharedScripts(calculator) {
 const names=['site','lead-config','lead-forms','lead-captcha','contact-dock','catalog-ui','requests']
 if(calculator)names.push('calculator')
 return fill(layout.scripts,'scripts',script('assets/js/vitals.js')+names.map(n=>script('assets/js/'+n+'.js')).join(''))
}
const vitalsRoot=require('path').dirname(require.resolve('web-vitals'))
save('assets/js/vitals.js','/* web-vitals 5.3.0\n'+read(vitalsRoot+'/../LICENSE')+'\n*/\n'+read(vitalsRoot+'/web-vitals.iife.js'))
const commonScripts=sharedScripts(false),deliveryScripts=sharedScripts(true)
const site='https://agregatka77.ru/',dir='dvigateli/'
const box='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-[#142338]',btn='bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold px-5 py-3 rounded-xl',link='text-[#1D4ED8] font-semibold hover:underline'

const directory=new Map([...brands].map(([b,entries])=>[b,[...entries]]))
for(const [b,,code,,file] of fitments){
 if(!directory.has(b))directory.set(b,[])
 const entries=directory.get(b)
 if(!entries.some(([f])=>f===file))entries.push([file,code])
}
const names=[...directory.keys()].sort((a,b)=>a.localeCompare(b,'en'))
function makeNav(prefix,current,names){
 const item=(b,label,href)=>'<a href="'+prefix+href+'"'+(current===b?' aria-current="page"':'')+'>'+esc(label)+'</a>'
 const label=b=>b==='VW'?'Volkswagen':b
 const ordered=pickerOrder(names)
 return `<nav class="make-picker" aria-label="Марки автомобилей">
 <div class="make-tools"><span id="makeHeading">Марки<span> автомобилей</span></span>
 <a id="backToMakes" href="${prefix}index.html#catalog" class="text-blue-700 font-semibold hover:underline py-2" hidden>← Все марки</a>
 <span id="modelHeading" aria-live="polite" class="hidden"></span>
 <a class="make-skip" href="#catalog-results">К товарам ↓</a>
 <button type="button" id="resetDvs" aria-label="Сбросить фильтры" hidden>Сбросить<span> фильтры</span></button>
 </div>
 <div id="makeLinks">${item('','Все марки','index.html#catalog')+ordered.map(b=>item(b,label(b),brandFile(b))).join('')}</div>
 <button type="button" class="make-expand" id="toggleMakes" aria-controls="makeLinks" aria-expanded="false" hidden>Все марки</button>
 </nav>`
}
const kindIcon=path=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>'
const engineIcon=kindIcon('<path d="M10 3h6m-3 0v3M2 10v6m0-3h3m0-4h3l2-3h6l2 3v2h2l2-2v9l-2-2h-2v2l-2 2h-6l-3-3H5z"/>')
const gearIcon=kindIcon('<path d="M5 7v10m7-10v10m7-10v5H5"/><circle cx="5" cy="5" r="2"/><circle cx="12" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="12" cy="19" r="2"/>')
layout.header=fill(fill(layout.header,'engineIcon',engineIcon),'gearIcon',gearIcon)
function productSwitch(gear,place='catalog'){
 const inline=place==='filters'
 const prefix=inline?'catalog':'product'
 const style=place==='catalog'?'product-switch':'home-kind'
 const option=(key,value,label,icon,checked)=>`<label><input id="${prefix}${key}" type="radio" name="${prefix}Kind" value="${value}"${checked?' checked':''} aria-controls="dvsGrid"><span>${icon}${label}</span></label>`
 const legend=inline?'<legend class="sr-only">Тип товара в каталоге</legend>':'<legend>Товар</legend>'
 return `<fieldset id="${prefix}Kind"${inline?' hidden':''}>${legend}<div class="${style}">${option('Engine','engine','ДВС',engineIcon,!gear)}${option('Gear','gear','КПП',gearIcon,gear)}</div></fieldset>`
}
const {decorate,renderBrands,brandFile,brandHref}=require('./storefront.cjs')({brands:directory,groups,searchRows,fitments,byUrl,site,esc,dir})
const gearStore=require('./storefront.cjs')({brands:gears.brands,groups:gears.groups,fitments:[],byUrl:gears.byUrl,site,esc,dir:kppDir,gear:true})
const generations=require('./generations.cjs')({esc,byUrl,engineRows:engineRows.filter((_,i)=>applications[i]?.sourceScope!=='review'&&!applications[i]?.referenceOnly),
 brandFile:brand=>directory.has(brand)?brandFile(brand):null,redirects})
const renderedGenerations=[]
function page(path,title,desc,body,{search=false,product,article,generation}={}){
 const gear=path.startsWith(kppDir)
 const home=!path,delivery=path==="dostavka.html"
 const adjust=s=>home?s:!path.includes('/')?s.replace(/href="#/g,'href="index.html#'):s.replace(/href="#/g,'href="../index.html#').replace(/(href|src)="(?=assets\/|dvigateli\/|kpp\/|[\w-]+\.html)/g,'$1="../')
 const ogTitle=home?layout.title.match(/<title>(.*?)<\/title>/)[1]:esc(title)+' | Agregatka'
 const electric=product?.item?.fuel==='Электричество'||product?.item?.fuelCell
 const headerLayout=fill(fill(layout.header,'engineGroup',electric?'агрегаты':'ДВС'),'engineNav',
   electric?'Двигатели':'<span class="catalog-label">Каталог&nbsp;</span>ДВС')
 const head=layout.head+(home?layout.title:'<title>'+esc(title)+' | Agregatka</title>')+`<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${site+path}"><meta property="og:type" content="${product?'product':article?'article':'website'}"><meta property="og:locale" content="ru_RU"><meta property="og:site_name" content="Agregatka"><meta property="og:title" content="${ogTitle}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${site+path}">`+headerLayout
 const section=gear?kppDir:home||path.startsWith(dir)?dir:''
 if(section && head.split('<a href="'+section+'index.html#catalog"').length!==2)throw Error('Missing or repeated navigation link '+path)
 const header=delivery||path==='kontakty.html'?head.replace(`<a href="${path}"`,`<a aria-current="page" href="${path}"`):
   section?head.replace('<a href="'+section+'index.html#catalog"', '<a aria-current="true" href="'+section+'index.html#catalog"'):head
 const warehouseScript=home||path===warehouse.path?script('assets/js/warehouse.js'):''
 const directoryScript=path===dir||path===kppDir?script('assets/js/brand-directory.js'):''
 const footer=fill(layout.footer,'deliveryCity',product || home || delivery ? layout.deliveryCity.trimEnd() : '')
 const tail=fill(footer,'engineMenu',electric?'двигателей':'ДВС')+(home?script('assets/js/home-card-data.js'):'')+(search?(gear?gearScripts:searchScripts):'')+warehouseScript+directoryScript+(home?script('assets/js/home-feature.js'):'')+(generation?script('assets/js/generations.js'):'')+(home||delivery?deliveryScripts:commonScripts)
 if(home){
  body=fill(body,'searchHint','Марка или маркировка')
  body=fill(body,'knowledge',knowledge.home(esc))
  body=fill(body,'warehouse',warehouse.render(esc))
 }
 if(home||path===dir||path===kppDir)body='<main>'+body+'</main>'
 if(product?.item?.gallery?.length)body+=require('./product-gallery.cjs')(product.item)
 const result=(gear?gearStore.decorate:decorate)(adjust(header)+body+adjust(tail),path,title,product,article,generation)
 if(/{{\w+}}/.test(result))throw Error('Incomplete template '+path)
 save(home||path.endsWith('/')?path+'index.html':path,require('./presentation.cjs')(result,path,product?.item?.sku||product?.item?.id))
 if(generation)renderedGenerations.push(path)
}
fs.mkdirSync(knowledge.directory,{recursive:true})
page(knowledge.directory,'База знаний','Статьи о выборе и проверке контрактных двигателей и коробок передач. Ответы на вопросы о комплектации, гарантии и доставке.',knowledge.indexPage(esc))
for(const article of knowledge.articles)page(article.path,article.title,article.description,knowledge.articlePage(article,esc),{article})
page(warehouse.path,'Адрес склада','Адреса складов Agregatka в Москве, Калиновке и Владивостоке. Розничный и оптовые склады, цех дефектовки и ссылки на Яндекс Карты.',warehouse.page(esc))
page('kontakty.html','Контакты','Телефон и мессенджеры Agregatka. Узнайте цену и наличие двигателя или КПП, уточните совместимость по VIN и условия доставки.',contacts.render(esc))
const delivery=require('./engine-delivery.cjs').shipping(products,calculator,esc)
const gearboxDirectory=require('./engine-delivery.cjs').gearboxDirectory(gears.products,esc)
const deliveryPage=fill(withCalculator(read('scripts/delivery-template.html')),'engines',delivery.directory+gearboxDirectory)
page('dostavka.html','Доставка двигателей и КПП по России — калькулятор','Рассчитайте примерную стоимость доставки двигателя или запросите расчёт для КПП. Тарифы на доставку устанавливает перевозчик. Стоимость и сроки уточнит менеджер.',deliveryPage)
const links=(a,brand,gear)=>a.map(([file,c])=>{
 const href=gear?gearStore.brandHref(brand,file):brandHref(brand,file)
 return `<a href="${href}">${esc(c)}</a>`
}).join(' ')
function catalog(home,current='',gear=false,guide=false){
 const makes=gear?gears.brands:directory
 // Match the initial breadcrumb before the search index loads.
 const category=gear?'Каталог КПП':'Каталог ДВС'
 const trail=home?'':'<a href="../index.html">Главная</a> / '+(current?'<a href="index.html#catalog">'+category+'</a> / '+esc(labelMake(current)):category)
 const count=!current?(gear?gears.products.length:products.length).toLocaleString('ru'):''
 const gearPrefix=gear?'':home?kppDir:'../'+kppDir
 const heading=guide?'Поиск по автомобилю':gear?'Каталог КПП':'Каталог двигателей'
 const gearFields=gear?[['gearType','Тип КПП'],['gearEngine','Двигатель'],['gearDrive','Привод']].map(([id,label])=>
  `<label class="block text-sm font-semibold">${label}<select id="${id}" class="w-full mt-2 p-3 border rounded-xl bg-white font-normal"></select></label>`).join(''):''
 const prefix=guide?'../'+dir:home?dir:''
 const attr='class="ym-disable-keys w-full mt-2 p-3 border rounded-xl bg-white font-normal"'
 const picker=(name,id,choices='')=>`<label class="block text-sm font-semibold">${name}<select id="${id}" ${attr}>${choices}</select></label>`
 const generation=`<label id="generationField" class="block text-sm font-semibold" hidden>Поколение<select id="generation" class="w-full mt-2 p-3 border rounded-xl bg-white font-normal"></select></label>`
 const modelLinks=gear||guide?'':current?generations.nav(current):'<a class="gen-catalog-link" href="'+prefix+generations.hub+'">Двигатели по моделям и поколениям →</a>'
 const actions=home?'<div class="home-catalog-actions">'+productSwitch(gear,'filters')+modelLinks+'</div>':modelLinks
 const fields=picker('Марка','filterBrand')+picker('Модель','filterModel')+generation+productSwitch(gear)
 // On the homepage the quick links and the upper picker share the same state
 // with URL restoration and analytics. Only the dedicated catalogs need a filter row.
 const state=home?'<div hidden><input type="hidden" id="filterSearch"><select id="filterBrand"></select><select id="filterModel"></select></div>':''
 return `<section id="catalog" class="${box}">
${home?'<h2 class="text-3xl font-extrabold">Каталог двигателей</h2>':'<h1 class="text-4xl font-extrabold tracking-tight">'+(current?(gear?'КПП ':'Двигатели ')+esc(current):heading)+'</h1>'}
<nav id="catalogTrail" aria-label="Путь по каталогу">${trail}</nav>${actions?'\n'+actions:''}
${state}<div class="vehicle-picker">
${home?'':`<label class="catalog-search">Поиск<span><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg><input type="search" maxlength="160" id="filterSearch" ${attr} placeholder="Марка, модель или маркировка"></span></label>
${fields}`}
${gearFields?'<div class="gear-fields">'+gearFields+'</div>':''}
${makeNav(prefix,current,gear?[...makes.keys()]:names)}${home?generation:''}
</div>
<noscript><a href="${home?'':'../'}spravochnik/index.html" class="${link}">Все модели автомобилей</a></noscript>
<div id="vehicleResults" aria-label="Модели и поколения" role="region" hidden></div>
<div class="catalog-summary result-tools" id="catalog-results" tabindex="-1" data-native-scroll><b aria-live="polite">Найдено товаров <span id="catalogCount">${count}</span></b>
${gear?'':`<a id="openGearCatalog" hidden class="${link}" href="${gearPrefix}index.html#catalog">Фильтры КПП по типу и приводу →</a>`}
<div id="activeSelection"></div><label>Сортировка <select id="sortDvs"><option value="">По умолчанию</option><option value="cheap">Сначала дешевле</option><option value="expensive">Сначала дороже</option><option value="available">Сначала в наличии</option><option value="mileage">По возрастанию пробега</option></select></label></div>
<div class="motor-carousel" role="region" aria-label="Карточки ${gear?'КПП':'двигателей'}" aria-roledescription="карусель">
<div id="dvsGrid" aria-label="Товары каталога" data-prefix="${prefix}" data-kpp-prefix="${gearPrefix}" data-make="${esc(current)}"${home?' data-initial':''} class="grid">${home?initialCards:''}</div>
<div class="motor-nav"><button type="button" id="prevDvs" aria-label="Предыдущая страница" aria-controls="dvsGrid" disabled></button><button type="button" id="nextDvs" aria-label="Следующая страница" aria-controls="dvsGrid" disabled></button></div></div>
<p id="privateSearch" hidden>VIN, телефон, почта и номер кузова не сохраняются в ссылке. Для сверки автомобиля выберите подбор по VIN.</p><div id="missAction" hidden><button type="button" id="catalogRequest" class="${btn}">Запросить подбор по VIN</button></div>${gear?'':templates(prefix,scope(engineRows,current),home)}${gears.templates(gearPrefix,scope(gears.rows,current),home)}
<div id="dvsPage" aria-live="polite" class="text-center my-6 font-semibold"></div>
${current||guide?'':home?'<a class="'+link+'" href="dvigateli/index.html#brands">Все марки и маркировки двигателей →</a>':'{{catalogCTA}}'+require('./brand-directory.cjs')({makes,gear,links,esc})}
</section>`
}
const homeFeature=require('./home-feature.cjs')(generations.pages,esc,productSwitch(false,'vehicle'))
layout.intro=fill(layout.intro,'homePicker',homeFeature.picker)
page('','','Контрактные двигатели и КПП Agregatka. Поиск по марке, модели и маркировке агрегата, проверка по VIN и доставка по России.',
 layout.intro+catalog(true)+homeFeature.models+layout.content,{search:true})
page(dir,'Каталог двигателей по марке, модели и маркировке ДВС','Поиск двигателя по маркировке, марке, модели и поколению автомобиля. Характеристики и применяемость.',catalog(false),{search:true})

page(kppDir,'Каталог КПП — вариаторы, АКПП, МКПП и роботы','Подбор коробки передач по марке, модели, поколению, приводу и маркировке двигателя. Маркировки КПП, фотографии и цены. Проверка по VIN.',catalog(false,'',true),{search:true})
gearStore.renderBrands(page,(home,make)=>catalog(home,make,true))
view.renderProducts({products:gears.products,models:indexModels(gears.rows),options:Map.groupBy(gears.rows,fileOf),fitments:[],page,box,btn,link,dir:kppDir,brandFile,esc})
view.renderProducts({products,models:indexModels(engineRows,new Set(searchData.dvsReviewRows)),options:Map.groupBy(engineRows,fileOf),fitments,page,box,btn,link,dir,brandFile,esc,transmissions:gears.reverse,generations:generations.byOffer,delivery:delivery.cards})
require('./pages.cjs')({db,vehicleIndex,engineRows,gearRows:gears.rows,byUrl,page,box,esc,save,catalog})
renderBrands(page,catalog)
generations.render(page)
const urls=['',dir,'dostavka.html','kontakty.html',warehouse.path,...names.map(b=>dir+brandFile(b)),'spravochnik/index.html',...db.vehicles.map(b=>'spravochnik/'+b.file.replace('.json','.html')),...products.map(e=>dir+e.url)]
urls.push(...generations.paths)
urls.push(knowledge.directory,...knowledge.articles.map(a=>a.path))
urls.push(kppDir,...[...gears.brands.keys()].map(b=>kppDir+brandFile(b)),...gears.products.map(p=>kppDir+p.url))
const pagesByPath=new Map([...products.map(p=>[dir+p.url,p]),...gears.products.map(p=>[kppDir+p.url,p])])
const sitemap=require('./sitemap.cjs')({site,urls,pagesByPath,esc,homeImage:warehousePhoto.webp})
save('llms.txt', require('./llms.cjs')({site,brandFile,pagesByPath,articles:knowledge.articles,sections:[
 {title:'Двигатели',dir,brands:directory},
 {title:'Коробки передач',dir:kppDir,brands:gears.brands}
]}))
save('robots.txt','User-agent: *\nAllow: /\nSitemap: '+site+'sitemap.xml\n')
console.log(rows.length,groups.size)

// Keep old bookmarks useful when a retired listing has no direct replacement.
// These Audi listings described different engines. Never infer a replacement
// from similar letters in an old filename or from a shared vehicle generation.
const retiredAudi=[
 'audi-cjek.html','audi-awx-176.html','audi-cdmd.html','audi-cmsa-449.html',
 'audi-ctga-w12.html','audi-cxza.html','audi-dctb.html','audi-dhra.html',
 'audi-dkzf-150.html','audi-dnxb.html','audi-dtha-220.html',
 'audi-aga-120.html','audi-dcsa.html','audi-dhnf.html','audi-djtb.html',
 'audi-dkwb.html','audi-dkzf.html','audi-dtpa-257.html'
]
for(const [retired,make] of [
 ...retiredAudi.map(file=>[file,'Audi']),
 ['hyundai-hyundai-fcev.html','Hyundai'],['nissan-yd22ddt.html','Nissan']
]){
 if(!byUrl.has(retired)&&!redirects.has(retired))redirects.set(retired,brandFile(make))
}
const rules=['/','/dvigateli/','/kpp/','/'+knowledge.directory].map(path=>path+'index.html '+path+' 301')
for(const [old,to] of redirects){
 const catalogLink=to.startsWith('marka-')
 const label=catalogLink?'Каталог двигателей':'Карточка двигателя'
 const action=catalogLink?'Перейти в каталог марки':'Перейти к карточке двигателя'
 // Run replace first to retain the query and hash. Keep refresh directly in head.
 const replace='<script>location.replace('+JSON.stringify(to)+'+location.search+location.hash)</script>'
 const refresh='<meta http-equiv="refresh" content="0;url='+to+'">'
 save(dir+old,'<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>'+label+'</title><link rel="canonical" href="'+site+dir+to+'">'+replace+refresh+'</head><body><a href="'+to+'">'+action+'</a></body></html>')
 rules.push('/'+dir+old+' /'+dir+to+' 301')
}
// Static hosts can serve the original files directly when rules are unsupported.
for(const [old,to] of Object.entries(require('./legacy-photos.json'))){
 rules.push('/'+old+' /'+to+' 301')
}
save('_redirects',rules.join('\n')+'\n')
require('./generation-guard.cjs')({site,rendered:renderedGenerations,sitemap,read})
save('sitemap.xml',sitemap)
