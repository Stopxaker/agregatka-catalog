const fs=require('fs')
const items=require('./catalog.json').products.filter(e=>e.type!=='transmission')
const norm=x=>x.toLowerCase().replace(/[^a-z0-9]/g,'')
function build(groups,esc){
 const stock=items.map(e=>{
 const makes=e.brand.replace('VAG (','').replace(')','').split(' / ')
 const files=[...groups].filter(([,[[b,,c]]])=>makes.includes(b)&&norm(c)===norm(e.code.replace(/ Euro 4$/,''))).map(([f])=>f)
 const url=e.id.toLowerCase()+'.html'
 if(!/^[a-z0-9-]+\.html$/.test(url))throw Error(url)
 return {...e,makes,files,url}
 })
 function picture(e,p){
 const a=require('./media.json')['small:'+e.thumbnail],root=p?'':'../'
 return '<picture>'+(a.avif?'<source type="image/avif" srcset="'+root+a.avif+'">':'')+'<img width="'+a.width+'" height="'+a.height+'" src="'+root+a.webp+'" alt="Двигатель '+esc(e.code)+'" loading="lazy" class="h-52 w-full object-contain object-center sm:h-60"></picture>'
 }
 function card(e,p=''){
 const href=e?p+e.url:'#',status=e?.status||'Уточнить наличие'
 const available=status==='В наличии'
 const price=e?.price>0?e.price.toLocaleString('ru')+' ₽':'Цена по запросу'
 const data=e?esc(e.code+' ('+e.id+')'):''
 const photo=e?.thumbnail?picture(e,p):`<span class="motor-placeholder"><svg viewBox="0 0 64 52" width="64" height="52" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M9 20h9l6-8h29v26l-9 8H23l-6-7H9zM2 21v17M2 29h7M53 24h8m0-8v22M36 12V5M25 5h22"/><path d="M34 17l-7 13 7 1-2 10 8-14-7-1z" fill="currentColor" stroke="none"/></svg>Фото по запросу</span>`
 const spec=(name,value,cls)=>`<div><dt>${name}</dt><dd class="${cls}">${esc(value||'По запросу')}</dd></div>`
 return `<article class="glass-card motor-tile">
 <div class="motor-top"><span class="motor-id">${e?'Арт. '+esc(e.id):''}</span><span class="motor-state ${available?'ready':''}">${esc(status)}</span></div>
 <a class="motor-photo" href="${href}">${photo}</a>
 <div class="make">${esc(e?.brand||'')}</div>
 <h3><a href="${href}">${e?'ДВС '+esc(e.code):''}</a></h3>
 <p class="motor-models">${esc(e?.models||'')}</p>
 <dl class="motor-specs">
 ${spec('Объём / тип',e?.volume,'volume')}
 ${spec('Пробег',e?.mileage,'mileage')}
 ${spec('Страна ввоза',e?.origin,'origin')}
 ${spec('Компрессия',e?.compression?.length?e.compression.join(' / ')+' бар':'','compression')}
 </dl>
 <div class="motor-footer">
 <div><div class="motor-location">${esc(e?.warehouse||'Склад уточняется')}</div><strong>${price}</strong></div>
 <div class="motor-actions"><a class="more" href="${href}">Фото и детали</a><button type="button" data-item="${data}" onclick="openCallbackModal('Запрос ДВС '+this.dataset.item)">Заказать</button></div>
 </div></article>`
 }

 const templates=p=>'<template id="dvsCard">'+card(null,p)+'</template>'+stock.map(e=>'<template id="item-'+e.id+'">'+card(e,p)+'</template>').join('')
 const offers=f=>stock.filter(e=>e.files.includes(f)).map(e=>'<section class="my-6 max-w-xl"><h2 class="text-xl font-bold mb-4">Предложение по коду · проверьте совместимость по VIN</h2>'+card(e)+'</section>').join('')
 console.log(stock.length,'items',stock.filter(e=>e.files.length).length,'matched',stock.filter(e=>e.thumbnail).length,'images')
 return {stock,templates,offers}
}
module.exports=build
