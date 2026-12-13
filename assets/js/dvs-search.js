const aliases={'мерседес':'mercedes','мерседесбенц':'mercedesbenz','фольцваген':'vw','хёндай':'hyundai','хундай':'hyundai','ситроен':'citroen','субару':'subaru','хонда':'honda','шевроле':'chevrolet','лексус':'lexus','фольц':'vw','пежо':'peugeot','мицубиси':'mitsubishi','вольво':'volvo','лендровер':'landrover','сузуки':'suzuki','тигуан':'tiguan','камри':'camry','астра':'astra','зафира':'zafira','круз':'cruze','лансер':'lancer','королла':'corolla','поло':'polo','октавия':'octavia','гольф':'golf','газель':'gazel','солярис':'solaris','рио':'rio','фабия':'fabia','прадо':'prado','икстреил':'xtrail','рав4':'rav4','ниссан':'nissan','нисан':'nissan','кашкай':'qashqai','кашкаи':'qashqai','икстрейл':'xtrail','хтрейл':'xtrail','тойота':'toyota','тоёта':'toyota','форд':'ford','фокус':'focus','мазда':'mazda','опель':'opel','киа':'kia','хендай':'hyundai','фольксваген':'vw','volkswagen':'vw','шкода':'skoda','бмв':'bmw','ауди':'audi','рено':'renault','митсубиси':'mitsubishi'}

Object.assign(aliases,{
 альфа:'alfa',ромео:'romeo',альфаромео:'alfaromeo',купра:'cupra',дачия:'dacia',фиат:'fiat',лянча:'lancia',ланча:'lancia',мини:'mini',порше:'porsche',сеат:'seat',смарт:'smart',инфинити:'infiniti',ягуар:'jaguar',хенде:'hyundai',хундай:'hyundai',киа:'kia',кия:'kia',шкода:'skoda',фолькс:'vw',фв:'vw',мерс:'mercedes',мицубиши:'mitsubishi',митсубиши:'mitsubishi',бенц:'benz',ленд:'land',ровер:'rover',
 трейл:'trail',икс:'x',хтреил:'xtrail',хтрейл:'xtrail',сентра:'sentra',жук:'juke',джук:'juke',тида:'tiida',тиида:'tiida',мурано:'murano',ноут:'note',альмера:'almera',теана:'teana',патфайндер:'pathfinder',авенсис:'avensis',аурис:'auris',рав:'rav',рав4:'rav4',пассат:'passat',туарег:'touareg',суперб:'superb',йети:'yeti',транзит:'transit',мондео:'mondeo',фиеста:'fiesta',куга:'kuga',инсигния:'insignia',корса:'corsa',авео:'aveo',аутлендер:'outlander',асх:'asx',соренто:'sorento',спортейдж:'sportage',сид:'ceed',санта:'santa',фе:'fe',сантафе:'santafe',карнивал:'carnival',туссан:'tucson',логан:'logan',дастер:'duster',меган:'megane',сценик:'scenic',форестер:'forester',дискавери:'discovery',рендж:'range',спорт:'sport',цивик:'civic',аккорд:'accord'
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
 return q.toLowerCase().replace(/ё/g,'е').replace(/\b(?:engine)\b/g,' ').split(/\s+/).filter(t=>!['двс','двигатель','мотор','контрактный'].includes(t)).map(t=>{
 const k=key(t)
 return !k?[]:[k,...(!Object.hasOwn(aliases,t)&&prefixes.has(t)?prefixes.get(t):[])]
 }).filter(a=>a.length)
}
function createSearch(rows){
 const all=rows.map(r=>({r,code:key(r[2]),text:r.slice(0,4).map(key).join(' ')+' '+(r[4]?.endsWith('.html')?'dvs'+key(r[4].slice(0,-5)):'')}))
 const byBrand=new Map()
 for(const a of all){if(!byBrand.has(a.r[0]))byBrand.set(a.r[0],[]);byBrand.get(a.r[0]).push(a)}
 let last,found
 return (q='',brand='',model='',code='')=>{
 const words=terms(q),c=key(code)
 const narrow=last&&brand===last.brand&&model===last.model&&c.startsWith(last.c)&&last.words.every((group,i)=>words[i]?.every(w=>group.some(old=>w.startsWith(old))))
 const pool=narrow?found:brand?byBrand.get(brand)||[]:all
 found=pool.filter(a=>(!model||a.r[1]===model)&&a.code.includes(c)&&words.every(group=>group.some(w=>a.text.includes(w))))
 last={brand,model,c,words}
 return found.map(a=>a.r)
 }
}
if(typeof module!=='undefined')module.exports=createSearch
else {
const $=id=>document.getElementById(id), rows=window.dvsRows,hero=$('heroSearchInput'),q=$('filterSearch'),brand=$('filterBrand'),model=$('filterModel'),code=$('filterCode')
const stock=window.dvsStock
const extra=window.dvsFitments,productRows=new Set(extra)
const currentMake=$('dvsGrid').dataset.make||''
const filterRows=rows.concat(extra).filter(r=>!currentMake||r[0]===currentMake),lookup=createSearch(filterRows)
if(currentMake){
 brand.closest('label').hidden=true
 hero.placeholder='Модель или код ДВС '+currentMake
}
const toggle=$('makeToggle')
if(toggle?.closest){
 const nav=toggle.closest('nav')
 toggle.hidden=false
 nav.classList.add('compact-makes')
 toggle.onclick=()=>{
 const expanded=!nav.classList.toggle('compact-makes')
 toggle.setAttribute('aria-expanded',String(expanded))
 toggle.textContent=expanded?'Свернуть':'Показать ещё'
 if(expanded)$('makeLinks').querySelector('a:nth-child(9)')?.focus({preventScroll:true})
 else nav.scrollIntoView({block:'nearest'})
 }
}
window.lookupDvs=lookup
let list=[],page=0,invalidRange=false
function options(el,arr,title){el.replaceChildren(new Option(title,''));for(const n of [...new Set(arr)].sort())el.add(new Option(n,n))}
function models(){options(model,filterRows.filter(r=>!brand.value||r[0]===brand.value).map(r=>r[1]),'Все модели')}
function draw(){
 $('catalogCount').textContent=list.length.toLocaleString('ru')
 const grid=$('dvsGrid');grid.replaceChildren()
 for(const r of list.slice(page*12,page*12+12)){
 const card=$(r.id?'item-'+r.id:'dvsCard').content.cloneNode(true)
 if(!r.id){
 const href=grid.dataset.prefix+r[4],title=card.querySelector('h3 a')
 title.href=card.querySelector('.motor-photo').href=card.querySelector('.more').href=href
 const sku='DVS-'+r[4].slice(0,-5).toUpperCase()
 card.querySelector('.motor-id').textContent='Арт. '+sku
 title.textContent='ДВС '+r[2]
 card.querySelector('.make').textContent=r[0]
 card.querySelector('p').textContent=r.models.filter(Boolean).join(', ')||'Подбор по VIN'
 card.querySelector('.volume').textContent=[...r.specs].join(' · ')||'По запросу'
 card.querySelector('button').onclick=()=>openCallbackModal('Запрос ДВС '+r[0]+' '+r[2]+' ('+sku+')')
 }
 grid.append(card)}
 $('missAction').hidden=!!list.length
 if(!list.length)grid.textContent=invalidRange?'Проверьте диапазон цен. Суммы должны быть положительными, нижняя граница не выше верхней.':'Совпадений нет. Измените запрос или сбросьте фильтры.'
 $('prevDvs').disabled=!page;$('nextDvs').disabled=(page+1)*12>=list.length
 $('dvsPage').textContent=list.length?(page+1)+' / '+Math.ceil(list.length/12):''
}
function search(){
 page=0
 const args=[q.value,brand.value,model.value,code.value]
 const results=new Map()
 const direct=new Set()
 for(const r of lookup(...args)){
 if(productRows.has(r)){direct.add(r[4]);continue}
 if(!results.has(r[4])) results.set(r[4],Object.assign([...r],{models:[],specs:new Set()}))
 results.get(r[4]).models.push(r[1]);if(r[3])results.get(r[4]).specs.add(r[3])
 }

 const scope=$('scope').value
 const min=$('priceMin').value,max=$('priceMax').value,range=!!(min||max)
 invalidRange=range&&(+min<0||+max<0||(max!==''&&+min>+max))
 list=stock.filter(e=>direct.has(e.url)&&(!scope||scope==='goods'||(scope==='stock'&&e.status==='В наличии')||(scope==='request'&&!e.price)||(scope==='priced'&&e.price)))
 if(range)list=list.filter(e=>!invalidRange&&e.price>0&&e.price>=Number(min)&&(!max||e.price<=Number(max)))
 if((scope&&scope!=='request')||range)results.clear()
 if(scope==='request')for(const e of stock)if(e.price&&direct.has(e.url))for(const file of e.files)results.delete(file)
 for(const e of list)for(const f of e.files)results.delete(f)
 list.push(...results.values());draw()
}
function reset(){$("priceMin").value=$("priceMax").value="";$("scope").value=brand.value=code.value=q.value=hero.value='';models();search()}
window.jumpToCatalogSearch=()=>{let value=hero.value;$("priceMin").value=$("priceMax").value="";brand.value=code.value=$('scope').value='';models();hero.value=q.value=value;search();($('dvsGrid').scrollIntoView?$('dvsGrid'):$('catalog')).scrollIntoView({block:'start'})}
$('priceMin').oninput=$('priceMax').oninput=()=>{if($('scope').value==='request')$('scope').value='';search()}
$('scope').onchange=()=>{if($('scope').value==='request')$('priceMin').value=$('priceMax').value='';search()};brand.onchange=()=>{models();search()};model.onchange=code.oninput=search;q.oninput=()=>{hero.value=q.value;search()}
$('resetDvs').onclick=reset
const deck=$('dvsGrid')
function flip(d){
 if(page+d<0||(page+d)*12>=list.length)return
 page+=d;draw()
 if(!deck.scrollIntoView){$('catalog').scrollIntoView({block:'start'});return}
 deck.scrollIntoView({block:'start',behavior:'instant'})
 if(deck.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
 deck.animate?.([{transform:'translateX('+d*28+'px)',opacity:.65},{transform:'none',opacity:1}],{duration:200,easing:'ease-out'})
}
$('prevDvs').onclick=()=>flip(-1)
$('nextDvs').onclick=()=>flip(1)
if(deck.addEventListener){
 let start,blockClick=false
 function stop(){
 start=null;deck.style.transform='';deck.classList.remove('dragging')
 }
 deck.addEventListener('dragstart',e=>e.preventDefault())
 deck.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return
 blockClick=false
 start={x:e.clientX,y:e.clientY,id:e.pointerId}
 })
 deck.addEventListener('pointermove',e=>{
 if(!start||e.pointerId!==start.id)return
 const dx=e.clientX-start.x,dy=e.clientY-start.y
 if(!blockClick){
 if(Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx))return stop()
 if(Math.abs(dx)<10||Math.abs(dx)<1.3*Math.abs(dy))return
 deck.setPointerCapture(e.pointerId);blockClick=true;deck.classList.add('dragging')
 }
 const edge=dx>0?!page:(page+1)*12>=list.length
 deck.style.transform='translateX('+Math.max(-68,Math.min(68,dx*(edge ? .08 : .45)))+'px)'
 })
 deck.addEventListener('pointerup',e=>{
 if(!start||start.id!==e.pointerId)return
 const dx=e.clientX-start.x
 stop()
 if(blockClick&&Math.abs(dx)>=Math.min(65,deck.clientWidth*.15))flip(dx<0?1:-1)
 })
 deck.addEventListener('pointercancel',stop)
 deck.addEventListener('lostpointercapture',stop)
 deck.addEventListener('pointerleave',()=>{if(!blockClick)stop()})
 deck.addEventListener('click',e=>{if(blockClick&&e.detail){e.preventDefault();e.stopImmediatePropagation();blockClick=false}},true)
}
options(brand,filterRows.map(r=>r[0]),'Все марки');models()
hero.value=q.value=new URLSearchParams(location.search).get('q')||'';search()
if(q.value)($('dvsGrid').scrollIntoView?$('dvsGrid'):$('catalog')).scrollIntoView({block:'start'})
}
