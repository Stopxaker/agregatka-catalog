const aliases={'мерседес':'mercedes','мерседесбенц':'mercedesbenz','фольцваген':'vw','хёндай':'hyundai','хундай':'hyundai','ситроен':'citroen','субару':'subaru','хонда':'honda','шевроле':'chevrolet','лексус':'lexus','фольц':'vw','пежо':'peugeot','мицубиси':'mitsubishi','вольво':'volvo','лендровер':'landrover','сузуки':'suzuki','тигуан':'tiguan','камри':'camry','астра':'astra','зафира':'zafira','круз':'cruze','лансер':'lancer','королла':'corolla','поло':'polo','октавия':'octavia','гольф':'golf','газель':'gazel','солярис':'solaris','рио':'rio','фабия':'fabia','прадо':'prado','икстреил':'xtrail','рав4':'rav4','ниссан':'nissan','нисан':'nissan','кашкай':'qashqai','кашкаи':'qashqai','икстрейл':'xtrail','хтрейл':'xtrail','тойота':'toyota','тоёта':'toyota','форд':'ford','фокус':'focus','мазда':'mazda','опель':'opel','киа':'kia','хендай':'hyundai','фольксваген':'vw','volkswagen':'vw','шкода':'skoda','бмв':'bmw','ауди':'audi','рено':'renault','митсубиси':'mitsubishi'}
function key(s){
 const raw=s.toLowerCase().replace(/[^a-zа-яё0-9ëéš]/g,'')
 return Object.hasOwn(aliases,raw)?aliases[raw]:raw.normalize('NFKD').replace(/\p{M}/gu,'').replace(/[мрде]/g,c=>/\d/.test(raw)?({'м':'m','р':'r','д':'d','е':'e'})[c]:c)
}
function createSearch(rows){
 const all=rows.map(r=>({r,code:key(r[2]),text:r.slice(0,4).map(key).join(' ')}))
 const byBrand=Map.groupBy(all,a=>a.r[0])
 let last,found
 return (q='',brand='',model='',code='')=>{
 const words=q.trim().split(/\s+/).map(key).filter(Boolean),c=key(code)
 const narrow=last&&brand===last.brand&&model===last.model&&c.startsWith(last.c)&&last.words.every((w,i)=>words[i]?.startsWith(w))
 const pool=narrow?found:brand?byBrand.get(brand)||[]:all
 found=pool.filter(a=>(!model||a.r[1]===model)&&a.code.includes(c)&&words.every(w=>a.text.includes(w)))
 last={brand,model,c,words}
 return found.map(a=>a.r)
 }
}
if(typeof module!=='undefined')module.exports=createSearch
else {
const $=id=>document.getElementById(id), rows=window.dvsRows,hero=$('heroSearchInput'),q=$('filterSearch'),brand=$('filterBrand'),model=$('filterModel'),code=$('filterCode')
const stock=window.dvsStock
const extra=window.dvsFitments,productRows=new Set(extra)
const filterRows=rows.concat(extra),lookup=createSearch(filterRows)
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
 title.href=card.querySelector('.more').href=href
 title.textContent='ДВС '+r[2]
 card.querySelector('.make').textContent=r[0]
 card.querySelector('p').textContent=r.models.join(', ')
 card.querySelector('.volume').textContent=r[3]
 card.querySelector('button').onclick=()=>openCallbackModal('Запрос ДВС '+r[0]+' '+r[2]+' '+r[1])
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
 if(!results.has(r[4])) results.set(r[4],Object.assign([...r],{models:[]}))
 results.get(r[4]).models.push(r[1])
 }

 const scope=$('scope').value
 const min=$('priceMin').value,max=$('priceMax').value,range=!!(min||max)
 invalidRange=range&&(+min<0||+max<0||(max!==''&&+min>+max))
 list=stock.filter(e=>direct.has(e.url)&&(!scope||scope==='goods'||(scope==='stock'&&e.status==='В наличии')||(scope==='request'&&!e.price)||(scope==='priced'&&e.price)))
 if(range)list=list.filter(e=>!invalidRange&&e.price>0&&e.price>=Number(min)&&(!max||e.price<=Number(max)))
 if(scope||range)results.clear()
 for(const e of list)for(const f of e.files)results.delete(f)
 list.push(...results.values());draw()
}
function reset(){$("priceMin").value=$("priceMax").value="";$("scope").value=brand.value=code.value=q.value=hero.value='';models();search()}
window.jumpToCatalogSearch=()=>{let value=hero.value;$("priceMin").value=$("priceMax").value="";brand.value=code.value=$('scope').value='';models();hero.value=q.value=value;search();($('dvsGrid').scrollIntoView?$('dvsGrid'):$('catalog')).scrollIntoView({block:'start'})}
$('priceMin').oninput=$('priceMax').oninput=()=>{if($('scope').value==='request')$('scope').value='';search()}
$('scope').onchange=()=>{if($('scope').value==='request')$('priceMin').value=$('priceMax').value='';search()};brand.onchange=()=>{models();search()};model.onchange=code.oninput=search;q.oninput=()=>{hero.value=q.value;search()}
$('resetDvs').onclick=reset
for(const [id,d] of [['prevDvs',-1],['nextDvs',1]])$(id).onclick=()=>{page+=d;draw();($('dvsGrid').scrollIntoView?$('dvsGrid'):$('catalog')).scrollIntoView({block:'start'})}
options(brand,filterRows.map(r=>r[0]),'Все марки');models()
hero.value=q.value=new URLSearchParams(location.search).get('q')||'';search()
if(q.value)($('dvsGrid').scrollIntoView?$('dvsGrid'):$('catalog')).scrollIntoView({block:'start'})
}
