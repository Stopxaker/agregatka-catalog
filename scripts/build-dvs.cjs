const fs=require('fs')
process.chdir(__dirname+'/..')
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')
const save=(p,s)=>fs.writeFileSync(p,s)
const sections=read('scripts/home-template.txt').replaceAll('\r\n','\n').split(/^<!-- section (\w+) -->\n/gm)
const layout={}
for(let i=1;i<sections.length;i+=2)layout[sections[i]]=sections[i+1]
for(const key of 'head title header intro searchForm content footer deliverySetup callback delivery request scripts'.split(' '))if(!layout[key]?.trim())throw Error('Empty section '+key)
layout.intro=layout.intro.replace('{{searchForm}}\n',layout.searchForm)
const view=require('./product-view.cjs')
const db=require('./catalog.json')
const {products:items,redirects}=require('./consolidate.cjs')(db.products.filter(p=>p.type==='engine'))
const rows=items.flatMap(e=>e.fitments).sort((a,b)=>a.index-b.index).map(r=>[r.brand,r.model,r.code,r.spec,r.url])
if(new Set(db.products.map(e=>e.id.toLowerCase())).size!==db.products.length)throw Error('Duplicate product')

const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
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
const {stock,products,byUrl,templates,offers}=require('./cards.cjs')(groups,esc,items)
// Reference-only hits link to the compatibility section, not the offer.
const searchRows=rows.map(r=>byUrl.get(r[4]).stockItem?[...r.slice(0,4),r[4]+'#fit-title']:r)
const fitments=require('./fitments.cjs')(rows,stock)
const searchData={
 dvsRows:searchRows,
 dvsProducts:products.map(({id,url,price,status,mileage,stockItem,displayName,summarySpec})=>({id,url,price,status,mileage,stockItem,displayName,summarySpec})),
 dvsStock:stock.map(({id,code,models,makes,files,url,price,status,mileage})=>({id,code,models,makes,files,url,price,status,mileage})),
 dvsFitments:fitments
}
save('assets/js/dvs-data.js',Object.entries(searchData).map(([name,value])=>'window.'+name+'='+JSON.stringify(value)+';').join(''))
const searchScripts=['assets/js/dvs-data.js','assets/js/dvs-search.js'].map(file=>{
 const version=require('node:crypto').hash('sha256',read(file).replaceAll('\r\n','\n')).slice(0,10)
 return '<script src="'+file+'?v='+version+'"></script>'
}).join('')
const site='https://agregatka77.ru/',dir='dvigateli/'
const box='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-[#142338]',btn='bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold px-5 py-3 rounded-xl',card='glass-card bg-white border border-slate-200 rounded-2xl p-5',link='text-[#1D4ED8] font-semibold hover:underline'

const directory=new Map([...brands].map(([b,entries])=>[b,[...entries]]))
for(const [b,,code,,file] of fitments){
 if(!directory.has(b))directory.set(b,[])
 const entries=directory.get(b)
 if(!entries.some(([f])=>f===file))entries.push([file,code])
}
const names=[...directory.keys()].sort((a,b)=>a.localeCompare(b,'en'))
function makeNav(prefix,current){
 const item=(b,label,href)=>'<a href="'+prefix+href+'"'+(current===b?' aria-current="page"':'')+'>'+esc(label)+'</a>'
 const ordered=current?[current,...names.filter(b=>b!==current)]:names
 return '<nav class="make-picker" aria-label="Каталог по маркам"><div id="makeLinks">'+item('','Все марки','index.html#catalog')+ordered.map(b=>item(b,b==='VW'?'Volkswagen':b,brandFile(b))).join('')+'</div><button hidden type="button" id="makeToggle" aria-controls="makeLinks" aria-expanded="false">Показать ещё</button></nav>'
}
const {decorate,renderBrands,brandFile}=require('./storefront.cjs')({brands:directory,groups,fitments,stock:products,site,esc,dir})
function page(path,title,desc,body,search=false){
 const home=!path,delivery=path==="dostavka.html"
 const adjust=s=>home?s:delivery?s.replace(/href="#/g,'href="index.html#'):s.replace(/href="#/g,'href="../index.html#').replace(/(href|src)="(?=assets\/|dvigateli\/|[\w-]+\.html)/g,'$1="../')
 const ogTitle=home?layout.title.match(/<title>(.*?)<\/title>/)[1]:esc(title)+' | Agregatka'
 const head=layout.head+(home?layout.title:'<title>'+esc(title)+' | Agregatka</title>')+`<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${site+path}"><meta property="og:type" content="website"><meta property="og:locale" content="ru_RU"><meta property="og:site_name" content="Agregatka"><meta property="og:title" content="${ogTitle}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${site+path}">`+layout.header
 const tail=layout.footer+((home||delivery)?layout.deliverySetup+layout.callback+layout.delivery:layout.callback)+layout.request+(search?searchScripts:'')+layout.scripts
 save(path===''||path===dir?path+'index.html':path,decorate(adjust(head)+body+adjust(tail),path,title))
}
page('dostavka.html','Калькулятор доставки','Рассчитайте ориентировочную стоимость и срок доставки двигателя по городу, весу груза и транспортной компании.',read('scripts/delivery-template.html'))
const links=(a,p='')=>a.map(([file,c])=>`<a class="${link}" href="${p+file}">${esc(c)}</a>`).join(' ')
function catalog(home,current=''){
 const prefix=home?dir:''
 const fields=['Поиск','Марка','Модель и поколение','Маркировка ДВС'].map((t,i)=>{
 const id=['filterSearch','filterBrand','filterModel','filterCode'][i],attr=`id="${id}" class="w-full mt-2 p-3 border rounded-xl bg-white font-normal"`
 return `<label class="block text-sm font-semibold">${t}${i===0||i===3?'<input type="search" '+attr+' placeholder="'+(i?'MR20DE':'Nissan X-Trail')+'">':'<select '+attr+'></select>'}</label>`
 }).join('')
 return `<section id="catalog" class="${box} scroll-mt-24">
${home?'<h2 class="text-3xl font-extrabold">Каталог двигателей</h2>':'<h1 class="text-4xl font-extrabold tracking-tight">'+(current?'Двигатели '+esc(current):'Каталог двигателей')+'</h1><div class="mt-6 p-2 rounded-2xl border bg-white">'+layout.searchForm+'</div>'}
<nav id="catalogTrail" aria-label="Путь по каталогу"></nav>
${makeNav(prefix,current)}
<a href="${home?'':'../'}spravochnik/index.html" class="${link}">Справочник автомобилей →</a><div class="my-6 flex justify-between flex-wrap gap-3"><p>Совместимость и наличие уточняйте по VIN.</p><b aria-live="polite">Найдено товаров <span id="catalogCount"></span></b></div>
<div class="catalog-layout grid gap-6 items-start"><aside class="${card} space-y-5">${fields}<label id="generationField" class="block text-sm font-semibold" hidden>Поколение<select id="generation" class="w-full mt-2 p-3 border rounded-xl bg-white font-normal"></select></label><div class="price-fields"><label>Цена от, ₽<input type="number" min="0" inputmode="numeric" id="priceMin" placeholder="От"></label><label>Цена до, ₽<input type="number" min="0" inputmode="numeric" id="priceMax" placeholder="До"></label></div><label class="block text-sm font-semibold">Показать<select class="w-full mt-2 p-3 border rounded-xl bg-white" id="scope"><option value="">Все товары</option><option value="goods">Складские позиции</option><option value="stock">В наличии</option><option value="request">Цена по запросу</option><option value="priced">С указанной ценой</option></select></label><button id="resetDvs" class="${link}">Сбросить фильтры</button></aside>
<div class="min-w-0"><div class="result-tools"><div id="activeSelection"></div><label>Сортировка <select id="sortDvs"><option value="">По умолчанию</option><option value="cheap">Сначала дешевле</option><option value="expensive">Сначала дороже</option><option value="available">Сначала в наличии</option><option value="mileage">По возрастанию пробега</option></select></label></div><div class="motor-carousel" role="region" aria-label="Карточки двигателей" aria-roledescription="карусель">
<div id="dvsGrid" aria-label="Результаты подбора" data-prefix="${prefix}" data-make="${esc(current)}" class="grid"></div>
<div class="motor-nav"><button type="button" id="prevDvs" aria-label="Предыдущая страница" aria-controls="dvsGrid" disabled></button><button type="button" id="nextDvs" aria-label="Следующая страница" aria-controls="dvsGrid" disabled></button></div></div>
<div id="missAction" hidden><button class="${btn}" onclick="openCallbackModal(\x27Подбор двигателя по VIN\x27)">Запросить подбор по VIN</button></div>${templates(prefix)}
<div id="dvsPage" aria-live="polite" class="text-center my-6 font-semibold"></div></div></div>
${current?'':home?'<a class="'+link+'" href="dvigateli/index.html#brands">Все марки и коды двигателей →</a>':'<h2 class="text-2xl font-bold my-6 scroll-mt-28" id="brands">Двигатели по маркам</h2>'+[...brands].map(([b,a])=>`<details class="py-3 border-b"><summary class="font-bold cursor-pointer">${b} (${a.length})</summary><div class="flex flex-wrap gap-4 py-4">${links(a)}</div></details>`).join('')}
</section>`
}
page('','','Контрактные двигатели Agregatka. Поиск по марке, модели и коду ДВС, проверка по VIN и доставка по России.',layout.intro+catalog(true)+layout.content,true)
page(dir,'Каталог двигателей по марке, модели и коду ДВС','Поиск двигателя по маркировке, марке, модели и поколению автомобиля. Характеристики и применяемость.',catalog(false),true)

for(const [file,g] of groups){
 if(byUrl.get(file).stockItem)continue
 const [b,,c]=g[0],name=byUrl.get(file).brand+' '+c,desc=[...new Set(g.map(r=>r[3]))].join(', '),models=g.map(r=>r[1])
 const related=[...new Map(g.flatMap(([make,model])=>brands.get(make).filter(([f])=>f!==file&&groups.get(f).some(r=>r[0]===make&&r[1]===model)))).entries()].slice(0,10)
 const title=byUrl.get(file).displayName||'Двигатель '+name
 const product=byUrl.get(file)
 const sku=product?.id||'DVS-'+file.slice(0,-5).toUpperCase()
 const price=product?.price?product.price.toLocaleString('ru')+' ₽':'Цена по запросу'
 const subject=name+' ('+sku+')'
 const fitTable=`<h2 class="text-xl font-bold mb-4">Применяемость двигателя ${esc(c)}</h2>
${g.some(r=>r[1])?`<table class="w-full text-left text-sm"><thead><tr class="text-slate-500"><th class="py-3">Модель и поколение</th>${desc?'<th>Характеристики ДВС</th>':''}</tr></thead><tbody>${g.filter(r=>r[1]).map(r=>'<tr class="border-t"><td class="py-4 pr-3 font-semibold">'+esc((product.makes.length>1?r[0]+' ':'')+r[1])+'</td>'+(desc?'<td>'+esc(r[3])+'</td>':'')+'</tr>').join('')}</tbody></table>`:('<p class="text-slate-700">'+(desc?esc(desc)+' · ':'')+'Укажите VIN или номер кузова, чтобы проверить совместимость.</p>')}`
 const checkVin=`<aside class="${card}"><div class="text-sm text-slate-500">Маркировка двигателя</div><b class="text-2xl">${esc(c)}</b><p class="my-5 text-sm">Перед заказом сверим по VIN модификацию автомобиля и комплектацию двигателя.</p><button class="${btn}" data-engine="${esc(subject)}" onclick="openCallbackModal('Подбор по VIN — '+this.dataset.engine)">Проверить по VIN</button></aside>`
 const details=product.gallery.length
  ? view.layout(product,esc,`<section class="fit-panel">${fitTable}</section>${checkVin}`)
  : `<div class="grid lg:grid-cols-3 gap-6 my-8 items-start"><section class="lg:col-span-2 ${card}">${product.description?'<h2 class="text-xl font-bold mb-4">Описание двигателя</h2><p class="mb-6">'+esc(product.description)+'</p>':''}${fitTable}</section>
${checkVin}</div>`
 page(dir+file,title+' — цена и подбор по VIN',product.metaDescription||[title,product.summarySpec||desc,models.filter(Boolean).slice(0,4).join(', '),'Цена и подбор по VIN'].filter(Boolean).join(' · '),`<main class="${box}">
<nav class="text-sm mb-8"><a class="${link}" href="../index.html">Главная</a> / <a class="${link}" href="index.html#catalog">Каталог двигателей</a> / ${esc(name)}</nav>
<h1 class="text-3xl lg:text-5xl font-extrabold tracking-tight">${esc(title)}</h1>
<div class="product-info my-6"><div class="price-line"><strong>${price}</strong><span>Код товара · ${esc(sku)}</span>${product?view.status(product,esc):""}</div>
 <button class="${btn}" data-item="${esc(subject)}" onclick="openCallbackModal('Запрос цены и наличия — '+this.dataset.item)">Запросить цену</button></div>

 ${details}
${offers(file)}${related.length?'<h2 class="font-bold text-xl mb-4">Другие двигатели для этих моделей</h2><div class="flex flex-wrap gap-4">'+links(related)+'</div>':''}
</main>`)
}
require('./pages.cjs')({db,stock,rows,fitments,groups,page,box,link,btn,esc,save})
renderBrands(page,catalog)
const urls=['',dir,'dostavka.html',...names.map(b=>dir+brandFile(b)),'spravochnik/index.html',...db.vehicles.map(b=>'spravochnik/'+b.file.replace('.json','.html')),...products.map(e=>dir+e.url)]
save('sitemap.xml', require('./sitemap.cjs')({site, dir, urls, byUrl, esc}))
save('robots.txt','User-agent: *\nAllow: /\nSitemap: '+site+'sitemap.xml\n')
console.log(rows.length,groups.size)

// Retired listing without a confirmed replacement. Keep old bookmarks useful.
const retired='audi-cjek.html'
if(!byUrl.has(retired)&&!redirects.has(retired))redirects.set(retired,brandFile('Audi'))
const rules=[]
for(const [old,to] of redirects){
 const catalogLink=to.startsWith('marka-')
 const label=catalogLink?'Каталог двигателей':'Карточка двигателя'
 const action=catalogLink?'Перейти в каталог марки':'Перейти к карточке двигателя'
 save(dir+old,'<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>'+label+'</title><link rel="canonical" href="'+site+dir+to+'"><meta http-equiv="refresh" content="0;url='+to+'"></head><body><a href="'+to+'">'+action+'</a></body></html>')
 rules.push('/'+dir+old+' /'+dir+to+' 301')
}
// Static hosts can serve the original files directly when rules are unsupported.
for(const [old,to] of Object.entries(require('./legacy-photos.json'))){
 rules.push('/'+old+' /'+to+' 301')
}
save('_redirects',rules.join('\n')+'\n')
