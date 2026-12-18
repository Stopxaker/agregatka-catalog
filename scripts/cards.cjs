const { photosFor } = require('./photos.cjs')
const { hasOffer } = require('./consolidate.cjs')
const { productTitle } = require('../assets/js/dvs-search.js')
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
 // Text-only listings share one HTML template. JSON carries the varying fields.
 const tile=!gear&&!gallery.length&&hasOffer(e)?[e.brand,e.models,e.volume,e.origin,e.compression?.length?e.compression.join(' / ')+' бар':'',e.warehouse]:undefined
 return {...e,gallery,tile,hasOffer:hasOffer(e),offerModels,makes,files,url}
 })
 const stock=products.filter(e=>e.hasOffer)
 const byUrl=new Map(products.map(e=>[e.url,e]))
 function picture(e,p){
 const a=e.gallery[0],root=p&&!p.startsWith('../')?'':'../'
 return '<picture>'+(a.avif?'<source type="image/avif" srcset="'+root+a.avif+'">':'')+'<img width="'+a.width+'" height="'+a.height+'" src="'+root+a.webp+'" alt="'+esc(a.alt)+'" loading="lazy" class="h-52 w-full object-contain object-center sm:h-60"></picture>'
 }
 function card(e,p=''){
 const href=e?p+e.url:'#',status=e?.status||'Уточнить наличие'
 const available=status==='В наличии'
 const price=e?.price>0?e.price.toLocaleString('ru')+' ₽':'Цена по запросу'
 const data=e?esc(gear?[e.code,e.offerEngine,e.offerDrive].filter(Boolean).join(' '):e.code+' ('+e.sku+')'):''
 const photo=e?.gallery?.length?picture(e,p):gear?`<span class="motor-placeholder"><svg viewBox="0 0 64 52" width="64" height="52" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 9v34m20-34v34M52 9v17H12"/><circle cx="32" cy="43" r="4" fill="currentColor"/></svg>Фото по запросу</span>`:`<span class="motor-placeholder"><svg viewBox="0 0 64 52" width="64" height="52" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M9 20h9l6-8h29v26l-9 8H23l-6-7H9zM2 21v17M2 29h7M53 24h8m0-8v22M36 12V5M25 5h22"/><path d="M34 17l-7 13 7 1-2 10 8-14-7-1z" fill="currentColor" stroke="none"/></svg>Фото по запросу</span>`
 // The engine tile layout exists once per page. Store only its changing values here.
 if(e&&!gear){
  const summary=[e.sku,e.brand,e.models,e.volume,e.mileage,e.origin,e.compression?.length?e.compression.join(' / ')+' бар':'']
  return `<div data-summary="${esc(JSON.stringify(summary))}" data-item="${data}">
<span class="motor-state ${available?'ready':''}">${esc(status)}</span>
<a class="motor-photo" href="${href}">${photo}</a>
<h3><a href="${href}">${esc(productTitle(e.displayName||'ДВС '+e.code))}</a></h3>
<div class="motor-location">${esc(e.warehouse||'Склад уточняется')}</div><strong>${price}</strong></div>`
 }
 const spec=(name,value,cls)=>`<div><dt>${name}</dt><dd class="${cls}">${esc(value||'По запросу')}</dd></div>`
 const specs=gear?[
  spec('Тип КПП',e?.summarySpec,'gear-type'),
  spec('Привод',e?.offerDrive||e?.drives,'gear-drive'),
  spec('Двигатель',e?.offerEngine||e?.enginesLabel,'gear-engine'),
  spec('Пробег',e?.mileage,e?.mileage?'mileage':'gear-mileage')
 ]:[
  spec('Объём / тип',e?.volume,'volume'),
  spec('Пробег',e?.mileage,'mileage'),
  spec('Страна вывоза',e?.origin,'origin'),
  spec('Компрессия',e?.compression?.length?e.compression.join(' / ')+' бар':'','compression')
 ]
 return `<article class="glass-card motor-tile${gear?' gear-tile':''}">
 <div class="motor-top"><span class="motor-id">${e?'Арт. '+esc(e.sku||e.id):''}</span><span class="motor-state ${available?'ready':''}">${esc(status)}</span></div>
 <a class="motor-photo" href="${href}">${photo}</a>
 <div class="make">${esc(e?.brand||'')}</div>
 <h3><a href="${href}">${e?esc(productTitle(e.displayName||'ДВС '+e.code)):''}</a></h3>
 <p class="motor-models">${esc(e?.models||'')}</p>
 <dl class="motor-specs">
 ${specs.join('\n ')}
 </dl>
 <div class="motor-footer">
 <div><div class="motor-location">${esc(e?.warehouse||'Склад уточняется')}</div><strong>${price}</strong></div>
 <div class="motor-actions"><a class="more" href="${href}">Подробнее</a><button type="button" data-item="${data}" onclick="openCallbackModal('Запрос ${gear?'КПП':'ДВС'} '+this.dataset.item)">${gear?'Запросить КПП':e?.price>0?'Запросить двигатель':'Запросить цену'}</button></div>
 </div></article>`
 }

 const templates=(p,scope)=>`<template id="${gear?'kppCard':'dvsCard'}">`+card(null,p)+'</template>'+products.filter(e=>(!scope||scope.has(e.url))&&!e.tile&&(e.hasOffer||e.gallery.length||e.status!=='Уточнить наличие'||e.mileage||e.origin||e.warehouse||e.compression?.length)).map(e=>'<template id="item-'+e.id+'">'+card(e,p)+'</template>').join('')
 console.log(stock.length,'items',stock.filter(e=>e.files.length).length,'matched',stock.filter(e=>e.thumbnail).length,'images')
 return {stock,products,byUrl,templates}
}
module.exports=build
