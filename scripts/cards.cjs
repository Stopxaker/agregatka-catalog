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
 const real=!!e,available=e?.status==='В наличии',href=e?p+e.url:'#'
 const spec=(label,value,cls,style='text-slate-700 font-semibold')=>`<div><span class="text-slate-600 block">${label}</span><span class="${style} ${cls}">${esc(value||'По запросу')}</span></div>`
 return `<article class="glass-card min-w-0 rounded-3xl p-4 sm:p-6 flex flex-col justify-between hover:border-[#93C5FD] transition duration-300 group">
<div><div class="flex items-center justify-between gap-2 mb-4">
<span class="text-xs font-mono text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">${real?'Арт. '+esc(e.id):'Каталог ДВС'}</span>
<span class="text-xs font-semibold px-3 py-1 rounded-full border ${available?'bg-emerald-500/15 text-emerald-700 border-emerald-500/30':'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'}">${real?(available?'● ':'◷ ')+esc(e.status):'Наличие по запросу'}</span></div>
${e?.thumbnail?`<a href="${href}" class="mb-5 block w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">${picture(e,p)}</a>`:''}
<div class="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] make">${esc(e?.brand||'')}</div>
<h3 class="text-xl sm:text-2xl font-black text-[#142338] group-hover:text-[#1D4ED8] transition"><a href="${href}">${real?'ДВС '+esc(e.code):''}</a></h3>
<p class="text-sm text-slate-700 mt-1 line-clamp-2">${esc(e?.models||'')}</p>
<div class="grid grid-cols-2 gap-2.5 my-5 p-3.5 rounded-2xl bg-white/70 border border-slate-200 text-xs">
${spec('Объём / тип',e?.volume,'volume')}${spec('Пробег',e?.mileage,'',real?'text-emerald-700 font-bold':'text-slate-700')}
${spec('Страна ввоза',e?.origin,'')}${spec('Компрессия',e?.compression?.length?e.compression.join(' / ')+' бар':'','','text-[#1D4ED8] font-bold')}</div></div>
<div class="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
<div><div class="text-[11px] text-slate-600">${esc(e?.warehouse||'Подбор по VIN')}</div><div class="text-xl font-black text-[#142338]">${typeof e?.price==='number'?e.price.toLocaleString('ru')+' ₽':'Цена по запросу'}</div></div>
<div class="flex gap-2 text-xs font-semibold"><a class="more px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700" href="${href}">${e?.photos?.length?'Фото и детали':'Подробнее'}</a><button class="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-extrabold" ${real?'data-item="'+esc(e.code+' ('+e.id+')')+'" onclick="openCallbackModal(\'Запрос ДВС \'+this.dataset.item)"':''}>${real?'Заказать':'Уточнить'}</button></div></div></article>`
 }
 const templates=p=>'<template id="dvsCard">'+card(null,p)+'</template>'+stock.map(e=>'<template id="item-'+e.id+'">'+card(e,p)+'</template>').join('')
 const offers=f=>stock.filter(e=>e.files.includes(f)).map(e=>'<section class="my-6 max-w-xl"><h2 class="text-xl font-bold mb-4">Предложение по коду · проверьте совместимость по VIN</h2>'+card(e)+'</section>').join('')
 console.log(stock.length,'items',stock.filter(e=>e.files.length).length,'matched',stock.filter(e=>e.thumbnail).length,'images')
 return {stock,templates,offers}
}
module.exports=build
