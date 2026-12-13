const fs=require('fs'),sharp=require('sharp'),hash=b=>require('crypto').hash('sha256',b)
sharp.cache(false);sharp.concurrency(2)
process.chdir(__dirname+'/..')
const sources=require('./catalog.json').products
const out='assets/media/'
fs.mkdirSync(out,{recursive:true})
const map={},done=new Map()
async function processAsset(file,thumb){
 const bytes=fs.readFileSync(file),k=hash(bytes).slice(0,16)+(thumb?'-small':'')
 if(done.has(k))return done.get(k)
 const base=out+k,webp=base+'.webp',avif=base+'.avif'
 const img=sharp(bytes).rotate().resize({width:thumb?800:1600,height:thumb?600:1400,fit:'inside',withoutEnlargement:true})
 if(!fs.existsSync(webp)||!await sharp(webp).metadata().catch(()=>false))await img.clone().webp({quality:88,effort:4}).toFile(webp)
 const meta=await sharp(webp).metadata()
 const item={webp,width:meta.width,height:meta.height}
 if(thumb){
 if(!fs.existsSync(avif))await img.clone().avif({quality:66,effort:4}).toFile(avif)
 const a=await img.clone().removeAlpha().raw().toBuffer(),b=await sharp(avif).removeAlpha().raw().toBuffer()
 let err=0;for(let i=0;i<a.length;i++)err+=(a[i]-b[i])**2
 if(a.length===b.length&&err/a.length<50&&fs.statSync(avif).size<fs.statSync(webp).size)item.avif=avif
 }else if(file.endsWith('.png')){
 const exact=base+'-exact.webp'
 if(!fs.existsSync(exact)||!await sharp(exact).metadata().catch(()=>false))await sharp(bytes).webp({lossless:true,effort:0}).toFile(exact)
 const raw=x=>sharp(x).ensureAlpha().raw().toBuffer()
 if((await raw(bytes)).equals(await raw(exact)))item.exact=exact
 }
 done.set(k,item);return item
}
;(async()=>{
 for(const e of sources)if(e.thumbnail)map['small:'+e.thumbnail]=await processAsset(e.thumbnail,true)
 for(const e of sources)for(const p of e.photos||[]){map[p]=await processAsset(p,false)}
 fs.writeFileSync('scripts/media.json',JSON.stringify(map))
 console.log(Object.keys(map).length,Object.values(map).filter(x=>x.avif).length,Object.values(map).filter(x=>x.exact).length)
})().catch(e=>{console.error(e);process.exitCode=1})


