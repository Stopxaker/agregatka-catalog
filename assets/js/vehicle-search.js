// The same fitment rows drive both product search and model selection. A guide
// year is a description, never evidence that a specific part fits that year.
function createVehicleSearch({index,engines,gears,families,currentMake,gearOnly,key,terms,withoutBuy,labelMake,mazdaQuery}){
 const cars=[],byRow=new Map(),makesFor=new Map(),labels=new Map(),applications=new Map(),rawModels=new Map()
 const add=(map,value,item)=>{
  if(!map.has(value))map.set(value,new Set())
  map.get(value).add(item)
 }
 const normal=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 for(const [make,group] of families)for(const model of group.keys()){
  labels.set(make+'|'+normal(model),model)
  add(makesFor,model,make)
 }
 for(const [make,file,models] of index){
  if(currentMake&&make!==currentMake)continue
  if(!families.has(make))families.set(make,new Map())
  const group=families.get(make)
  for(const [raw,gens,engineIds,gearIds] of models){
   // The guide spells Mercedes-Benz as MERCEDES BENZ. Keep raw for old links.
   const prefix=raw.slice(0,make.length)
   const clean=raw[make.length]===' '&&normal(prefix).replaceAll('-',' ')===normal(make).replaceAll('-',' ')?raw.slice(make.length+1):raw
   const model=labels.get(make+'|'+normal(clean))||clean
   const inputs=(gearOnly?[]:engineIds.map(i=>engines[i])).concat(gearIds.map(i=>gears[i]))
   // A body code can cover several versions (Golf VIII and Golf R).
   // Keep the exact rows chosen by the model rules, including empty sets.
   rawModels.set(make+'|'+raw,model)
   const id=make+'|'+model
   if(!applications.has(id)){
    applications.set(id,new Set())
    group.set(model,new Set())
   }
   for(const row of inputs){
    applications.get(id).add(row)
    group.get(model).add(row[1])
   }
   add(makesFor,model,make)
   const name=labelMake(make)+' '+model
   const keys=[key(make),key(model),...model.split(/[ /]+/).map(key)]
   const car={make,model,raw,gens,name,file,keys}
   cars.push(car)
   for(const row of inputs)add(byRow,row,car)
  }
 }
 const collator=new Intl.Collator('ru',{numeric:true,sensitivity:'base'})
 cars.sort((a,b)=>collator.compare(a.model,b.model)||collator.compare(a.make,b.make))
 function find({text,make,name,gen,rows,restricted}){
  if(!make&&!name&&!text&&!gen)return []
  // A product query already identifies the item. Switching to a suggested
  // vehicle would unnecessarily discard that query.
  if(!name&&text&&rows.length&&rows.every(r=>r[4].split('#')[0]===rows[0][4].split('#')[0]))return []
  const found=new Set()
  for(const row of rows)for(const car of byRow.get(row)||[])found.add(car)
  const words=terms(withoutBuy(text))
  const mazda=mazdaQuery(words,make)
  const requireMatch=gen||restricted||text&&!words.length
  const exact=[],other=[]
  const selected=name&&[...(makesFor.get(name)||[])].some(b=>(!make||make===b)&&applications.has(b+'|'+name))
  for(const car of cars){
   if(make&&make!==car.make)continue
   if(mazda&&(car.make!=='Mazda'||car.model!==mazda))continue
   const linked=found.has(car)
   if(name&&name!==car.model&&(selected||!linked))continue
   if(!linked){
    if(requireMatch)continue
    if(!words.every(group=>group.some(w=>car.keys.some(k=>k.startsWith(w))||
       (/^(19|20)\d{2}$/.test(w)&&car.gens.some(([g])=>g?.includes(w))))))continue
   }
   const direct=name===car.model||words.some(([w])=>w===car.keys[1])
   ;(direct?exact:other).push(car)
  }
  return exact.concat(other)
 }
 function includes(row,model){
  return applications.get(row[0]+'|'+model)?.has(row)
 }
 const resolve=(make,raw)=>rawModels.get(make+'|'+raw)||raw
 return {find,makesFor,includes,resolve}
}

function bindVehicleResults({root,onChoose,base,gearOnly}){
 const cache=new Map()
 let offline
 function vehicleFile(file){
  // Browsers restrict fetch(file:). Only a local archive uses the bundled data.
  if(globalThis.location?.protocol!=='file:')return fetch(base+'assets/vehicles/'+file).then(res=>{
   if(!res.ok)throw Error('Missing vehicle data')
   return res.json()
  })
  if(!offline)offline=new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src=base+'assets/vehicles/offline.js'
   script.onload=()=>resolve(window.localVehicleData)
   script.onerror=()=>{offline=null;reject(Error('Missing local vehicle data'))}
   document.head.append(script)
  })
  return offline.then(rows=>rows[file])
 }
 function load(file){
  if(!cache.has(file)){
   const pending=vehicleFile(file).then(data=>typeof data[0]==='string'?[data]:data)
   cache.set(file,pending)
   pending.catch(()=>cache.delete(file))
  }
  return cache.get(file)
 }
 function element(tag,text,cls){
  const node=document.createElement(tag)
  if(text)node.textContent=text
  if(cls)node.className=cls
  if(tag==='button')node.type='button'
  return node
 }
 function field(parent,title){
  const label=element('label',title),select=element('select')
  label.append(select);parent.append(label)
  return select
 }
 function details(car,year){
  const box=element('details',null,'car-detail')
  const summary=element('summary',car.name)
  summary.append(element('span','Поколения и модификации'))
  box.append(summary)
  const setup=()=>{
   if(!box.open||box.childElementCount>1)return
   const body=element('div',null,'car-fields')
   box.append(body)
   const generation=field(body,'Поколение и год')
   for(const [gen,id] of car.gens)generation.add(new Option(gen||car.model,id))
   const match=year&&car.gens.find(([g])=>g?.includes(year))
   if(match)generation.value=match[1]
   const variant=field(body,'Модификация')
   const choose=element('button','Подобрать по VIN','car-vin')
   body.append(choose)
   const foot=element('div',null,'car-note')
   const original=element('a','Таблица модификаций')
   foot.append(element('span','Совместимость конкретного агрегата проверим по VIN.'),original)
   box.append(foot)
   function update(){
    const [gen,id]=car.gens.find(([,value])=>value===generation.value)
    original.href=base+'spravochnik/'+car.file.replace('.json','.html')+'#'+id
    variant.disabled=true
    variant.replaceChildren(new Option('Загрузка…',''))
    load(car.file).then(rows=>{
     if(generation.value!==id||!box.isConnected)return
     const values=new Set(rows.filter(r=>r[0]===car.raw&&r[1]===gen&&r[2]).map(r=>r[2]))
     variant.replaceChildren(new Option('Уточнить по VIN',''))
     for(const value of values)variant.add(new Option(value,value))
     variant.disabled=!values.size
    }).catch(()=>{
     if(generation.value===id)variant.replaceChildren(new Option('Уточнить по VIN',''))
    })
   }
   generation.onchange=update
   update()
   choose.onclick=()=>window.openCallbackModal(gearOnly||document.getElementById('productGear').checked?'Подбор КПП по VIN':'Подбор по VIN',{
    selection:car.name,generation:generation.value,variant:[generation.selectedOptions[0].textContent,variant.value].filter(Boolean).join(' · ').slice(0,240)
   },'catalog')
  }
  box.ontoggle=setup
  return box
 }
 let signature=''
 return (cars,state)=>{
  const {name,make,text,total}=state
  const single=cars.length===1?cars[0]:null
  const mazda=single?.make==='Mazda'&&['3','Axela'].includes(single.model)
  const variants=mazda?new Set(state.rows.map(r=>r[1])):null
  const chassis=mazda?(state.gen||(variants.size===1?[...variants][0]:'')):''
  const id=JSON.stringify([make,name,chassis,!total,text.match(/\b(?:19|20)\d{2}\b/)?.[0],cars.map(c=>[c.file,c.model])])
  if(signature===id)return
  signature=id
  root.replaceChildren()
  root.hidden=!cars.length
  if(!cars.length)return
  const year=text.match(/\b(?:19|20)\d{2}\b/)?.[0]
  if(single){
   let car=single
   // A selected chassis must not open the first, unrelated year in the
   // guide. Only show variants that belong to this exact generation.
   if(chassis){
    const gens=car.gens.filter(([g])=>g===chassis)
    if(!gens.length){root.hidden=true;return}
    car={...car,gens}
   }
   const box=details(car,year)
   root.append(box)
   if(!total||year)box.open=true
   return
  }
  const options=element('div',null,'car-choices')
  options.append(element('strong','Уточните модель'))
  const more=element('button',null,'car-more')
  let count=0
  function next(){
   more.remove()
   for(const car of cars.slice(count,count+(count?12:4))){
    const pick=element('button',car.name)
    pick.onclick=()=>onChoose(car)
    options.append(pick)
    count++
   }
   if(count<cars.length){
    more.textContent='Ещё '+(cars.length-count)
    options.append(more)
   }
  }
  more.onclick=next
  next()
  root.append(options)
 }
}
if(typeof module!=='undefined')module.exports=createVehicleSearch
else window.vehicleSearch={createVehicleSearch,bindVehicleResults}
