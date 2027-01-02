const { warrantyText } = require('./merchant.cjs')
const { photosFor } = require('./photos.cjs')
const { hasOffer } = require('./consolidate.cjs')
const { productTitle,engineTitle,engineSpec } = require('../assets/js/dvs-search.js')
function build(esc,items){
 const gear=items[0]?.type==='transmission'
 const products=items.map(e=>{
 const makes=[...new Set([...e.brand.replace('VAG (','').replace(')','').split(' / '),...e.fitments.map(r=>r.brand)])]
 const files=[...new Set(e.fitments.map(r=>r.url))]
 const url=e.url
 if(!/^[a-z0-9-]+\.html$/.test(url))throw Error(url)
 const gallery=photosFor(e)
 // Only explicit offer model lists restrict stock matches. Never parse a reference summary as one.
 const offerModels=e.stockItem?e.models:''
 // Model labels already come from indexModels. Keep only the other tile fields here.
 const specs=[e.brand,e.volume,e.origin,e.compression?.length?e.compression.join(' / ')+' бар':'',e.warehouse]
 const tile=!gear&&!gallery.length&&hasOffer(e)?specs:undefined
 // Compact per-product values for the homepage, not repeated HTML.
 const a=gallery[0]
 const photo=a&&[a.webp,a.avif||'',a.width,a.height,a.alt,gallery.length>1]
 const detail=!tile&&(hasOffer(e)||gallery.length||e.status!=='Уточнить наличие'||e.mileage||e.origin||e.warehouse||e.compression?.length)
  ? { ...(gear?{make:e.brand,drive:e.offerDrive||e.drives,warehouse:e.warehouse,models:e.models}:{specs}), ...(photo?{photo}:{}) }
  : undefined
 return {...e,gallery,tile,detail,hasOffer:hasOffer(e),offerModels,makes,files,url}
 })
 const stock=products.filter(e=>e.hasOffer)
 const byUrl=new Map(products.map(e=>[e.url,e]))
 function picture(e,p){
 const a=e.gallery[0],root=p&&!p.startsWith('../')?'':'../'
 // The gallery only generates small selectors for products with multiple frames.
 const hint=e.gallery.length>1?' data-thumb':''
 return '<picture>'+(a.avif?'<source type="image/avif" srcset="'+root+a.avif+'">':'')+'<img width="'+a.width+'" height="'+a.height+'" src="'+root+a.webp+'" alt="'+esc(a.alt)+'"'+hint+' loading="lazy"></picture>'
 }
 function card(e,p='',firstPage=false,models=''){
 const href=e?p+e.url:'#',status=e?.status||'Уточнить наличие'
 const available=status==='В наличии'
 const price=e?.price>0?e.price.toLocaleString('ru')+' ₽':'Цена по запросу'
 const data=e?esc(gear?[e.sku||e.code,e.offerEngine,e.offerDrive].filter(Boolean).join(' '):e.code+' ('+e.sku+')'):''
 const photo=e?.gallery?.length?picture(e,p):gear?`<span class="motor-placeholder"><svg viewBox="0 0 64 52" width="64" height="52" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 9v34m20-34v34M52 9v17H12"/><circle cx="32" cy="43" r="4" fill="currentColor"/></svg>Фото по запросу</span>`:`<span class="motor-placeholder"><svg viewBox="0 0 64 52" width="64" height="52" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M9 20h9l6-8h29v26l-9 8H23l-6-7H9zM2 21v17M2 29h7M53 24h8m0-8v22M36 12V5M25 5h22"/><path d="M34 17l-7 13 7 1-2 10 8-14-7-1z" fill="currentColor" stroke="none"/></svg>Фото по запросу</span>`
 // The engine tile layout exists once per page. Store only its changing values here.
 if(e&&!gear&&!firstPage){
  // SKU, model labels and mileage already come from the search index.
  const summary=[e.brand,e.volume,e.origin,e.compression?.length?e.compression.join(' / ')+' бар':'']
  const attr=esc(JSON.stringify(summary)).replaceAll('&quot;','"').replaceAll("'",'&#39;')
  return `<div data-summary='${attr}' data-item="${data}">
<span class="motor-state ${available?'ready':''}">${esc(status)}</span>
<a class="motor-photo" href="${href}">${photo}</a>
<h3><a href="${href}">${esc(engineTitle(e))}</a></h3>
<div class="motor-location">${esc(e.warehouse||'Склад уточняется')}</div><strong>${price}</strong></div>`
 }
 const spec=(name,value,cls)=>`<div><dt>${name}</dt><dd class="${cls}">${esc(value||'По запросу')}</dd></div>`
 const specs=gear?[
  spec('Тип КПП',e?.summarySpec,'gear-type'),
  spec('Привод',e?.offerDrive||e?.drives,'gear-drive'),
  spec('Страна вывоза',e?.origin,'gear-origin'),
  spec('Пробег',e?.mileage,e?.mileage?'mileage':'gear-mileage')
 ]:[
  spec('Объём / тип',firstPage&&e?.volume?engineSpec(e.volume):e?.volume,'volume'),
  spec('Пробег',e?.mileage,'mileage'),
  spec('Страна вывоза',e?.origin,'origin'),
  spec('Компрессия',e?.compression?.length?e.compression.join(' / ')+' бар':'','compression')
 ]
 return `<article class="glass-card motor-tile${gear?' gear-tile':''}"${firstPage?' data-sku="'+esc(e.sku||e.id)+'"':''}>
 <a class="motor-photo" href="${href}">${photo}</a>
 <div class="make">${esc(e?.brand||'')}</div>
 <h3><a href="${href}">${e?esc(firstPage?engineTitle(e):productTitle(e.displayName||'ДВС '+e.code)):''}</a></h3>
 <strong>${price}</strong>
 <dl class="motor-specs">${specs.slice(0,2).join('')}</dl>
 <span class="motor-state ${available?'ready':''}">${esc(status)}</span>
 <div class="motor-location">${esc(e?.warehouse||'Склад уточняется')}</div>
 <details class="motor-info">
   <summary>Характеристики</summary>
   <p class="motor-models">${esc(models||e?.models||'')}</p>
   <dl class="motor-specs">${specs.slice(2).join('')}</dl>
   <span class="motor-id">${e?'Арт. '+esc(e.sku||e.id):''}</span>
 </details>
 <div class="motor-footer">
 <div class="motor-actions"><a class="more" href="${href}">Подробнее</a><button type="button"${firstPage?' disabled':''} data-item="${data}" onclick="openCallbackModal('Запрос ${gear?'КПП':'ДВС'} '+this.dataset.item)">${gear?'Запросить КПП':e?.price>0?'Запросить двигатель':'Запросить цену'}</button></div>
 ${firstPage?'<button type="button" class="compare-pick" aria-pressed="false" disabled>Сравнить</button>':''}</div></article>`
 }

 // The search index already carries prices, stock and mileage. Encode only
 // extra comparison facts, grouping repeated strings to keep each page small.
 function comparison(scope){
  const warranty=products.length?warrantyText(products[0])||'':''
  const extra={},labels=[''],drives={}
  function label(value){
   if(!labels.includes(value))labels.push(value)
   return labels.indexOf(value)
  }
  for(const item of products){
   if(scope&&!scope.has(item.url))continue
   const kit=item.completeness?.trim()||'',terms=warrantyText(item)||''
   if(kit||terms!==warranty)extra[item.id]=[label(kit),label(terms)]
   if(!gear)for(const {brand,model,drive,sourceScope} of item.fitments){
    if(!drive||sourceScope==='review')continue
    const map=drives[item.id]??={}
    const values=map[brand+'|'+model]??=[]
    if(!values.includes(drive))values.push(drive)
   }
  }
  // JSON is template text, so keep its quotes literal and escape HTML delimiters.
 const json=esc(JSON.stringify({warranty,extra,labels,drives})).replaceAll('&quot;','"')
 return `<template id="compare-${gear?'gear':'engine'}">${json}</template>`
 }
 const comparisonControls=`<template id="compareTools">
  <div class="compare-bar" hidden>
   <div class="compare-selection" role="status" aria-live="polite" aria-atomic="true"></div>
   <button id="compareOpen" type="button" aria-haspopup="dialog" aria-controls="compareDialog"></button>
   <button id="compareClear" type="button" aria-label="Очистить сравнение">Очистить</button>
  </div>
  <dialog id="compareDialog" aria-labelledby="compareTitle" aria-describedby="compareNote">
   <div class="compare-top">
    <h2 id="compareTitle"></h2>
    <button id="compareDiff" type="button" aria-pressed="false" aria-controls="compareTable" autofocus>Только различия</button>
    <button class="compare-close" type="button" aria-label="Закрыть сравнение">×</button>
   </div>
   <div class="compare-scroll" role="region" aria-label="Характеристики товаров" tabindex="0">
    <p id="compareNote">Совместимость с автомобилем проверьте отдельно по VIN или номеру кузова.</p>
    <table id="compareTable" aria-labelledby="compareTitle"></table>
   </div>
  </dialog>
 </template>`
 const templates=(p,scope,compact=false)=>comparison(scope)+(gear?comparisonControls:'')+`<template id="${gear?'kppCard':'dvsCard'}">`+card(null,p)+'</template>'+(compact?'':products.filter(e=>(!scope||scope.has(e.url))&&!e.tile&&(e.hasOffer||e.gallery.length||e.status!=='Уточнить наличие'||e.mileage||e.origin||e.warehouse||e.compression?.length)).map(e=>'<template id="item-'+e.id+'">'+card(e,p)+'</template>').join(''))
 console.log(stock.length,'items',stock.filter(e=>e.files.length).length,'matched',stock.filter(e=>e.thumbnail).length,'images')
 return {stock,products,byUrl,templates,card}
}
module.exports=build
