module.exports=({db,vehicleIndex,engineRows,gearRows,byUrl,page,box,esc,save,catalog})=>{
const anchor=(url,t)=>`<a href="${url}">${esc(t)}</a>`
const shell=(t,b)=>`<main class="guide-index ${box}">${anchor('../dvigateli/index.html#catalog','← Каталог двигателей')}<h1 class="text-3xl font-bold my-6">${esc(t)}</h1>${b}</main>`
const {linkParams}=require('./guide-links.cjs')
const {generationId}=require('./vehicle-index.cjs')
const refs=db.vehicles
save('assets/vehicles/index.json',JSON.stringify(refs.map(({name,file})=>({name,file}))))
const linkTo=b=>anchor(b.file.replace('.json','.html'),b.name)
page('spravochnik/index.html','Поиск по автомобилю — двигатели и КПП','Модели, поколения и модификации автомобилей. Поиск двигателей и КПП по марке, модели и маркировке.', '<main>'+catalog(false,'',false,true)+'<details class="guide-index '+box+'"><summary>Все марки автомобилей</summary><div class="flex flex-wrap gap-5">'+refs.map(linkTo).join('')+'</div></details></main>',{search:true})
for(const [i,{name,file,data}] of refs.entries()){
 save('assets/vehicles/'+file,JSON.stringify(data))
 const [make,,models]=vehicleIndex[i]
 const cars=typeof data[0]==='string'?[data]:data
 const grouped=Map.groupBy(cars,r=>r[0])
 const browse=(model='')=>'../dvigateli/index.html?make='+encodeURIComponent(make)+(model?'&amp;model='+encodeURIComponent(model):'')+'#catalog'
 let body=anchor('index.html','Все марки')+' · '+anchor(browse(),'Открыть товары марки')
 for(const [model,,engineIds,gearIds] of models){
 const list=grouped.get(model)
 const matches=new Map(engineIds.map(i=>engineRows[i]).map(r=>[r[4].split('#')[0],r]))
 const boxes=gearIds.map(i=>gearRows[i])
 body+=`<details class="border-b py-3"><summary class="font-bold cursor-pointer">${esc(model)}</summary>`+anchor(browse(model),'Открыть в каталоге')
 if(matches.size)body+='<p>По модели, проверьте поколение и VIN</p><div class="flex gap-3 flex-wrap">'+[...matches.values()].map(r=>anchor('../dvigateli/'+r[4],r[2]+(r[3]?.match(/^(MP|DV)-/)?' · '+byUrl.get(r[4].split('#')[0]).sku:''))).join('')+'</div>'
 if(boxes.length)body+='<p>КПП по модели. Сверьте поколение, двигатель и привод по VIN.</p><div class="flex gap-3 flex-wrap">'+
  [...new Set(boxes.map(r=>anchor('../kpp/'+r[4]+'#fit-title',[r[2],r[1],r[5],r[6]].join(' · '))))].join(' ')+'</div>'
 for(const [gen,variants] of Map.groupBy(list,r=>r[1])){
 body+=`<details id="${generationId(file,model,gen)}" class="p-3"><summary>${esc(gen||'Модификации')}</summary>`
 for(const v of new Set(variants.map(r=>r[2]).filter(Boolean)))body+='<p>'+esc(v)+' · '+anchor('../index.html#'+linkParams(make,model,gen,v,generationId(file,model,gen)),'Подобрать по VIN')+'</p>'
 body+='</details>'
 }
 body+='</details>'
 }
 body+='<p class="mt-6">Справочник моделей · <a href="https://github.com/gor3a/vehicle-makes-models">vehicle-makes-models</a>, autoevolution.com · <a href="../assets/vehicles/LICENSE-DATA.txt">ODbL 1.0</a> · <a href="../assets/vehicles/index.json">JSON</a></p><script>const target=document.getElementById(location.hash.slice(1));if(target?.matches("details")){target.parentElement.open=true;target.open=true;target.scrollIntoView()}</script>'
 page('spravochnik/'+file.replace('.json','.html'),name+' — модели и двигатели',name+' · поколения и модификации',shell(name,body))
}
}
