
const {data:items,revision,draft}=JSON.parse(document.getElementById('catalog').textContent)
const $=id=>document.getElementById(id)
const esc=x=>String(x??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const icon=(name,cls='')=>`<svg aria-hidden="true" class="${cls}"><use href="#${name}"/></svg>`
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const fmt=n=>n.toLocaleString('ru-RU').replace(/\s/g,' ')
const text=v=>Array.isArray(v)?v.join(' / '):typeof v==='number'?fmt(v):String(v??'')
const vals=p=>({...p.values,...edits.get(p.id)?.after})
const names={price:'Цена',mileage:'Пробег',origin:'Страна вывоза',warehouse:'Склад',completeness:'Комплектация',compression:'Компрессия',endoscopy:'Эндоскопия',fuel:'Топливо',status:'Наличие'}
const filters={noPhoto:'Без фотографий',price:'Без цены',mileage:'Нет пробега',origin:'Нет страны вывоза',warehouse:'Нет склада',completeness:'Нет комплектации',compression:'Нет компрессии',endoscopy:'Нет эндоскопии',fuel:'Не указано топливо',status:'Уточнить наличие'}
const engineOnly=['fuel','completeness','compression','endoscopy']
const allowed=(p,k)=>Object.hasOwn(names,k)&&!(p.electric&&engineOnly.includes(k))
const placeholder=v=>/^(уточняется|уточн(яйте|ите)|склад уточняется|комплектаци[юя] (уточн|по фото)|состав навесного оборудования уточн|по запросу|результаты уточн|данные проверки по запросу)/i.test(text(v))
const missing=(p,k,v)=>allowed(p,k)&&(k==='status'?v==='Уточнить наличие':!text(v).trim()||placeholder(v))
const kits=['ДВС с навесным оборудованием','ДВС без навесного оборудования','ДВС с навесным оборудованием / ДВС без навесного оборудования','ДВС без навесного оборудования / ДВС с навесным оборудованием']
const statuses=['В наличии','В пути','Уточнить наличие']
const countries=['Япония','Южная Корея','Германия','США','Нидерланды','Великобритания','Китай','Австралия','ОАЭ','Польша','Канада']
const warehouses=['Москва','Владивосток','Минск','Москва / Владивосток','Минск / Москва','Москва / Минск / Владивосток']
const map=new Map(items.map(p=>[p.id,p]))
const albums=new Map()
const modified=id=>edits.has(id)||albums.has(id)
const changedCount=()=>new Set([...edits.keys(),...albums.keys()]).size
const photosOf=p=>albums.get(p.id)||EngineGallery.original(p)
const picture=(p,ref)=>p.pictures.find(f=>f.path===ref)||albums.get(p.id)?.files.find(f=>f.path===ref)
const coverOf=p=>albums.has(p.id)?albums.get(p.id).cover:p.pictures[0]?.path
for(const p of items)Object.defineProperty(p,'img',{get:()=>picture(p,coverOf(p))?.thumb||''})
const group=(p,type)=>type==='priority'?p.img&&!vals(p).price:type==='photos'?!!p.img:type==='edited'?modified(p.id):true
const inventory=items.map(p=>{
 const q=[p.code,p.sku,p.brands.join(' '),p.models,p.volume].join(' ')
 return [p,key(q)]
})
const format='agregatka-engines-v1',storeKey=format+'-'+revision
let edits=new Map(),mode='all',active=null,rows=[],limit=60,timeout,dirty=false,storage=true,concurrent=false
const $detail=$('detail'),$list=$('list'),mobile=matchMedia('(max-width:760px)')
function toast(msg){
 clearTimeout(timeout);$('toast').hidden=false;$('toast').textContent=msg
 timeout=setTimeout(()=>$('toast').hidden=true,2900)
}
function warn(msg){$('notice').hidden=!msg;$('notice').textContent=msg}
function dialog(title,content,actions=''){
 const d=$('dialog')
 d.innerHTML=`<div class="modalHeading"><h2 id="modalTitle">${esc(title)}</h2><button class="icon" aria-label="Закрыть" id="dismiss">${icon('close')}</button></div>${content}${actions?`<div class="modalActions">${actions}</div>`:''}`
 $('dismiss').onclick=()=>d.close()
 if(!d.open)d.showModal()
}
function inform(msg){dialog('Проверьте файл',`<p>${esc(msg)}</p>`)}
function savingLabel(){
 $('storage').innerHTML=storage&&!concurrent&&(photoStorage||!albums.size)?icon('check')+(dirty?'Черновик сохранён':changedCount()?'Правки в браузере':'Автосохранение включено'):icon('info')+'Скачайте правки'
}
function persist(raw){
 if(storage&&!concurrent){
  try{
   localStorage.setItem(storeKey,JSON.stringify({entries:[...edits.values()],id:active?.id,mode,raw,panel:photoPanel?'photos':'fields'}))
  }catch{storage=false;warn('Браузер не сохраняет черновики. Скачайте правки до закрытия страницы.')}
 }
 savingLabel()
}
window.addEventListener('storage',e=>{
 if(e.key!==storeKey)return
 try{
  const other=JSON.parse(e.newValue)
  if(other&&!other.raw&&!dirty&&equal(other.entries,[...edits.values()]))return
 }catch{}
 concurrent=true;savingLabel()
 warn('Редактор открыт ещё в одной вкладке. Здесь автосохранение приостановлено. Скачайте правки перед закрытием.')
})
window.addEventListener('beforeunload',e=>{
 if(busyTask||photoPending||((!storage||concurrent)&&(changedCount()||dirty))||(!photoStorage&&albums.size)){e.preventDefault();e.returnValue=true}
})
function parse(k,raw){
 let s=raw.trim()
 const err=m=>{throw new Error(m)}
 if(!s)err('Введите значение или отмените правку.')
 if(k==='price'||k==='mileage'){
  const n=s.replace(/\s/g,'').replace(k==='price'?/₽$/:/км$/i,'')
  if(!/^\d+$/.test(n)||+n<1||+n>(k==='price'?99999999:9999999))err(k==='price'?'Укажите целую цену от 1 до 99 999 999 ₽.':'Укажите целый пробег от 1 до 9 999 999 км.')
  return k==='price'?+n:fmt(+n)+' км'
 }
 if(k==='compression'){
  // Accept 13.4, 13.6 or 13,4 / 13,6. Never silently round measurements.
  s=s.replace(/\s*бар$/i,'').trim().replace(/(\d),(\d)(?=,|$|\s|;|\/)/g,'$1.$2')
  if(/^\d{1,2}(,\d{1,2}){2,}$/.test(s)&&s.split(',').every(t=>t.length===2))s=s.replaceAll(',',' ')
  const nums=s.split(/\s*(?:\/|;|,\s+)\s*|\s+|,(?=\d{1,2}[.,])/)
  if(nums.length>16||nums.some(v=>!/^\d{1,2}(?:[.,]\d)?$/.test(v)))err('Введите до 16 замеров через пробел или «/». Например, 13,4 / 13,6 / 13,6 / 13,5.')
  return nums.map(v=>Number(v.replace(',','.')).toFixed(1))
 }
 if(k==='status'&&!statuses.includes(s)||k==='fuel'&&!['Бензин','Дизель'].includes(s))err('Выберите вариант из списка.')
 const max=k==='endoscopy'?500:k==='completeness'?250:100
 if(s.length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(s))err('Проверьте текст. Максимум '+max+' символов.')
 return s
}
function protect(p,after){
 if(p.split&&(after.status??p.values.status)==='Уточнить наличие'&&!(after.price??p.values.price))
  throw Error('Для этой версии F9Q нужна цена, иначе карточки объединятся.')
}
function validateFile(doc){
 if(!doc||doc.format!==format||!Array.isArray(doc.changes)||doc.changes.length>items.length)throw Error('Выберите JSON с правками из редактора Agregatka.')
 const combined=new Map(edits),seen=new Set()
 let added=0
 for(const x of doc.changes){
  const p=map.get(x?.id)
  if(!p||p.code!==x.code||p.sku!==x.sku||seen.has(x.id)||!x.before||!x.after||typeof x.after!=='object')throw Error('Не удалось однозначно определить карточку. Проверьте артикулы в файле.')
  seen.add(x.id)
  const before={...combined.get(x.id)?.before},after={...combined.get(x.id)?.after}
  if(!Object.keys(x.after).length||Object.keys(x.before).length!==Object.keys(x.after).length)throw Error('Неверный набор полей.')
  for(const [k,v] of Object.entries(x.after)){
   if(!allowed(p,k)||!Object.hasOwn(x.before,k)||!equal(v,parse(k,text(v))))throw Error('Некорректное значение в карточке '+p.sku)
   if(equal(v,after[k]))continue
   if(Object.hasOwn(after,k))throw Error(`${p.sku} · ${names[k]}. В браузере уже есть другая правка. Сначала скачайте её или отмените.`)
   if(equal(v,p.values[k]))continue
   if(!equal(x.before[k],p.values[k]))throw Error(`${p.sku} · ${names[k]}. В каталоге уже другое значение. Данные не перезаписаны.`)
   before[k]=p.values[k];after[k]=v;added++
  }
  protect(p,after)
  if(Object.keys(after).length)combined.set(x.id,{id:p.id,sku:p.sku,code:p.code,before,after})
 }
 return {combined,added}
}
function tabs(){
 for(const button of $('tabs').children){
  const type=button.dataset.filter
  button.setAttribute('aria-pressed',String(mode===type))
  button.querySelector('span').textContent=fmt(items.filter(p=>group(p,type)).length)
 }
 const byPhoto=items.filter(p=>p.img)
 const count=byPhoto.filter(p=>vals(p).price).length
 $('filled').textContent=`${count} из ${byPhoto.length}`
 $('progress').max=byPhoto.length||1;$('progress').value=count
 savingLabel()
}
function matches(){
 const t=$('query').value.trim().split(/\s+/).map(key).filter(Boolean)
 const brand=$('make').value,gap=$('missing').value
 const list=inventory.filter(([p,index])=>group(p,mode)&&(!brand||p.brands.includes(brand))&&(!gap||(gap==='noPhoto'?!p.img:missing(p,gap,vals(p)[gap])))&&t.every(word=>index.includes(word))).map(([p])=>p)
 if(t.length)list.sort((a,b)=>Number(t.includes(key(b.code)))-Number(t.includes(key(a.code))))
 return list
}
function thumb(p,cls=''){
 return p.img?`<img alt="${cls?esc(p.code):''}" src="${p.img}">`:icon('engine')
}
function row(p){
 const priced=vals(p).price
 return `<button type="button" class="row" data-id="${esc(p.id)}" aria-current="${p===active}" title="${esc(p.sku)}">
 <span class="thumb">${thumb(p)}</span><span class="rowCopy"><strong>${esc(p.code)}</strong><small>${esc(p.label)}</small></span>
 ${modified(p.id)?icon('edit','pencil'):''}${priced?`<span class="rowPrice">${fmt(priced)} ₽</span>`:''}${icon('next','rowIcon')}</button>`
}
function drawList(scroll=true){
 const offset=$list.scrollTop
 const i=rows.indexOf(active)
 limit=Math.max(limit,i+1)
 $('found').textContent='Найдено '+fmt(rows.length)
 $('found').parentElement.hidden=!($('query').value||$('make').value||$('missing').value)
 $('mobileCount').textContent=fmt(rows.length)
 $list.innerHTML=rows.length?rows.slice(0,limit).map(row).join('')+(limit<rows.length?'<button class="more" id="more">Показать ещё</button>':''):'<div class="empty">'+icon('search')+'Нет подходящих карточек</div>'
 if($('more'))$('more').onclick=()=>{limit+=60;drawList(false)}
 $list.scrollTop=offset
 if(!scroll||!active)return
 const selected=$list.querySelector('[aria-current=true]')
 if(selected){
  const a=selected.getBoundingClientRect(),b=$list.getBoundingClientRect()
  if(a.top<b.top)$list.scrollTop+=a.top-b.top
  else if(a.bottom>b.bottom)$list.scrollTop+=a.bottom-b.bottom
 }
}


function dropdown(id,options,current,placeholder=''){
 const values=options.map(o=>typeof o==='string'?[o,o]:o)
 if(placeholder)values.unshift(['',placeholder])
 return `<div class="select"><select id="${id}">${values.map(([v,title])=>`<option value="${esc(v)}"${current===v?' selected':''}>${esc(title)}</option>`).join('')}</select></div>`
}
function formText(k,v){
 if(k==='mileage')return text(v).replace(/\s*км$/i,'')
 return text(v)
}
function field(k,title,width='',hint='',suggest=[]){
 const v=vals(active)[k],name=title||names[k],s=formText(k,v)
 let html
 if(k==='fuel')html=dropdown(k,['Бензин','Дизель'],v,'Выберите топливо')
 else if(k==='completeness'){
  const other=v&&!kits.includes(v)
  const opts=kits.map((k,i)=>[k,['ДВС с навесным оборудованием','ДВС без навесного оборудования','С навесным / без навесного','Без навесного / с навесным'][i]])
  html=dropdown(k,[...opts,['other','Свой вариант…']],other?'other':v,'Выберите комплектацию')+
   `<textarea id="custom" aria-label="Своя комплектация" class="customInput" placeholder="Укажите состав комплекта" maxlength="250" ${other?'':'hidden'}>${other?esc(s):''}</textarea>`
 }else if(k==='endoscopy')html=`<textarea id="${k}" maxlength="500" placeholder="${esc(hint)}">${esc(s)}</textarea>`
 else{
  const suffix=k==='mileage'?'км':k==='price'?'₽':''
  const list=suggest.length?`<datalist id="${k}List">${suggest.map(x=>`<option value="${esc(x)}"></option>`).join('')}</datalist>`:''
  html=`<div class="control"><input id="${k}" value="${esc(s)}" placeholder="${esc(hint)}" ${suffix?'inputmode="numeric" class="suffixed"':''} ${list?`list="${k}List"`:''} maxlength="${suffix?18:k==='compression'?150:100}" autocomplete="off">${suffix?`<span class="suffix">${suffix}</span>`:''}${list}</div>`
 }
 return `<div class="field ${width}"><label for="${k}" class="label">${esc(name)}<i id="dot-${k}" hidden></i></label>${html}<div id="error-${k}" class="error" hidden></div></div>`
}
function render(){
 tabs()
 if(!active){
  const noFilters=!$('query').value&&!$('missing').value&&!$('make').value
  const title=!noFilters?'Ничего не найдено':mode==='edited'?'Пока нет правок':mode==='priority'?'У всех двигателей с фото есть цена':'Нет подходящих карточек'
  const sub=!noFilters?'Попробуйте другую маркировку или сбросьте фильтры.':mode==='edited'?'Здесь будут собраны изменённые карточки.':'Откройте весь каталог, чтобы проверить остальные поля.'
  $detail.innerHTML=`<div class="empty">${icon(noFilters?'check':'search')}<h2>${title}</h2><p>${sub}</p><button id="emptyReset">${noFilters?'Все двигатели':'Искать во всех карточках'}</button></div>`
  $('emptyReset').onclick=()=>switchGroup('all',!noFilters&&mode!=='all')
  drawList();return
 }
 const p=active,v=vals(p),i=rows.indexOf(p)
 const src='https://agregatka77.ru/dvigateli/'+encodeURIComponent(p.url)
 const cover='<div id="view"></div>'
 $detail.innerHTML=`<div class="head">
 ${cover}<div class="identity"><div class="title"><h2>${esc(p.code)}</h2>
 <label class="status"><span id="stateText"></span>${icon('chevron')}
 <select id="status" aria-label="Наличие">${statuses.map(s=>`<option${v.status===s?' selected':''}>${s}</option>`).join('')}</select></label></div>
 <div class="spec">${esc(p.brands.join(' / '))}${p.volume?' · '+esc(p.volume):''}</div>
 <div class="meta"><span>${esc(p.sku)}</span><a href="${esc(src)}" target="_blank" rel="noopener noreferrer">На сайте${icon('external')}</a></div>
 <div class="error" id="error-status" hidden></div></div>
 <div class="nav"><span>${fmt(i+1)} из ${fmt(rows.length)}</span>
 <button class="icon" aria-label="Предыдущий двигатель" id="prev" ${i===0?'disabled':''}>${icon('next','flip')}</button>
 <button class="icon" aria-label="Следующий двигатель" id="next" ${i===rows.length-1?'disabled':''}>${icon('next')}</button></div>
 </div>
 <div class="subnav">
 <button id="infoTab" aria-controls="specPane">${icon('listIcon')}Характеристики</button>
 <button id="photosTab" aria-controls="photoPane">${icon('camera')}Фотографии <span id="photoCount"></span></button>
 </div>
 <div id="photoUpload"></div>
 <div id="photoPane" hidden></div>
 <div id="specPane"><div class="legend"><i></i> Нет данных</div>
 <div class="fields">
 ${field('price','','','Цена')}${field('mileage','','','Пробег')}
 ${p.electric?'':field('fuel','','fuel')}
 ${field('origin','','half','Введите страну',countries)}
 ${field('warehouse','','half','Введите склад',warehouses)}
 ${p.electric?'':field('completeness','','kit full')+
 field('compression','Компрессия по цилиндрам, бар','full','13.4 / 13.6 / 13.6 / 13.5')+
 field('endoscopy','Эндоскопия','full','Результаты осмотра')}
 </div></div>
 <div class="controlbar"><div class="controls">
 <button class="link" id="revert">${icon('undo')}Отменить <span>правки</span></button>
 <button id="save" class="primary"></button>
 </div></div>`
 if(p.electric)for(const e of $detail.querySelectorAll('.field'))e.classList.add('half')
 bindPhotos(p)
 $('prev').onclick=()=>step(-1)
 $('next').onclick=()=>step(1)
 $('save').onclick=()=>step(1,true)
 $('revert').onclick=resetCurrent
 syncControls()
 drawList()
}
function readInputs(){
 const raw={}
 for(const k of Object.keys(names))if(allowed(active,k))raw[k]=k==='completeness'&&$(k).value==='other'?$('custom').value:$(k).value
 return raw
}
function syncControls(){
 const v=vals(active),raw=readInputs()
 $('stateText').textContent=raw.status
 $('stateText').parentElement.classList.toggle('neutral',raw.status!=='В наличии')
 dirty=false
 for(const [k,s] of Object.entries(raw)){
  const changed=s!==formText(k,v[k])
  if(changed)dirty=true
  const dot=$('dot-'+k)
  if(dot){
   const edited=s!==formText(k,active.values[k])
   const gap=missing(active,k,s)
   dot.hidden=!gap&&!edited;dot.classList.toggle('new',!gap&&edited)
   dot.title=gap?'Нет данных':'Изменено'
  }
 }
 $('revert').disabled=!dirty&&!modified(active.id)
 const last=rows.at(-1)===active
 $('save').innerHTML=dirty?(last?'Сохранить':'Сохранить и далее')+icon(last?'check':'arrow'):last?'К началу списка'+icon('undo'):'Далее'+icon('arrow')
 $('save').disabled=!dirty&&rows.length===1
}
function saveCurrent(){
 if(!active||!dirty)return true
 const p=active,old=vals(p),before={},after={},raw=readInputs()
 let first
 function issue(k,message){
  const el=k==='completeness'&&!$('custom').hidden?$('custom'):$(k)
  el.setAttribute('aria-invalid','true')
  el.setAttribute('aria-describedby','error-'+k)
  $('error-'+k).hidden=false;$('error-'+k).textContent=message
  if(!first)first=el
 }
 for(const [k,s] of Object.entries(raw)){
  try{
   const v=s===formText(k,old[k])?old[k]:s===formText(k,p.values[k])?p.values[k]:parse(k,s)
   if(!equal(v,p.values[k])){before[k]=p.values[k];after[k]=v}
  }catch(e){issue(k,e.message)}
 }
 try{protect(p,after)}catch(e){issue('status',e.message)}
 if(first){changePanel(false);first.focus();return false}
 if(Object.keys(after).length)edits.set(p.id,{id:p.id,sku:p.sku,code:p.code,before,after})
 else edits.delete(p.id)
 dirty=false;persist();return true
}
function selectItem(wanted,position=0,reset=false){
 if(reset){limit=60;$list.scrollTop=0}
 rows=matches()
 active=rows.includes(wanted)?wanted:rows[Math.max(0,Math.min(position,rows.length-1))]||null
 dirty=false;render();persist()
}
function moveTo(wanted,position){
 selectItem(wanted,position)
 toggleMobile(false)
 if(mobile.matches&&$detail.getBoundingClientRect().top<0)$('mobileList').scrollIntoView({block:'start'})
}
function step(n,saveButton=false){
 const old=active,wasDirty=dirty,i=rows.indexOf(active),wanted=rows[i+n]
 if(!saveCurrent())return
 if(wasDirty)toast(old.code+(storage&&!concurrent?' · Сохранено в браузере':' · Скачайте правки до закрытия страницы'))
 if(!wanted&&saveButton)moveTo(wasDirty?old:rows[0],wasDirty?i:0)
 else moveTo(wanted,i)
}
function clearFilters(){
 $('query').value='';$('make').value='';$('missing').value=''
}
function switchGroup(type,preserveSearch=false){
 if(!saveCurrent())return
 mode=type;limit=60;$list.scrollTop=0
 const q=$('query').value
 clearFilters();if(preserveSearch)$('query').value=q
 moveTo(null,0)
 const tab=$('tabs').querySelector('[aria-pressed=true]')
 if($('tabs').scrollWidth>$('tabs').clientWidth&&(tab.offsetLeft+tab.offsetWidth>$('tabs').clientWidth||tab.getBoundingClientRect().left<$('tabs').getBoundingClientRect().left))$('tabs').scrollLeft=tab.offsetLeft-$('tabs').firstElementChild.offsetLeft
}
function toggleMobile(show){
 $('sidebar').classList.toggle('open',show)
 $('mobileList').setAttribute('aria-expanded',String(show))
 if(show)drawList()
}
function resetCurrent(){
 const p=active,i=rows.indexOf(active)
 dialog('Отменить правки?',`<p>Для ${esc(p.sku)} вернутся исходные значения и фотографии. Загруженные снимки этой карточки будут убраны из редактора. Остальные карточки сохранятся.</p>`,
 '<button id="cancel">Оставить</button><button class="primary" id="restore">Отменить правки</button>')
 $('cancel').onclick=()=>$('dialog').close()
 $('restore').onclick=()=>{$('dialog').close();edits.delete(p.id);albums.delete(p.id);persistPhotos([p.id]);selectItem(p,i);toast('Исходные значения восстановлены')}
}
function begin(){
 $('previewWarning').hidden=window.self===window.top
 for(const make of [...new Set(items.flatMap(p=>p.brands))].sort((a,b)=>a.localeCompare(b,'ru'))) $('make').add(new Option(make,make))
 for(const [k,v] of Object.entries(filters))$('missing').add(new Option(v,k))
 let saved=null
 try{
  saved=JSON.parse(localStorage.getItem(storeKey)||'null')
  if(saved)edits=validateFile({format,changes:saved.entries}).combined
 }catch{
  storage=false;warn('Не удалось открыть хранилище браузера. Скачайте правки до закрытия страницы.')
 }
 if(draft&&(!saved||!storage)){
  edits=validateFile(draft.changes).combined
  active=map.get(draft.changes.changes[0]?.id||draft.albums[0]?.[0])
 }
 if(saved&&storage){
  photoPanel=saved.panel!=='fields'
  mode=['all','priority','photos','edited'].includes(saved.mode)?saved.mode:mode
  active=map.get(saved.id)
  if(active&&!group(active,mode))mode='all'
 }
 rows=matches()
 if(!rows.length&&changedCount()){mode='edited';rows=matches()}
 active=active||rows[0]||null
 render()
 if(saved?.raw&&storage&&saved.id===active?.id){
  for(const [k,v] of Object.entries(saved.raw)){
   if(!allowed(active,k)||typeof v!=='string')continue
   if(k==='completeness'&&v&&!kits.includes(v)){
    $(k).value='other';$('custom').hidden=false;$('custom').value=v
   }else{
    $(k).value=v
    if(k==='completeness')$('custom').hidden=true
   }
  }
  syncControls()
 }
 persist(dirty?readInputs():null)
}
function handleEdit(e){
 const k=e.target.id==='custom'?'completeness':e.target.id
 if(!allowed(active,k))return
 if(e.target.id==='completeness')$('custom').hidden=e.target.value!=='other'
 $('error-'+k).hidden=true
 $(k).removeAttribute('aria-invalid')
 if(k==='completeness')$('custom').removeAttribute('aria-invalid')
 syncControls()
 persist(dirty?readInputs():null)
}
$detail.addEventListener('input',handleEdit)
$detail.addEventListener('change',e=>{if(e.target.tagName==='SELECT')handleEdit(e)})
$detail.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&(e.ctrlKey||e.metaKey||['price','mileage','compression'].includes(e.target.id))&&!e.isComposing){
  e.preventDefault()
  const id=e.target.id
  step(1,true)
  if(!dirty&&active&&$(id)){ $(id).focus(); if($(id).select)$(id).select() }
 }
})
$list.onclick=e=>{
 const b=e.target.closest('button[data-id]')
 if(b&&saveCurrent())moveTo(map.get(b.dataset.id),rows.indexOf(active))
}
$('tabs').onclick=e=>{
 const tab=e.target.closest('button')
 if(tab)switchGroup(tab.dataset.filter)
}
$('clear').onclick=()=>{if(saveCurrent()){clearFilters();selectItem(null,0,true)}}
for(const k of ['query','make','missing']){
 $(k).addEventListener(k==='query'?'input':'change',()=>{
  if(!saveCurrent()){toggleMobile(false);return}
  if(k==='missing'&&$('missing').value==='noPhoto'&&['photos','priority'].includes(mode))mode='all'
  selectItem(null,0,true)
 })
}
$('query').onkeydown=e=>{
 if(e.key==='Enter'&&active){
  toggleMobile(false)
  if(photoPanel)$('photoFiles').focus()
  else{$('price').focus();$('price').select()}
 }
}
$('mobileList').onclick=()=>{
 if(!saveCurrent())return
 selectItem(active,rows.indexOf(active))
 toggleMobile(!$('sidebar').classList.contains('open'))
}
