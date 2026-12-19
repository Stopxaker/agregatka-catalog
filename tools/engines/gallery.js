
const EngineGallery=(()=>{
 const version='agregatka-photos-v1'
 const original=p=>({order:p.pictures.map(x=>x.path),cover:p.pictures[0]?.path??null,files:[]})
 const state=a=>({order:a.order,cover:a.cover})
 const equal=(a,b)=>a?.cover===b?.cover&&Array.isArray(a?.order)&&a.order.length===b.order.length&&a.order.every((v,i)=>v===b.order[i])
 function move(a,from,to){
  if(from===to||!a.order[from]||!a.order[to])return a
  const order=a.order.slice()
  order.splice(to,0,order.splice(from,1)[0])
  return {...a,order}
 }
 function remove(a,path){
  const order=a.order.filter(k=>k!==path)
  return {order,cover:a.cover===path?order[0]??null:a.cover,files:a.files.filter(x=>x.path!==path)}
 }
 function validate(p,a){
  const old=original(p),bad=()=>{throw Error('Проверьте состав и порядок фотографий для '+p.sku)}
  if(!Array.isArray(a?.order)||!Array.isArray(a.files))bad()
  const paths=new Set(a.order)
  if(paths.size!==a.order.length||(paths.size?!paths.has(a.cover):a.cover!==null))bad()
  const filenames=new Set()
  for(const entry of a.files){
   if(!entry||typeof entry.path!=='string'||!/^originals\/[a-zA-Z0-9_-]{1,180}\.(?:jpg|png|webp|avif)$/.test(entry.path)||
      !paths.has(entry.path)||filenames.has(entry.path)||typeof entry.name!=='string'||!entry.name||
      !Number.isSafeInteger(entry.size)||entry.size<=0)bad()
   filenames.add(entry.path)
  }
  for(const ref of paths)if(!old.order.includes(ref)&&!filenames.has(ref))bad()
  return a
 }
 const strip=({path,name,size})=>({path,name,size})
 function manifest(p,a){
  const {id,sku,code}=p
  validate(p,a)
  return {id,sku,code,before:state(original(p)),after:state(a),files:a.files.map(strip)}
 }
 function entries(changes,albums,lookup){
  const json=obj=>new Blob([JSON.stringify(obj,null,2)],{type:'application/json'})
  const result=[{name:'changes.json',blob:json(changes)}],galleries=[]
  for(const [id,a] of albums){
   const p=lookup.get(id)
   galleries.push(manifest(p,a))
   for(const f of a.files){
    if(f.blob?.size!==f.size)throw Error('Нет оригинала '+f.name)
    result.push({name:f.path,blob:f.blob})
   }
  }
  result.push({name:'photos.json',blob:json({format:version,galleries})})
  return result
 }
 async function unpack(files,lookup,current,prepare){
  async function json(name){
   const entry=files.get(name)
   if(!entry||entry.size>24*1024*1024)throw Error('Нет корректного файла '+name)
   return JSON.parse(await entry.text())
  }
  const doc=await json('photos.json'),changes=await json('changes.json')
  if(doc?.format!==version||!Array.isArray(doc.galleries)||doc.galleries.length>lookup.size)throw Error('Выберите архив фотографий Agregatka.')
  const seen=new Set(),used=new Set(['changes.json','photos.json']),albums=new Map()
  for(const row of doc.galleries){
   const p=lookup.get(row?.id)
   if(!p||seen.has(p.id)||p.sku!==row.sku||p.code!==row.code)throw Error('Маркировка или артикул не совпадает с каталогом.')
   seen.add(p.id)
   const start=original(p)
   if(!equal(row.before,start))throw Error(p.sku+' — исходные фотографии уже изменились.')
   const a=validate(p,{order:row.after?.order,cover:row.after?.cover,files:row.files})
   const local=current.get(p.id)
   if(local&&!equal(local,a))throw Error(p.sku+' — в браузере уже другой порядок или состав фото. Перед загрузкой сохраните текущие правки и отмените изменения фото этой карточки.')
   const restored=[]
   for(const info of a.files){
    const blob=files.get(info.path)
    if(used.has(info.path)||!blob||blob.size!==info.size)throw Error('Проверьте оригинал '+info.name)
    used.add(info.path)
    const result=await prepare(blob,strip(info))
    if(local){
     const f=local.files.find(x=>x.path===info.path)
     if(!f||f.size!==info.size||f.name!==info.name||f.hash!==result.hash)throw Error('Файл в архиве отличается от локального снимка для '+p.sku)
    }
    restored.push(result)
   }
   if(!local&&!equal(start,a))albums.set(p.id,{...a,files:restored})
  }
  if(used.size!==files.size)throw Error('В архиве есть лишние файлы.')
  return {changes,albums}
 }
 return {original,equal,move,remove,validate,manifest,entries,unpack}
})()
if(typeof module!=='undefined')module.exports=EngineGallery
