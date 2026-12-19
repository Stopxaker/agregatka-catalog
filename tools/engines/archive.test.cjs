const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const EngineZip=require('./archive.js')
const file=(name,contents)=>({name,blob:new Blob([contents])})
const entries=[
  file('changes.json','{"warehouse":"Владивосток"}'),
  file('photos.json','{"originalName":"двигатель №1.jpeg"}'),
  file('originals/abc_12-x.JPEG',Uint8Array.of(0xff,0xd8,0x00,0x80,0xff,0xd9)),
  file('originals/0001.webp','123456789')
]
test('Archive preserves order, UTF-8 manifest and exact opaque image bytes',async t=>{
  const zip=await EngineZip.pack(entries)
  assert.equal(zip.type,'application/zip')
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'agregatka-zip-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  const filename=path.join(dir,'данные.zip')
  fs.writeFileSync(filename,await zip.bytes())
  for(const blob of [zip,await fs.openAsBlob(filename)]){
    const files=await EngineZip.unpack(blob)
    assert.deepEqual([...files.keys()],entries.map(e=>e.name))
    for(const entry of entries)assert.deepEqual(await files.get(entry.name).bytes(),await entry.blob.bytes())
    assert.equal(files.get('originals/abc_12-x.JPEG').type,'image/jpeg')
    assert.equal(files.get('originals/0001.webp').type,'image/webp')
    assert.equal(files.get('photos.json').type,'application/json')
  }
  const bytes=Buffer.from(await zip.bytes())
  const name=bytes.indexOf('originals/0001.webp')
  assert.equal(bytes.readUInt32LE(name-30+14),0xcbf43926)
  assert.equal(bytes.readUInt16LE(name-30+6),0x800)
})
test('Pack and unpack CRC are chunked. Large photo content does not need a full buffer',async()=>{
  let reads=0
  class ChunkOnly extends Blob{
    async arrayBuffer(){throw Error('Whole blob read')}
    slice(start,stop,type){
      const part=super.slice(start,stop,type)
      if(part.size>1024*1024)return new ChunkOnly([part],{type})
      reads++
      return part
    }
  }
  const photo=new ChunkOnly([new Uint8Array(2*1024*1024).fill(159),Uint8Array.of(32,41)])
  const zip=await EngineZip.pack([{name:'originals/large.png',blob:photo}])
  assert.equal(reads,3)
  const files=await EngineZip.unpack(new ChunkOnly([zip]))
  const roundTrip=files.get('originals/large.png')
  assert.equal(roundTrip.size,photo.size)
  assert.deepEqual(await roundTrip.slice(-2).bytes(),Uint8Array.of(32,41))
})
test('Reject paths outside allowed format, repetitions and impossible ZIP32 sizes',async()=>{
  for(const name of ['../test.jpg','originals/..','originals/../x.png','originals/а.jpg','x.png',
    'originals/aux.gif','originals/CON.jpg','originals/safe.jpg.exe','originals/ex\\evil.bmp',
    'originals/a.bin\x00.png','originals/'+'a'.repeat(181)+'.png']){
    await assert.rejects(EngineZip.pack([file(name,'x')]),/имя файла/)
  }
  await assert.rejects(EngineZip.pack([entries[0],entries[0]]),/повторяется/)
  await assert.rejects(EngineZip.pack([file('originals/A.jpg','1'),file('originals/a.JPG','2')]),/повторяется/)
  await assert.rejects(EngineZip.pack([]))
  await assert.rejects(EngineZip.pack(Array(65535).fill(entries[0])))
  class Huge extends Blob {get size(){return 0xffffffff}}
  await assert.rejects(EngineZip.pack([{name:'originals/1.jpeg',blob:new Huge()}]),/4 ГБ/)
})
test('Reject corrupt bytes, mismatched names, paths, flags, overlapping offsets and truncation',async()=>{
  const base=await EngineZip.pack([file('originals/11.jpg','abc'),file('originals/12.jpg','def')])
  const data=Buffer.from(await base.bytes())
  const dir=data.readUInt32LE(data.length-6)
  const last=dir+46+'originals/11.jpg'.length
  async function reject(tamper,re){
    const corrupt=Buffer.from(data)
    tamper(corrupt)
    await assert.rejects(EngineZip.unpack(new Blob([corrupt])),re)
  }
  await reject(d=>{d[d.indexOf('abc')]^=1},/повреждён/)
  await reject(d=>d.write('originals/13.jpg',30))
  await reject(d=>d.write('originals/11.jpg',last+46),/повторяется/)
  await reject(d=>d.write('originals/../jpg',dir+46),/имя файла/)
  await reject(d=>d.writeUInt32LE(0,last+42))
  await reject(d=>d.writeUInt16LE(1,dir+8))
  await reject(d=>d.writeUInt16LE(8,dir+10))
  await reject(d=>d.writeUInt16LE(65535,dir+28))
  await reject(d=>d.writeUInt32LE(0xfffffffe,dir+20))
  await reject(d=>d.writeUInt32LE(0xffffffff,d.length-6))
  for(const n of [0,20,21,22,base.size-1])await assert.rejects(EngineZip.unpack(base.slice(0,n)))
})
