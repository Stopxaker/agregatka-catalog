module.exports=({db,vehicleIndex,engineRows,gearRows,byUrl,page,box,esc,save,catalog})=>{
const anchor=(url,t)=>`<a href="${url}">${esc(t)}</a>`
const shell=(t,b)=>`<main class="guide-index ${box}">${anchor('../dvigateli/index.html#catalog','← Каталог двигателей')}<h1 class="text-3xl font-bold my-6">${esc(t)}</h1>${b}</main>`
const {linkParams}=require('./guide-links.cjs')
const {generationId}=require('./vehicle-index.cjs')
const refs=db.vehicles
save('assets/vehicles/index.json',JSON.stringify(refs.map(({name,file})=>({name,file}))))
const linkTo=b=>anchor(b.file.replace('.json','.html'),b.name)
page('spravochnik/index.html','Поиск по автомобилю — двигатели и КПП','Модели, поколения и модификации автомобилей. Поиск двигателей и КПП по марке, модели и маркировке.', '<main>'+catalog(false,'',false,true)+'<details class="guide-index '+box+'"><summary>Все марки автомобилей</summary><div class="guide-links guide-makes">'+refs.map(linkTo).join('')+'</div></details></main>',{search:true})
for(const [i,{name,file,data}] of refs.entries()){
 save('assets/vehicles/'+file,JSON.stringify(data))
 const [make,,models]=vehicleIndex[i]
 const cars=typeof data[0]==='string'?[data]:data
 const grouped=Map.groupBy(cars,r=>r[0])
 const browse=(model='')=>'../dvigateli/index.html?make='+encodeURIComponent(make)+(model?'&amp;model='+encodeURIComponent(model):'')+'#catalog'
 let body='<nav class="guide-links" aria-label="Каталог">'+anchor('index.html','Все марки')+anchor(browse(),'Товары '+name)+'</nav><div class="guide-models">'
 let variantCount=0
 for(const [model,,engineIds,gearIds] of models){
 const list=grouped.get(model)
 const matches=new Map(engineIds.map(i=>engineRows[i]).map(r=>[r[4].split('#')[0],r]))
 const boxes=gearIds.map(i=>gearRows[i])
 body+=`<details class="guide-model"><summary class="font-bold cursor-pointer">${esc(model)}</summary>`
 body+='<div class="guide-links">'+anchor(browse(model),'Открыть в каталоге')
 if(matches.size||boxes.length)body+='<p>Агрегаты для разных поколений модели. Перед заказом сверьте модификацию и привод по VIN.</p>'
 body+='</div>'
 if(matches.size)body+='<div class="guide-links"><strong>Двигатели</strong>'+[...matches.values()].map(r=>anchor('../dvigateli/'+r[4],r[2]+(r[3]?.match(/^(MP|DV)-/)?' · '+byUrl.get(r[4].split('#')[0]).sku:''))).join('')+'</div>'
 if(boxes.length)body+='<div class="guide-links"><strong>КПП</strong>'+
  [...new Set(boxes.map(r=>anchor('../kpp/'+r[4]+'#fit-title',[r[2],r[1],r[5],r[6]].join(' · '))))].join('')+'</div>'
 body+='<h2>Поколения и модификации</h2><div class="guide-generations">'
 for(const [gen,variants] of Map.groupBy(list,r=>r[1])){
 const id=generationId(file,model,gen)
 body+=`<details id="${id}"><summary>${esc(gen||'Модификации')}</summary>`
 for(const v of new Set(variants.map(r=>r[2]).filter(Boolean))){
  // Keep the original variant in the lead. Only separate an explicit drive label for comparison.
  const drive=v.match(/ (FWD|AWD|RWD|4WD)(?=$| \(\d+ (?:HP|PS|kW)\)$)/)
  const spec=drive?esc(v.replace(drive[0],''))+' <b>'+drive[1]+'</b>':esc(v)
  const row='v'+(++variantCount)
  body+=`<p><span id="${row}">${spec}</span><a aria-describedby="${row}" href="../index.html#${linkParams(make,model,gen,v,id)}">Подобрать по VIN</a></p>`
 }
 body+='</details>'
 }
 body+='</div></details>'
 }
 body+='</div><p class="mt-6">Справочник моделей · <a href="https://github.com/gor3a/vehicle-makes-models">vehicle-makes-models</a>, autoevolution.com · <a href="../assets/vehicles/LICENSE-DATA.txt">ODbL 1.0</a> · <a href="../assets/vehicles/index.json">JSON</a></p>'
 page('spravochnik/'+file.replace('.json','.html'),name+' — модели и двигатели',name+' · поколения и модификации',shell(name,body))
}
}
