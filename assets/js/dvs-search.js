const aliases={'мерседес':'mercedes','мерседесбенц':'mercedesbenz','фольцваген':'vw','хёндай':'hyundai','хундай':'hyundai','ситроен':'citroen','субару':'subaru','хонда':'honda','шевроле':'chevrolet','лексус':'lexus','фольц':'vw','пежо':'peugeot','мицубиси':'mitsubishi','вольво':'volvo','лендровер':'landrover','сузуки':'suzuki','тигуан':'tiguan','камри':'camry','астра':'astra','зафира':'zafira','круз':'cruze','лансер':'lancer','королла':'corolla','поло':'polo','октавия':'octavia','гольф':'golf','газель':'gazel','солярис':'solaris','рио':'rio','фабия':'fabia','прадо':'prado','икстреил':'xtrail','рав4':'rav4','ниссан':'nissan','нисан':'nissan','кашкай':'qashqai','кашкаи':'qashqai','икстрейл':'xtrail','хтрейл':'xtrail','тойота':'toyota','тоёта':'toyota','форд':'ford','фокус':'focus','мазда':'mazda','опель':'opel','киа':'kia','хендай':'hyundai','фольксваген':'vw','volkswagen':'vw','шкода':'skoda','бмв':'bmw','ауди':'audi','рено':'renault','митсубиси':'mitsubishi'}

Object.assign(aliases,{infinity:'infiniti',инфинити:'infiniti',
 серена:'serena',дуалис:'dualis',блюберд:'bluebird',блюбирд:'bluebird',блуберд:'bluebird',силфи:'sylphy',сильфи:'sylphy',лафеста:'lafesta',джой:'joy',ланди:'landy',лэнди:'landy',кашкай2:'qashqai2',нв200:'nv200',
 рог:'rogue',роуг:'rogue',кикс:'kicks',альтима:'altima',алтима:'altima',
 альфа:'alfa',ромео:'romeo',альфаромео:'alfaromeo',купра:'cupra',дачия:'dacia',фиат:'fiat',лянча:'lancia',ланча:'lancia',мини:'mini',порше:'porsche',сеат:'seat',смарт:'smart',инфинити:'infiniti',ягуар:'jaguar',хенде:'hyundai',хундай:'hyundai',киа:'kia',кия:'kia',шкода:'skoda',фолькс:'vw',фв:'vw',мерс:'mercedes',мицубиши:'mitsubishi',митсубиши:'mitsubishi',бенц:'benz',ленд:'land',ровер:'rover',
 трейл:'trail',икс:'x',хтреил:'xtrail',хтрейл:'xtrail',сентра:'sentra',жук:'juke',джук:'juke',тида:'tiida',тиида:'tiida',мурано:'murano',ноут:'note',альмера:'almera',алмера:'almera',тино:'tino',примера:'primera',примьера:'primera',теана:'teana',патфайндер:'pathfinder',авенсис:'avensis',аурис:'auris',рав:'rav',рав4:'rav4',пассат:'passat',туарег:'touareg',суперб:'superb',йети:'yeti',транзит:'transit',мондео:'mondeo',фиеста:'fiesta',куга:'kuga',инсигния:'insignia',корса:'corsa',авео:'aveo',аутлендер:'outlander',асх:'asx',соренто:'sorento',старекс:'starex',гранд:'grand',портер:'porter',бонго:'bongo',либеро:'libero',евро:'euro',евро3:'euro3',евро4:'euro4',евро5:'euro5',евро6:'euro6',porter2:'porterii',портер2:'porterii',bongo3:'bongoiii',бонго3:'bongoiii',спортейдж:'sportage',сид:'ceed',санта:'santa',фе:'fe',сантафе:'santafe',карнивал:'carnival',спектра:'spectra',каренс:'carens',карэнс:'carens',шума:'shuma',сефия:'sephia',сефиа:'sephia',ментор:'mentor',с6д:'s6d',с6d:'s6d',туссан:'tucson',логан:'logan',дастер:'duster',меган:'megane',сценик:'scenic',форестер:'forester',дискавери:'discovery',рендж:'range',спорт:'sport',цивик:'civic',аккорд:'accord'
})
const letters={а:'a',б:'b',в:'b',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'h',о:'o',п:'p',р:'r',с:'c',т:'t',у:'y',ф:'f',х:'x',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'}
function key(s){
 const raw=s.toLowerCase().replace(/ё/g,'е').normalize('NFD').replace(/и\u0306/g,'й').replace(/\p{M}/gu,'').replace(/[^a-zа-я0-9]/g,'')
 return Object.hasOwn(aliases,raw)?aliases[raw]:raw.replace(/[а-я]/g,c=>letters[c]??c)
}
const prefixes=new Map()
for(const [name,value] of Object.entries(aliases))for(let i=2;i<name.length;i++){
 const part=name.slice(0,i)
 if(!prefixes.has(part))prefixes.set(part,new Set())
 prefixes.get(part).add(value)
}
function terms(q){
 return q.toLowerCase().replace(/(евро|euro)\s+([3-6])(?=\s|$)/g,'$1$2').replace(/ё/g,'е').replace(/\b(?:engine)\b/g,' ').split(/\s+/).filter(t=>!['двс','двигатель','мотор','контрактный'].includes(t)).map(t=>{
 const k=key(t)
 return !k?[]:[k,...(!Object.hasOwn(aliases,t)&&prefixes.has(t)?prefixes.get(t):[])]
 }).filter(a=>a.length)
}
function createSearch(rows){
 const all=rows.map(r=>{
  // A shared page can have another make in its URL. Only match the URL as an article number.
  const slug=r[4]?.split('#')[0]
  const sku=slug?.endsWith('.html')?'dvs'+key(slug.slice(0,-5).replace(/^dvs-/,'')):''
  const text=[...r.slice(0,4),r[5]||''].map(key).join(' ')+(sku?' dvs'+key(r[0]+r[2]):'')
  return {r,code:key(r[2]),text,sku}
 })
 const byBrand=new Map()
 for(const a of all){if(!byBrand.has(a.r[0]))byBrand.set(a.r[0],[]);byBrand.get(a.r[0]).push(a)}
 let last,found
 return (q='',brand='',model='',code='')=>{
 const words=terms(q),c=key(code)
 const narrow=last&&brand===last.brand&&model===last.model&&c.startsWith(last.c)&&last.words.every((group,i)=>words[i]?.every(w=>group.some(old=>w.startsWith(old))))
 const pool=narrow?found:brand?byBrand.get(brand)||[]:all
 found=pool.filter(a=>(!model||a.r[1]===model)&&a.code.includes(c)&&words.every(group=>group.some(w=>a.text.includes(w)||a.sku.startsWith(w))))
 last={brand,model,c,words}
 return found.map(a=>a.r)
 }
}
if(typeof module!=='undefined')module.exports=createSearch
else {
const $=id=>document.getElementById(id), rows=window.dvsRows,hero=$('heroSearchInput'),q=$('filterSearch'),brand=$('filterBrand'),model=$('filterModel'),code=$('filterCode')
const stock=window.dvsStock
const products=new Map(window.dvsProducts.map(p=>[p.url,p]))
const owners=new Map(stock.map(e=>[e.url+'#fit-title',e.url]))
const extra=window.dvsFitments,productRows=new Set(extra)
const currentMake=$('dvsGrid').dataset.make||''
const filterRows=rows.concat(extra).filter(r=>!currentMake||r[0]===currentMake)
const lookup=createSearch(filterRows)
const generation=$('generation'),sort=$('sortDvs'),toggle=$('makeToggle'),makeLinks=$('makeLinks')
const labelMake=name=>name==='VW'?'Volkswagen':name
const makeNames=[...new Set(rows.concat(extra).map(r=>r[0]))].sort((a,b)=>a.localeCompare(b,'ru'))
const prefix=$('dvsGrid').dataset.prefix||''
const makeHref=name=>prefix+'marka-'+name.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.html'
const originalTitle=document.title
const catalogHref=prefix+'index.html#catalog'
const families=new Map()
function familyName(variant){
 const duplicate=variant.match(/^(\S+) \1$/)
 if(duplicate)return duplicate[1]
 if(/ (?:CC|GT|XT|TSI|XL)$/.test(variant))return variant
 return variant.replace(/ (?:[A-Z0-9]{1,6}(?:-FL\d?)?|Mk\d|W463a|E36\/7|B5-GP|VII-IX|NS-II|V-EV|G-Modell|---|[IVX]+ \([^)]+\))$/,'')
}
for(const [make,variant] of filterRows){
 if(!families.has(make))families.set(make,new Map())
 const models=families.get(make)
 const family=familyName(variant)
 if(!models.has(family))models.set(family,new Set())
 models.get(family).add(variant)
}
function variants(make,name){return families.get(make)?.get(name)}
function matches(make,name,gen){
 const set=variants(make,name)
 return r=>gen?r[1]===gen:!name||(set?set.has(r[1]):r[1]===name)
}
window.lookupDvs=(text,make,name,c)=>lookup(text,make,'',c).filter(matches(make,name,generation.value))
function cardsPerPage(){
 return window.innerWidth<620?1:window.innerWidth<930?2:12
}
let pageSize=cardsPerPage()
let list=[],page=0,invalidRange=false
function options(el,arr,title){
 el.replaceChildren(new Option(title,''))
 for(const n of [...new Set(arr)].sort((a,b)=>a.localeCompare(b,'ru',{numeric:true})))el.add(new Option(n,n))
}
function models(){
 const group=families.get(brand.value)
 model.closest('label').firstChild.textContent=group?'Модель':'Модель и поколение'
 options(model,group?[...group.keys()]:filterRows.map(r=>r[1]),'Все модели')
}
function generations(){
 const set=variants(brand.value,model.value)
 const values=set?[...set].filter(v=>v!==model.value&&v!==model.value+' '+model.value&&!v.endsWith(' ---')):[]
 options(generation,values,'Все поколения')
 $('generationField').hidden=!values.length
}
function link(text,href,action){
 const a=document.createElement('a')
 a.textContent=text
 a.href=href
 if(action)a.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
  e.preventDefault()
  action()
 }
 return a
}
function select(make,name='',gen=''){
 if(currentMake&&make!==currentMake){
  location.assign(make?makeHref(make)+'#catalog':catalogHref)
  return
 }
 brand.value=make
 models()
 model.value=name
 generations()
 generation.value=gen
 renderPicker()
 search('push')
}
function renderPicker(){
 const make=brand.value,name=model.value,gen=generation.value
 const chooseModel=make&&!name
 const nav=toggle.closest('nav')
 nav.setAttribute('aria-label',chooseModel?'Модели '+labelMake(make):'Каталог по маркам')
 makeLinks.replaceChildren()
 if(chooseModel){
  const clear=link(labelMake(make)+' ×',catalogHref,()=>select(''))
  clear.setAttribute('aria-current','page')
  clear.setAttribute('aria-label','Сбросить марку '+labelMake(make))
  makeLinks.append(clear)
  for(const opt of model.options){
   if(!opt.value)continue
   const a=link(opt.value,makeHref(make)+'?model='+encodeURIComponent(opt.value)+'#catalog',()=>select(make,opt.value))
   a.dataset.model=opt.value
   makeLinks.append(a)
  }
 }else for(const b of makeNames){
  const a=link(labelMake(b),makeHref(b),()=>select(b))
  a.dataset.make=b
  makeLinks.append(a)
 }
 nav.classList.add('compact-makes')
 toggle.hidden=makeLinks.childElementCount<=8
 toggle.textContent='Показать ещё'
 toggle.setAttribute('aria-expanded','false')
 const chips=$('activeSelection'),trail=$('catalogTrail')
 chips.replaceChildren()
 trail.replaceChildren()
 const chip=(text,type,action)=>{
  const b=document.createElement('button')
  b.type='button'
  b.dataset[type]=''
  b.textContent=text+'  ×'
  b.setAttribute('aria-label','Снять фильтр '+text)
  b.onclick=action
  chips.append(b)
 }
 const title=[labelMake(make),gen||name].filter(Boolean).join(' ')
 const heading=document.querySelector('#catalog h1, #catalog h2')
 heading.textContent=title?'Двигатели '+title:'Каталог двигателей'
 if(!prefix)document.title=title?heading.textContent+' | Agregatka':originalTitle
 if(!prefix||title){
  trail.append(link('Главная',prefix?'#':'../index.html'),' / ',title?link('Каталог ДВС',catalogHref,()=>select('')):'Каталог ДВС')
  if(make)trail.append(' / ',name?link(labelMake(make),makeHref(make),()=>select(make)):labelMake(make))
  if(name)trail.append(' / ',gen||name)
 }
 if(make)chip('Марка: '+labelMake(make),'clearMake',()=>select(''))
 if(name)chip('Модель: '+name,'clearModel',()=>select(make))
 if(gen)chip('Поколение: '+gen.slice(name.length).trim(),'clearGeneration',()=>select(make,name))
}
toggle.onclick=()=>{
 const nav=toggle.closest('nav')
 const expanded=!nav.classList.toggle('compact-makes')
 toggle.setAttribute('aria-expanded',String(expanded))
 toggle.textContent=expanded?'Свернуть':'Показать ещё'
 if(expanded)makeLinks.querySelector('a:nth-child(9)')?.focus({preventScroll:true})
 else nav.scrollIntoView({block:'nearest'})
}
function renderCards(grid,index){
 for(const r of list.slice(index*pageSize,(index+1)*pageSize)){
 const owner=products.get(owners.get(r[4]))
 const template=!owner&&$('item-'+r.id)
 const card=(template||$('dvsCard')).content.cloneNode(true)
 if(!template){
 const href=grid.dataset.prefix+r[4],title=card.querySelector('h3 a')
 title.href=card.querySelector('.motor-photo').href=card.querySelector('.more').href=href
 // Reference matches share the photo, but not stock status or pricing.
 const source=owner&&$('item-'+owner.id)?.content
 const picture=source?.querySelector('picture')
 if(picture){
  card.querySelector('.motor-photo').replaceChildren(picture.cloneNode(true))
  const warehouse=source.querySelector('.motor-location')?.textContent
  if(warehouse)card.querySelector('.motor-location').textContent='Склад предложения · '+warehouse
 }
 const sku=r.id
 card.querySelector('.motor-state').textContent=r.status
 card.querySelector('.motor-id').textContent='Арт. '+sku
 title.textContent=owner?.displayName||r.displayName||'ДВС '+r[2]
 if(owner){
  card.querySelector('.more').textContent='Применяемость'
  card.querySelector('button').textContent='Проверить'
 }
 card.querySelector('.make').textContent=[...r.makes].map(labelMake).join(' / ')
 card.querySelector('p').textContent=r.models.map(([b,m])=>r.makes.size>1?labelMake(b)+' '+m:m).filter(Boolean).join(', ')||'Подбор по VIN'
 card.querySelector('.volume').textContent=r.summarySpec||[...r.specs].join(' · ')||'По запросу'
 card.querySelector('button').onclick=()=>openCallbackModal((owner?'Проверка по VIN — ':'Запрос ДВС ')+[...r.makes].join(' / ')+' '+r[2]+' ('+sku+')')
 }
 grid.append(card)}
}
function draw(){
 clearSlide()
 deck.replaceChildren()
 renderCards(deck,page)
 updateControls()
}
function updateControls(){
 const grid=deck
 $('catalogCount').textContent=list.length.toLocaleString('ru')
 $('missAction').hidden=!!list.length
 if(!list.length)grid.textContent=invalidRange?'Проверьте диапазон цен. Суммы должны быть положительными, нижняя граница не выше верхней.':'Совпадений нет. Измените запрос или сбросьте фильтры.'
 $('prevDvs').disabled=!page;$('nextDvs').disabled=(page+1)*pageSize>=list.length
 $('dvsPage').textContent=list.length?(page+1)+' / '+Math.ceil(list.length/pageSize):''
}
function search(historyMode='replace',start=0){
 page=0
 const args=[q.value,brand.value,model.value,code.value]
 const results=new Map()
 const direct=new Set()
 for(const r of window.lookupDvs(...args)){
 if(productRows.has(r)){direct.add(r[4]);continue}
 if(!results.has(r[4])) results.set(r[4],Object.assign([...r],products.get(r[4]),{makes:new Set(),models:[],specs:new Set()}))
 results.get(r[4]).makes.add(r[0]);results.get(r[4]).models.push([r[0],r[1]]);if(r[3])results.get(r[4]).specs.add(r[3])
 }

 const scope=$('scope').value
 const min=$('priceMin').value,max=$('priceMax').value,range=!!(min||max)
 invalidRange=range&&(+min<0||+max<0||(max!==''&&+min>+max))
 for(const [file,row] of results){
  if(direct.has(owners.get(file)))results.delete(file)
  else if(!row.id){
   // A reference is the same product, not a second SKU or a verified offer.
   row.id=products.get(owners.get(file)).id
   row.status='Уточнить наличие'
  }
 }
 list=stock.filter(e=>direct.has(e.url)).concat([...results.values()])
 if(scope==='goods')list=list.filter(e=>e.hasOffer)
 if(scope==='stock')list=list.filter(e=>e.status==='В наличии')
 if(scope==='request')list=list.filter(e=>!e.price)
 if(scope==='priced')list=list.filter(e=>e.price>0)
 if(range)list=list.filter(e=>!invalidRange&&e.price>0&&e.price>=Number(min)&&(!max||e.price<=Number(max)))
 const mode=sort.value
 if(mode==='available')list.sort((a,b)=>Number(b.status==='В наличии')-Number(a.status==='В наличии'))
 else if(mode){
  const value=e=>mode==='mileage'?Number(e.mileage?.replace(/\D/g,'')||0):e.price
  list.sort((a,b)=>{
   const x=value(a),y=value(b)
   if(!x||!y)return Number(!!y)-Number(!!x)
   return mode==='expensive'?y-x:x-y
  })
 }
 page=Math.min(start,Math.max(0,Math.ceil(list.length/pageSize)-1))
 draw()
 if(historyMode!=='restore')saveState(historyMode)
}
const fields={make:brand,model,gen:generation,q,code,min:$('priceMin'),max:$('priceMax'),scope:$('scope'),sort}
function saveState(mode){
 const url=new URL(location.href)
 for(const [k,el] of Object.entries(fields)){
  if(el.value&&!(k==='make'&&currentMake))url.searchParams.set(k,el.value)
  else url.searchParams.delete(k)
 }
 if(page){
  url.searchParams.set('page',page+1)
  url.searchParams.set('size',pageSize)
 }else{
  url.searchParams.delete('page')
  url.searchParams.delete('size')
 }
 url.hash='catalog'
 if(mode==='replace'&&location.hash!=='#catalog')url.hash=location.hash
 if(url.href!==location.href)history[mode==='push'?'pushState':'replaceState'](null,'',url)
}
function restore(){
 const params=new URLSearchParams(location.search)
 for(const [k,el] of Object.entries(fields)){
  if(k==='model')models()
  if(k==='gen')generations()
  el.value=k==='make'&&currentMake?currentMake:params.get(k)||''
  if(el.selectedIndex===-1)el.value=''
 }
 hero.value=q.value
 renderPicker()
 const requested=Math.max(0,parseInt(params.get('page'),10)-1||0)
 const size=Number(params.get('size'))
 search('restore',Math.floor(requested*([1,2,12].includes(size)?size:pageSize)/pageSize))
}
function reset(){
 for(const el of Object.values(fields))el.value=''
 hero.value=''
 select(currentMake)
}
window.jumpToCatalogSearch=()=>{
 q.value=hero.value
 search('push')
 $('dvsGrid').scrollIntoView({block:'start'})
}
$('priceMin').oninput=$('priceMax').oninput=()=>{if($('scope').value==='request')$('scope').value='';search()}
$('scope').onchange=()=>{if($('scope').value==='request')$('priceMin').value=$('priceMax').value='';search('push')}
brand.onchange=()=>select(brand.value)
model.onchange=()=>select(brand.value,model.value)
generation.onchange=()=>select(brand.value,model.value,generation.value)
sort.onchange=()=>search('push')
code.oninput=()=>search()
q.oninput=()=>{hero.value=q.value;search()}
hero.oninput=()=>{q.value=hero.value;search()}
$('resetDvs').onclick=reset
const deck=$('dvsGrid')
const carousel=deck.parentElement||deck
let neighbor=null,offset=0,animations=[]
const canFlip=d=>page+d>=0&&(page+d)*pageSize<list.length
const motion=()=>deck.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches
const translate=x=>'translate3d('+x+'px,0,0)'
function clearSlide(){
 for(const animation of animations)animation.cancel()
 animations=[]
 neighbor?.remove()
 neighbor=null
 if(offset)deck.style.transform=''
 offset=0
}
function preview(d){
 if(neighbor?.direction===d)return
 neighbor?.remove()
 neighbor=null
 if(!canFlip(d))return
 neighbor=deck.cloneNode(false)
 neighbor.removeAttribute('id')
 neighbor.className='grid motor-slide'
 neighbor.direction=d
 neighbor.inert=true
 neighbor.setAttribute('aria-hidden','true')
 renderCards(neighbor,page+d)
 carousel.append(neighbor)
}
function settle(d){
 const distance=carousel.clientWidth
 const shift=d*distance
 const duration=d?Math.max(160,360*(1-Math.abs(offset)/distance)):220
 function slide(el,from,to){
  animations.push(el.animate([{transform:translate(from)},{transform:translate(to)}],
   {duration,easing:'cubic-bezier(.22,.68,.26,1)',fill:'both'}))
 }
 deck.style.transform=''
 slide(deck,offset+shift,0)
 if(neighbor){
  // On a completed swipe the neighbor now holds the outgoing cards.
  const side=neighbor.direction*distance
  if(d)slide(neighbor,offset,-shift)
  else slide(neighbor,offset+side,side)
 }
 offset=0
 const active=animations[0]
 active.onfinish=()=>{if(animations[0]===active)clearSlide()}
}
function flip(d){
 if(animations.length)clearSlide()
 if(!canFlip(d))return
 if(motion()){
  preview(d)
  const outgoing=Array.from(deck.childNodes)
  deck.replaceChildren(...neighbor.childNodes)
  neighbor.replaceChildren(...outgoing)
  page+=d
  updateControls()
  settle(d)
 }else{
  page+=d
  draw()
 }
 saveState('push')
 if(pageSize===12)deck.scrollIntoView?.({block:'start',behavior:'instant'})
}
$('prevDvs').onclick=()=>flip(-1)
$('nextDvs').onclick=()=>flip(1)
window.addEventListener('resize',()=>{
 const size=cardsPerPage()
 if(size===pageSize)return
 page=Math.floor(page*pageSize/size)
 pageSize=size
 draw()
 saveState('replace')
})
if(carousel.addEventListener){
 let start,blockClick=false
 function stop(){
  start=null
  deck.classList.remove('dragging')
  if(offset)settle(0)
 }
 carousel.addEventListener('dragstart',e=>e.preventDefault())
 carousel.addEventListener('pointerdown',e=>{
  if(!e.isPrimary){stop();return}
  if(e.button!==0)return
  blockClick=false
  if(list.length<=pageSize)return
  start={x:e.clientX,y:e.clientY,id:e.pointerId}
 })
 carousel.addEventListener('pointermove',e=>{
  if(!start||e.pointerId!==start.id)return
  const dx=e.clientX-start.x,dy=e.clientY-start.y
  if(!blockClick){
   if(Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx))return stop()
   if(Math.abs(dx)<9||Math.abs(dx)<1.2*Math.abs(dy))return
   clearSlide()
   carousel.setPointerCapture(e.pointerId)
   blockClick=true
   deck.classList.add('dragging')
  }
  if(!motion())return
  const d=dx<0?1:-1
  preview(d)
  const distance=carousel.clientWidth
  offset=-d*Math.min(distance,Math.abs(dx)*(neighbor?1:.12))
  deck.style.transform=translate(offset)
  if(neighbor)neighbor.style.transform=translate(offset+d*distance)
 })
 carousel.addEventListener('pointerup',e=>{
  if(!start||start.id!==e.pointerId)return
  const dx=e.clientX-start.x
  const d=dx<0?1:-1
  if(!blockClick||!canFlip(d)||Math.abs(dx)<Math.min(60,Math.max(32,deck.clientWidth*.14)))return stop()
  start=null
  deck.classList.remove('dragging')
  flip(d)
 })
 carousel.addEventListener('pointercancel',stop)
 // Touch capture moves from the original link to the carousel during a swipe.
 carousel.addEventListener('lostpointercapture',e=>{
  if(e.target===carousel&&e.pointerId===start?.id)stop()
 })
 carousel.addEventListener('pointerleave',e=>{if(!blockClick&&e.pointerType==='mouse')stop()})
 carousel.addEventListener('click',e=>{
  if(blockClick&&e.detail){e.preventDefault();e.stopImmediatePropagation();blockClick=false}
 },true)
}
options(brand,makeNames,'Все марки')
if(currentMake){
 brand.closest('label').hidden=true
 hero.placeholder='Модель или код ДВС '+labelMake(currentMake)
}
// Clear the text query only on reload. Links and history still restore their searches.
if(window.performance?.getEntriesByType?.('navigation')?.[0]?.type==='reload'){
 const url=new URL(location.href)
 if(url.searchParams.has('q')){
  for(const key of ['q','page','size'])url.searchParams.delete(key)
  history.replaceState(history.state,'',url)
 }
}
restore()
window.addEventListener('popstate',restore)
window.addEventListener('pageshow',e=>{if(e.persisted)restore()})
if(q.value&&!location.hash)$('dvsGrid').scrollIntoView({block:'start'})
}
