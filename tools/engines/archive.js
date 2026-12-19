// Portable ZIP32, method 0. Only our own flat manifests and original photos are accepted.
const EngineZip=(()=>{
  const local=0x04034b50,central=0x02014b50,end=0x06054b50,utf8=0x800
  const maxBytes=0xffffffff,maxFiles=0xffff,chunk=1024*1024
  const encoder=new TextEncoder()
  const mime={json:'application/json',jpg:'image/jpeg',jpeg:'image/jpeg',jfif:'image/jpeg',
    png:'image/png',webp:'image/webp',avif:'image/avif',gif:'image/gif',bmp:'image/bmp',
    heic:'image/heic',heif:'image/heif',tiff:'image/tiff',tif:'image/tiff'}
  const table=Uint32Array.from({length:256},(_,c)=>{
    for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)
    return c
  })
  function check(condition,message='Архив повреждён или создан в другом формате. Выберите ZIP из редактора Agregatka.'){
    if(!condition)throw Error(message)
  }
  function checkSize(n){
    check(n<maxBytes,'ZIP должен быть меньше 4 ГБ. Разделите фотографии на несколько выгрузок.')
  }
  function nameBytes(name,seen){
    check(typeof name==='string'&&(
      name==='changes.json'||name==='photos.json'||
      (/^originals\/[A-Za-z0-9_-]{1,180}\.[A-Za-z0-9]{1,10}$/.test(name)&&
       !/^originals\/(?:con|nul|prn|aux|com[0-9]|lpt[0-9])\./i.test(name))
    ),'В архиве недопустимое имя файла.')
    const key=name.toLowerCase()
    check(!seen.has(key),'В архиве повторяется имя файла.')
    seen.add(key)
    return encoder.encode(name)
  }
  async function bytes(blob,start,size){
    check(start>=0&&size>=0&&start+size<=blob.size)
    let data
    try{data=new Uint8Array(await blob.slice(start,start+size).arrayBuffer())}
    catch{throw Error('Не удалось прочитать файл. Выберите его заново.')}
    check(data.length===size)
    return data
  }
  async function crc32(blob){
    let crc=-1
    for(let pos=0;pos<blob.size;pos+=chunk){
      const data=await bytes(blob,pos,Math.min(chunk,blob.size-pos))
      for(let i=0;i<data.length;i++)crc=table[(crc^data[i])&255]^(crc>>>8)
    }
    return (crc^-1)>>>0
  }
  function header(length,tag){
    const data=new Uint8Array(length)
    const v=new DataView(data.buffer)
    v.setUint32(0,tag,true)
    return {data,u16:(at,n)=>v.setUint16(at,n,true),u32:(at,n)=>v.setUint32(at,n,true)}
  }
  function reader(data){
    const v=new DataView(data.buffer,data.byteOffset,data.byteLength)
    return {u16:at=>v.getUint16(at,true),u32:at=>v.getUint32(at,true)}
  }
  async function pack(entries){
    check(Array.isArray(entries)&&entries.length>0&&entries.length<maxFiles,'Для ZIP нужно от 1 до 65 534 файлов.')
    const seen=new Set(),parts=[],directory=[]
    const now=new Date()
    const time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1)
    const date=((Math.min(2107,Math.max(1980,now.getFullYear()))-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate()
    let offset=0,dirSize=0,total=22
    const files=entries.map(entry=>{
      check(entry?.blob instanceof Blob,'Не удалось найти оригинал. Загрузите фотографию заново.')
      const name=nameBytes(entry.name,seen)
      total+=30+46+2*name.length+entry.blob.size
      checkSize(total)
      return {name,blob:entry.blob}
    })
    for(const {name,blob} of files){
      const h=header(30+name.length,local)
      h.u16(4,20);h.u16(6,utf8);h.u16(10,time);h.u16(12,date)
      h.u32(14,await crc32(blob));h.u32(18,blob.size);h.u32(22,blob.size);h.u16(26,name.length)
      h.data.set(name,30)
      const c=header(46+name.length,central)
      c.u16(4,20);c.data.set(h.data.subarray(4,30),6)
      c.u32(42,offset);c.data.set(name,46)
      parts.push(h.data,blob);directory.push(c.data)
      offset+=h.data.length+blob.size
      dirSize+=c.data.length
    }
    const e=header(22,end)
    e.u16(8,files.length);e.u16(10,files.length);e.u32(12,dirSize);e.u32(16,offset)
    return new Blob([...parts,...directory,e.data],{type:'application/zip'})
  }
  async function unpack(blob){
    check(blob instanceof Blob&&blob.size>=22)
    checkSize(blob.size)
    const e=reader(await bytes(blob,blob.size-22,22))
    const count=e.u16(10),size=e.u32(12),start=e.u32(16)
    check(e.u32(0)===end&&e.u32(4)===0&&e.u16(20)===0)
    check(count>0&&count<maxFiles&&e.u16(8)===count)
    // The longest permitted path is 201 bytes. Limit memory before reading the directory.
    check(start+size+22===blob.size&&size>=count*46&&size<=count*(46+201))
    const directory=await bytes(blob,start,size)
    const result=new Map(),seen=new Set()
    let cursor=0,offset=0
    for(let i=0;i<count;i++){
      check(cursor+46<=directory.length)
      const c=reader(directory.subarray(cursor))
      const length=c.u16(28),n=c.u32(24)
      check(c.u32(0)===central&&c.u32(42)===offset&&c.u16(6)<=20)
      check((c.u16(8)&~utf8)===0&&c.u16(10)===0&&c.u32(20)===n)
      check(c.u32(30)===0&&c.u16(34)===0)
      check(length>0&&length<=201&&cursor+46+length<=directory.length)
      const name=String.fromCharCode(...directory.subarray(cursor+46,cursor+46+length))
      const encoded=nameBytes(name,seen)
      check(offset+30+length+n<=start)
      const h=await bytes(blob,offset,30+length)
      check(reader(h).u32(0)===local)
      // Local and directory entries must describe exactly the same bytes and name.
      check(h.subarray(4,30).every((v,k)=>v===directory[cursor+6+k]))
      check(h.subarray(30).every((v,k)=>v===encoded[k]))
      const ext=name.slice(name.lastIndexOf('.')+1).toLowerCase()
      offset+=h.length
      const file=blob.slice(offset,offset+n,Object.hasOwn(mime,ext)?mime[ext]:'application/octet-stream')
      check(await crc32(file)===c.u32(16),'Файл '+name+' повреждён. Скачайте архив ещё раз.')
      result.set(name,file)
      offset+=n
      cursor+=46+length
    }
    check(cursor===directory.length&&offset===start)
    return result
  }
  return {pack,unpack}
})()
if(typeof module!=='undefined')module.exports=EngineZip
