module.exports=({db,stock,rows,page,box,link,btn,esc,save})=>{
const media=require('./media.json')
const makes=[...new Set(rows.map(r=>r[0]).concat(stock.flatMap(e=>e.makes)))].sort((a,b)=>b.length-a.length)
const variants={
 'Discovery 3 / 4':['Discovery 3','Discovery 4'],
 'E-Class W212/W213':['E-Class W212','E-Class W213'],
 '320i/328i F30':['320i F30','328i F30'],
 'RAV4 XA20/XA30':['RAV4 XA20','RAV4 XA30'],
 'Camry XV30/XV40':['Camry XV30','Camry XV40'],
 'Passat B6 и B7':['Passat B6','Passat B7'],
 'Passat B7 и Passat CC':['Passat B7','Passat CC'],
 'X-Trail T30 и T31':['X-Trail T30','X-Trail T31'],
 '3 BK и BL':['3 BK','3 BL']
}
const fitments=stock.flatMap(e=>{
 let b=e.makes[0]
 return e.models.split(/[,;]/).flatMap(raw=>{
 const m=raw.trim().replace(/^Volkswagen /,'VW ')
 b=makes.find(make=>m.startsWith(make+' '))||(m==='Carnival'?'Kia':b)
 const model=m.startsWith(b+' ')?m.slice(b.length+1):m
 return (variants[model]||[model]).map(name=>[b,name,e.code,e.id,e.url])
 })
})
require('fs').appendFileSync('assets/js/dvs-data.js','window.dvsFitments='+JSON.stringify(fitments)+';')
const anchor=(url,t)=>`<a class="${link}" href="${url}">${esc(t)}</a>`
const shell=(t,b)=>`<main class="${box}">${anchor('../dvigateli/index.html#catalog','← Каталог двигателей')}<h1 class="text-3xl font-bold my-6">${esc(t)}</h1>${b}</main>`
for(const e of stock){
 const title='Двигатель '+e.code+' · '+e.brand
 const price=e.price?e.price.toLocaleString('ru')+' ₽':'Цена по запросу'
 const specs={'Артикул':e.id,'Объём':e.volume,'Топливо':e.fuel,'Пробег':e.mileage,'Страна вывоза':e.origin,'Склад':e.warehouse,'Компрессия':e.compression?.length?e.compression.join(' / ')+' бар':'Уточняется','Эндоскопия':e.endoscopy,'Комплектация':e.completeness,'Документы и гарантия':e.docs}
 const photos=(e.photos||[]).map((f,i)=>{
 const a=media[f]
 return `<a href="../${a.exact||f}"><img width="${a.width}" height="${a.height}" loading="${i?'lazy':'eager'}" class="w-full rounded-xl" src="../${a.webp}" alt="${esc(e.code)} · фото ${i+1}"></a>`
 }).join('')
 const info=e.files.map(f=>{
 const entries=rows.filter(r=>r[4]===f)
 const make=entries[0][0]
 const models=[...new Set(entries.map(r=>r[1]))]
 return `<a class="fit-row" href="${f}" aria-label="Все модели и поколения ${esc(make)} с двигателем ${esc(e.code)}"><span><b>${esc(make)}</b><span class="fit-models">${models.map(m=>'<span>'+esc(m)+'</span>').join('')}</span></span><span class="fit-more">Подробнее <span aria-hidden="true">→</span></span></a>`
 }).join('')
 const fit=`<section class="fit-panel" aria-labelledby="fit-title"><h2 id="fit-title">Применяемость двигателя ${esc(e.code)}</h2>
 <p class="fit-label">Модели из описания товара</p><p class="fit-listed">${esc(e.models)}</p>
 ${info?'<p class="fit-label">Справочно · совпадение кода не гарантирует совместимость</p>'+info:''}
 <div class="fit-foot"><p>У одного кода ДВС бывают разные комплектации. Перед заказом сверим двигатель с вашим автомобилем.</p><button type="button" data-item="${esc(e.code+' ('+e.id+')')}" onclick="openCallbackModal('Проверка по VIN — '+this.dataset.item)">Проверить по VIN</button></div></section>`
 const details=Object.entries(specs).filter(([,v])=>v).map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')
 const content=`<div class="product-info"><div class="price-line"><strong>${price}</strong><span>${esc(e.status)}</span></div>
 <button class="${btn}" data-item="${esc(e.code+' ('+e.id+')')}" onclick="openCallbackModal('Запрос ДВС '+this.dataset.item)">Запросить двигатель</button></div>
 <div class="product-layout">${photos?'<div class="product-gallery">'+photos+'</div>':''}${fit}<section class="product-spec"><h2>Характеристики и проверка</h2><dl>${details}</dl></section></div>`
 page('dvigateli/'+e.url,title,title+' · '+price+' · '+e.status+' · '+e.id,shell(title,content))
}
const byBrand=Map.groupBy([...rows,...fitments],r=>r[0])
const refs=db.vehicles
save('assets/vehicles/index.json',JSON.stringify(refs.map(({name,file})=>({name,file}))))
const linkTo=b=>anchor(b.file.replace('.json','.html'),b.name)
page('spravochnik/index.html','Справочник автомобилей','Модели и поколения автомобилей',shell('Справочник автомобилей','<div class="flex flex-wrap gap-5">'+refs.map(linkTo).join('')+'</div>'))
let id=0
for(const {name,file,data} of refs){
 save('assets/vehicles/'+file,JSON.stringify(data))
 const make=({Volkswagen:'VW','Škoda':'Skoda',Citroen:'Citroën'})[name]||name
 const cars=typeof data[0]==='string'?[data]:data
 const index=byBrand.get(make)||[]
 let body=anchor('index.html','Все марки')
 for(const [model,list] of Map.groupBy(cars,r=>r[0])){
 const m=model.toLowerCase()
 const matches=index.filter(r=>r[1].toLowerCase()===m||r[1].toLowerCase().startsWith(m+' '))
 body+=`<details class="border-b py-3"><summary class="font-bold cursor-pointer">${esc(model)}</summary>`
 if(matches.length)body+='<p>По модели, проверьте поколение и VIN</p><div class="flex gap-3 flex-wrap">'+[...new Set(matches.map(r=>anchor('../dvigateli/'+r[4],r[2]+(r[3]?.match(/^(MP|DV)-/)?' · '+r[3]:''))))].join('')+'</div>'
 for(const [gen,variants] of Map.groupBy(list,r=>r[1])){
 body+=`<details id="g-${id++}" class="p-3"><summary>${esc(gen||'Модификации')}</summary>`
 for(const v of new Set(variants.map(r=>r[2]).filter(Boolean)))body+='<p>'+esc(v)+' · '+anchor('../index.html#engine-request='+encodeURIComponent([make,model,gen,v].join(' ')),'Подобрать по VIN')+'</p>'
 body+='</details>'
 }
 body+='</details>'
 }
 body+='<p class="mt-6">Справочник моделей · <a href="https://github.com/gor3a/vehicle-makes-models">vehicle-makes-models</a>, autoevolution.com · <a href="../assets/vehicles/LICENSE-DATA.txt">ODbL 1.0</a> · <a href="../assets/vehicles/index.json">JSON</a></p><script>const target=document.getElementById(location.hash.slice(1));if(target?.matches("details")){target.parentElement.open=true;target.open=true;target.scrollIntoView()}</script>'
 page('spravochnik/'+file.replace('.json','.html'),name+' — модели и двигатели',name+' · поколения и модификации',shell(name,body))
}
}
