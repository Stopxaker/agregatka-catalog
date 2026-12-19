
let photoPanel=true,photoStorage=false,photoDB,photoPending=0,busyTask=false
let pendingWrites=Promise.resolve()
const photoKey=storeKey+'-photos'
const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
const sizeMB=n=>(n<1024*1024?Math.ceil(n/1024)+' КБ':(n/1048576).toFixed(1).replace('.',',')+' МБ')
const fileCount=()=>[...albums.values()].reduce((n,a)=>n+a.files.length,0)
function busy(state){
 busyTask=!!state
 $('busy').hidden=!busyTask
 $('taskText').textContent=state||''
 document.querySelector('main').inert=busyTask
 document.querySelector('header').inert=busyTask
}
async function working(label,fn){
 if(busyTask)return
 busy(label)
 try{await fn()}
 catch(e){inform(e instanceof SyntaxError?'Выберите ZIP или JSON, сохранённый из редактора.':e.message||'Не удалось обработать файл.')}
 finally{busy('')}
}
function temporaryPhotos(){
 photoStorage=false
 warn('Фото остаются только в этой вкладке. Скачайте ZIP до закрытия страницы, чтобы их не потерять.')
 savingLabel()
}
function restorePhotos(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(photoKey,1)
  req.onupgradeneeded=()=>{
   const store=req.result.createObjectStore('galleries',{keyPath:'id'})
   for(const [id,album] of draft?.albums||[])store.put({id,album,before:EngineGallery.original(map.get(id))})
  }
  req.onerror=req.onblocked=reject
  req.onsuccess=()=>{
   photoDB=req.result
   photoDB.onversionchange=()=>{photoDB.close();temporaryPhotos()}
   const tx=photoDB.transaction('galleries','readonly')
   const read=tx.objectStore('galleries').getAll()
   tx.onabort=reject
   tx.oncomplete=()=>{
    try{
     for(const {id,album,before} of read.result){
      const p=map.get(id)
      if(!p||!EngineGallery.equal(before,EngineGallery.original(p)))throw Error('Состав фотографий в каталоге изменился.')
      EngineGallery.validate(p,album)
      if(!album.files.every(f=>f.blob instanceof Blob&&f.blob.size===f.size&&/^data:image\/(?:jpeg|webp|png);base64,/.test(f.thumb)))throw Error('Проверьте сохранённые фотографии.')
      albums.set(id,album)
     }
     photoStorage=true;resolve()
    }catch(e){reject(e)}
   }
  }
 })
}
function persistPhotos(ids){
 if(!ids.length)return
 if(!photoStorage||concurrent){temporaryPhotos();return}
 const tasks=ids.map(id=>({id,album:albums.get(id),before:EngineGallery.original(map.get(id))}))
 photoPending++
 pendingWrites=pendingWrites.then(()=>new Promise((resolve,reject)=>{
  if(!photoStorage||concurrent){reject();return}
  const tx=photoDB.transaction('galleries','readwrite')
  tx.oncomplete=resolve
  tx.onabort=reject
  const store=tx.objectStore('galleries')
  try{for(const t of tasks)t.album?store.put(t):store.delete(t.id)}
  catch(e){tx.abort();reject(e)}
 })).then(()=>{
  try{localStorage.setItem(photoKey,hex(crypto.getRandomValues(new Uint8Array(12))))}catch{}
 }).catch(temporaryPhotos).finally(()=>{photoPending--;savingLabel()})
}
window.addEventListener('storage',e=>{
 if(e.key===photoKey){
  concurrent=true;savingLabel()
  warn('Фото изменены в другой вкладке. Здесь автосохранение приостановлено. Перед закрытием скачайте свои правки.')
 }
})
async function photoFormat(blob){
 const bytes=new Uint8Array(await blob.slice(0,40).arrayBuffer())
 const h=String.fromCharCode(...bytes)
 if(h.startsWith('\xff\xd8\xff'))return 'jpg'
 if(h.startsWith('\x89PNG\r\n\x1a\n'))return 'png'
 if(h.startsWith('RIFF')&&h.slice(8,12)==='WEBP')return 'webp'
 if(h.slice(4,8)==='ftyp'&&/avif|avis/.test(h.slice(8)))return 'avif'
 throw Error('Поддерживаются JPG, PNG, WebP и AVIF.')
}
async function preparePhoto(file,info){
 const ext=await photoFormat(file)
 if(info&&!info.path.endsWith('.'+ext))throw Error('Расширение не совпадает с форматом файла '+info.name)
 const mime=ext==='jpg'?'image/jpeg':'image/'+ext
 // Copy bytes before the source file can be changed. Canvas is used only for the local thumbnail.
 const bytes=await file.arrayBuffer()
 const blob=new Blob([bytes],{type:mime})
 const hash=crypto.subtle?hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))):null
 const path=info?.path||'originals/'+hex(crypto.getRandomValues(new Uint8Array(16)))+'.'+ext
 const name=info?.name||file.name
 const url=URL.createObjectURL(blob)
 try{
  const img=new Image()
  img.src=url
  await img.decode()
  if(!img.naturalWidth||!img.naturalHeight)throw Error()
  const ratio=Math.min(1,420/img.naturalWidth,340/img.naturalHeight)
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio))
  canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio))
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
  const thumb=canvas.toDataURL('image/webp',.79)
  if(!thumb.startsWith('data:image/'))throw Error()
  return {path,name,size:blob.size,thumb,hash,blob}
 }catch{throw Error('Браузер не смог открыть изображение. Проверьте файл.')}
 finally{URL.revokeObjectURL(url)}
}
function editGallery(p,a){
 EngineGallery.validate(p,a)
 if(EngineGallery.equal(a,EngineGallery.original(p)))albums.delete(p.id)
 else albums.set(p.id,a)
 persistPhotos([p.id])
 if(p!==active){tabs();return}
 // Keep the text form mounted, including any unfinished changes.
 rows=matches()
 if(!rows.includes(p))rows.push(p)
 const i=rows.indexOf(p)
 $('prev').disabled=i===0;$('next').disabled=i===rows.length-1
 $('prev').previousElementSibling.textContent=`${fmt(i+1)} из ${fmt(rows.length)}`
 updateCover(p)
 renderPhotos(p)
 syncControls()
 tabs();drawList();persist(dirty?readInputs():null)
}
// A real file input covers the whole visible target, including the empty
// cover. Choosing files never depends on a scripted click or a hidden tab.
function pickerInput(id,label){
 return `<input id="${id}" type="file" aria-label="${esc(label)}" accept="image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif" multiple>`
}
function attachPicker(input,p){
 input.onchange=()=>{
  const files=Array.from(input.files)
  input.value=''
  if(files.length&&p===active)addFiles(p,files)
 }
}
function updateCover(p){
 const view=$('view')
 if(p.img){
  view.innerHTML=`<button type="button" class="thumb cover" aria-label="Увеличить превью">${thumb(p,'big')}${icon('zoom','zoom')}</button>`
  view.firstElementChild.onclick=()=>showPhoto(p,coverOf(p))
 }else{
  view.innerHTML=`<label class="picker thumb cover noPhoto" title="Добавить фото">${icon('plus')}${pickerInput('coverFiles','Добавить фото через плюс')}</label>`
  attachPicker($('coverFiles'),p)
 }
}
function bindUpload(p){
 $('photoUpload').innerHTML=`<label class="picker dropZone" id="dropZone">
 <span class="primary" id="addPhotos">${icon('plus')}Добавить фото</span>
 <span><b>Выберите файлы или перетащите их сюда</b><small>JPG, PNG, WebP, AVIF · Можно выбрать несколько</small></span>
 ${pickerInput('photoFiles','Добавить фото')}
 </label>`
 attachPicker($('photoFiles'),p)
 const zone=$('dropZone')
 const hasFiles=e=>Array.from(e.dataTransfer?.types||[]).includes('Files')
 const show=e=>{
  if(!hasFiles(e))return
  e.preventDefault()
  zone.classList.add('dropTarget')
  e.dataTransfer.dropEffect='copy'
 }
 $detail.ondragover=show
 $detail.ondragleave=e=>{if(!$detail.contains(e.relatedTarget))zone.classList.remove('dropTarget')}
 $detail.ondrop=e=>{
  zone.classList.remove('dropTarget')
  if(e.defaultPrevented||!e.dataTransfer?.files.length)return
  e.preventDefault()
  if(p===active)addFiles(p,Array.from(e.dataTransfer.files))
 }
}
async function addFiles(p,files){
 if(!files.length)return
 await working('Открываю фотографии…',async()=>{
  const a=photosOf(p),added=[],errors=[]
  const hashes=new Set(a.files.map(f=>f.hash).filter(Boolean))
  for(const [i,file] of files.entries()){
   $('taskText').textContent=`Фотография ${i+1} из ${files.length}`
   try{
    const f=await preparePhoto(file)
    if(f.hash&&hashes.has(f.hash))throw Error('Этот снимок уже добавлен.')
    hashes.add(f.hash);added.push(f)
   }catch(e){errors.push(file.name+' — '+e.message)}
  }
  if(added.length){
   const order=[...a.order,...added.map(f=>f.path)]
   if(!photoPanel)changePanel(true)
   editGallery(p,{order,cover:a.cover||order[0],files:[...a.files,...added]})
   await pendingWrites
   toast('Добавлено фото — '+added.length)
  }
  if(errors.length)dialog('Не добавлено фото — '+errors.length,`<p>${errors.map(esc).join('<br>')}</p>`)
 })
}
function changePanel(on){
 photoPanel=on
 $('specPane').hidden=on;$('photoPane').hidden=!on
 $('photosTab').setAttribute('aria-pressed',String(on))
 $('infoTab').setAttribute('aria-pressed',String(!on))
 if(on)renderPhotos(active)
 persist(dirty?readInputs():null)
}
function bindPhotos(p){
 bindUpload(p)
 $('photoCount').textContent=photosOf(p).order.length
 $('infoTab').onclick=()=>changePanel(false)
 $('photosTab').onclick=()=>changePanel(true)
 $('specPane').hidden=photoPanel;$('photoPane').hidden=!photoPanel
 $('photosTab').setAttribute('aria-pressed',String(photoPanel))
 $('infoTab').setAttribute('aria-pressed',String(!photoPanel))
 updateCover(p)
 if(photoPanel)renderPhotos(p)
}
function showPhoto(p,path){
 const a=photosOf(p),i=a.order.indexOf(path),f=picture(p,path)
 const d=$('dialog')
 if(d.releaseImage)d.releaseImage()
 const url=f.blob?URL.createObjectURL(f.blob):f.thumb
 dialog(`${p.code} · ${i+1} из ${a.order.length}`,`<img class="largePhoto" src="${url}" alt="${esc(f.name)}"><p class="filename">${esc(f.name)}</p>`,
 `<button class="icon" id="photoLeft" aria-label="Предыдущее фото" ${i?'':'disabled'}>${icon('next','flip')}</button>
 <button id="modalCover" class="primary" ${path===a.cover?'disabled':''}>${icon('star')}${path===a.cover?'Превью':'Сделать превью'}</button>
 <button class="icon" id="photoRight" aria-label="Следующее фото" ${i===a.order.length-1?'disabled':''}>${icon('next')}</button>`)
 $('photoLeft').onclick=()=>showPhoto(p,a.order[i-1])
 $('photoRight').onclick=()=>showPhoto(p,a.order[i+1])
 $('modalCover').onclick=()=>{d.close();editGallery(p,{...a,cover:path})}
 d.releaseImage=()=>{if(f.blob)URL.revokeObjectURL(url);d.releaseImage=null}
 d.onclose=()=>{d.releaseImage?.();d.onclose=null}
}
function photoCard(p,a,path,i){
 const f=picture(p,path),selected=a.cover===path,n=i+1
 const action=(act,label,content,disabled=false)=>`<button data-photo-action="${act}" title="${label}" aria-label="${label}, фото ${n}" ${disabled?'disabled':''}>${content}</button>`
 return `<div class="frame ${selected?'isCover':''}" draggable="true" data-index="${i}">
 <button class="shot" data-photo-action="zoom" title="${esc(f.name)}" aria-label="Открыть фото ${n}">
 <img src="${f.thumb}" alt="" draggable="false"><span class="number">${n}</span>
 ${selected?`<span class="coverFlag">${icon('star')}Превью</span>`:f.blob?'<span class="newFlag">Новое</span>':''}
 </button>
 <div class="photoTools">
 ${action('left','Сдвинуть влево',icon('next','flip'),!i)}
 ${action('right','Сдвинуть вправо',icon('next'),n===a.order.length)}
 <button data-photo-action="cover" aria-label="Сделать превью, фото ${n}" aria-pressed="${selected}" title="${selected?'Превью карточки':'Сделать превью'}">${icon('star')}</button>
 ${action('remove','Убрать из карточки',icon('trash'))}
 </div></div>`
}
function renderPhotos(p){
 const a=photosOf(p),pane=$('photoPane')
 $('photoCount').textContent=a.order.length
 pane.innerHTML=`${a.order.length?`<div class="guide"><span>Звезда выбирает превью. Стрелки меняют порядок. <span class="pasteHint">Вставить фото — Ctrl + V.</span></span></div>
 <div class="photoGrid">${a.order.map((path,i)=>photoCard(p,a,path,i)).join('')}</div>`:
 '<div class="empty photoEmpty">'+icon('camera')+'Первое добавленное фото станет превью. Его можно сменить.</div>'}
 ${albums.has(p.id)?`<button class="link resetPhotos" id="resetPhotos">${icon('undo')}Вернуть исходные фото</button>`:''}`
 if($('resetPhotos'))$('resetPhotos').onclick=()=>confirmPhotos('Вернуть исходные фото?',`Новые снимки ${p.code} исчезнут из редактора. Характеристики сохранятся.`,()=>editGallery(p,EngineGallery.original(p)))
 let dragging=-1
 function move(from,to){
  if(from===to||!a.order[from]||!a.order[to])return
  editGallery(p,EngineGallery.move(a,from,to))
  const moved=pane.querySelector(`[data-index="${to}"]`)
  moved.scrollIntoView({block:'nearest'});moved.querySelector('.shot').focus({preventScroll:true})
 }
 pane.onclick=e=>{
  const button=e.target.closest('button[data-photo-action]')
  if(!button)return
  const act=button.dataset.photoAction,i=Number(button.closest('.frame').dataset.index),path=a.order[i]
  if(act==='zoom')showPhoto(p,path)
  if(act==='cover'&&a.cover!==path){editGallery(p,{...a,cover:path});toast('Выбрано превью · фото '+(i+1))}
  if(act==='left'||act==='right')move(i,i+(act==='left'?-1:1))
  if(act==='remove')confirmPhotos(`Убрать фото ${i+1}?`,`${p.code} · ${picture(p,path).name}`+(path===a.cover&&a.order.length>1?' Первое оставшееся фото станет превью.':''),()=>editGallery(p,EngineGallery.remove(a,path)))
 }
 function clearDrag(){$detail.querySelectorAll('.dropTarget').forEach(el=>el.classList.remove('dropTarget'))}
 pane.ondragstart=e=>{
  const frame=e.target.closest('.frame')
  if(!frame)return
  dragging=Number(frame.dataset.index);e.dataTransfer.effectAllowed='move'
  e.dataTransfer.setData('text/plain',String(dragging))
 }
 pane.ondragover=e=>{
  e.preventDefault();clearDrag()
  const target=dragging===-1?$('dropZone'):e.target.closest('.frame')
  target?.classList.add('dropTarget')
  e.dataTransfer.dropEffect=dragging===-1?'copy':'move'
 }
 pane.ondragleave=e=>{if(!pane.contains(e.relatedTarget))clearDrag()}
 pane.ondragend=()=>{clearDrag();dragging=-1}
 pane.ondrop=e=>{
  e.preventDefault();clearDrag()
  const from=dragging;dragging=-1
  if(e.dataTransfer.files.length){if(active===p)addFiles(p,Array.from(e.dataTransfer.files));return}
  const frame=e.target.closest('.frame')
  if(frame&&from!==-1)move(from,Number(frame.dataset.index))
 }
}
function confirmPhotos(title,desc,fn){
 dialog(title,`<p>${esc(desc)}</p>`,'<button id="cancelPhoto">Отмена</button><button class="primary" id="confirmPhoto">Подтвердить</button>')
 $('cancelPhoto').onclick=()=>$('dialog').close()
 $('confirmPhoto').onclick=()=>{$('dialog').close();fn()}
}


function summary(changes,galleries){
 const entries=new Map(changes.map(c=>[c.id,c]))
 const ids=new Set([...galleries.keys(),...entries.keys()])
 return '<div class="review">'+[...ids].map(id=>{
  const p=map.get(id),a=galleries.get(id),c=entries.get(id)
  const removed=a?p.pictures.filter(f=>!a.order.includes(f.path)).length:0
  const images=a?`<span>Всего фото — ${a.order.length} · новых — ${a.files.length}${removed?' · убрано — '+removed:''}</span><span>${a.cover?'Превью — фото '+(a.order.indexOf(a.cover)+1):'Без превью'}</span>`:''
  const fields=c?Object.keys(c.after).map(k=>`<span>${esc(names[k])} · ${esc(text(c.before[k])||'—')} → ${esc(text(c.after[k]))}</span>`).join(''):''
  return `<div><b>${esc(p.sku)}</b>${images}${fields}</div>`
 }).join('')+'</div>'
}
function download(){
 if(!saveCurrent())return
 selectItem(active,rows.indexOf(active))
 if(!changedCount()){
  dialog('Пока нет правок','<p>Заполните поле, добавьте фотографии или измените превью и порядок кадров. После этого можно скачать ZIP.</p>');return
 }
 const changes=Array.from(edits.values())
 working('Собираю архив с оригиналами…',async()=>{
  const bundle=EngineGallery.entries({format,changes},albums,map)
  const archive=await EngineZip.pack(bundle)
  const date=new Date().toISOString().slice(0,19).replace(/[T:]/g,'-')
  const url=URL.createObjectURL(archive)
  dialog('Скачать правки',`<p>Изменено карточек — ${changedCount()}. ${fileCount()?'Новых фото в ZIP — '+fileCount()+'. Оригиналы включены в архив.':'Новых фото в ZIP нет. Чтобы приложить снимки, нажмите «Добавить фото» в карточке.'}</p>${summary(changes,albums)}`,
    `<button id="download" class="primary">${icon('down')}Скачать ZIP · ${sizeMB(archive.size)}</button>`)
  const d=$('dialog')
  d.onclose=()=>{setTimeout(()=>URL.revokeObjectURL(url),60000);d.onclose=null}
  $('download').onclick=()=>{
   const link=document.createElement('a')
   link.download='Agregatka_engines_'+date+'.zip'
   link.href=url
   document.body.append(link);link.click();link.remove();d.close()
  }
 })
}
async function loadFile(file){
 if(!file||!saveCurrent())return
 await working('Проверяю файл…',async()=>{
  let doc,incoming=new Map()
  if(/\.json$/i.test(file.name)){
   if(file.size>14000000)throw Error('Файл JSON слишком большой.')
   doc=JSON.parse(await file.text())
  }else{
   const files=await EngineZip.unpack(file)
   let n=0
   const result=await EngineGallery.unpack(files,map,albums,(blob,info)=>{
    $('taskText').textContent=`Открываю фото ${++n} из ${files.size-2}`
    return preparePhoto(blob,info)
   })
   doc=result.changes;incoming=result.albums
  }
  const {combined,added}=validateFile(doc)
  if(!added&&!incoming.size){toast('Новых правок нет');return}
  dialog('Загрузить правки?',`<p>Новых значений — ${added}. Изменённых галерей — ${incoming.size}. Текущие правки сохранятся.</p>${summary(doc.changes,incoming)}`,
    '<button id="cancel">Отмена</button><button class="primary" id="accept">Загрузить</button>')
  $('cancel').onclick=()=>$('dialog').close()
  $('accept').onclick=()=>{
   $('dialog').close()
   edits=combined
   for(const [id,a] of incoming)albums.set(id,a)
   persistPhotos([...incoming.keys()])
   photoPanel=!!incoming.size
   switchGroup('edited')
   if(incoming.size)selectItem(map.get(incoming.keys().next().value))
   toast('Правки загружены')
  }
 })
}
$('file').onchange=e=>{const file=e.target.files[0];e.target.value='';loadFile(file)}
$('export').onclick=download
document.addEventListener('paste',e=>{
 if(!active||busyTask||$('dialog').open||$detail.getClientRects().length===0)return
 const files=Array.from(e.clipboardData?.files||[]).filter(f=>f.type.startsWith('image/'))
 if(!files.length)return
 e.preventDefault()
 addFiles(active,files)
})
for(const type of ['dragover','drop'])window.addEventListener(type,e=>{
 if(e.dataTransfer?.types.includes('Files'))e.preventDefault()
})
async function initEditor(){
 busy('Открываю каталог…')
 try{await restorePhotos()}catch(e){
  for(const [id,album] of draft?.albums||[])if(!albums.has(id))albums.set(id,album)
  if(e?.message&&e?.name==='Error')warn(e.message+' Скачайте резервную копию перед изменениями.')
 }
 try{begin()}finally{busy('')}
}
initEditor()
