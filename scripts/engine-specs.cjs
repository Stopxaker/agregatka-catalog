// Production years and metric horsepower refer to a vehicle application, never
// to the donor. A model's generation years alone are not evidence of fitment.
const reviewed=require('./engine-specs.json')
const generations=require('./generations.json')
const key=(make,model,code)=>[make,model,code].join('|')
const powers=text=>[...String(text).matchAll(/(?:^|[^\d.,–-])(\d{2,4})\s*л\.\s*с\./ig)].map(m=>Number(m[1]))
function years(text){
 const period=String(text).match(/\b((?:19|20)\d{2})\s*[-–]\s*(?:\d\d\.)?((?:19|20)\d{2})\b/)
 return period?[+period[1],+period[2]]:[0,0]
}
module.exports=function engineSpecs(rows,applications){
 const versions=new Map(),notes=new Map(),periods=new Map()
 for(const [make,model,code,from,to,hp,trim,source] of reviewed){
  const id=key(make,model,code)
  if(!/^https:\/\//.test(source)||!Number.isInteger(from)||!Number.isInteger(to)||from<1900||from>to||to>2099||
    (hp!==null&&(!Number.isInteger(hp)||hp<10||hp>3000)))throw Error('Invalid application '+id)
  const list=versions.get(id)||[]
  const value=[from,to,hp||0]
  if(trim)value.push(trim.toLowerCase())
  if(list.some(v=>v.join()===value.join()))throw Error('Duplicate application '+id)
  list.push(value)
  versions.set(id,list)
 }
 for(const p of generations)for(const model of p.rows)for(const [code,,,text] of p.engines)
  notes.set(key(p.brand,model,code),powers(text))
 for(const f of applications)if(f.sourcePeriod&&f.source&&f.sourceScope!=='review'&&!f.referenceOnly){
  const range=years(f.sourcePeriod)
  if(range[0])periods.set(key(f.brand,f.model,f.code),range)
 }
 // Keep row order, including placeholders. This compresses repeated values
 // without sending a separate string key for each application to the browser.
 const index=Array(rows.length).fill(0)
 rows.forEach(([brand,model,code,spec,url,detail],i)=>{
  if(applications[i]?.sourceScope==='review')return
  const id=key(brand,model,code)
  const text=detail||spec
  const values=versions.get(id)
  if(values){
   // Preserve powers stated in a fitment without assuming the same year range.
   const additional=powers(text).filter(n=>!values.some(v=>v[2]===n))
   index[i]=values.concat(additional.map(n=>[0,0,n]))
   return
  }
  const [from,to]=periods.get(id)||years(text)
  const hp=[...new Set([...powers(text),...notes.get(id)||[]])]
  if(from||hp.length)index[i]=(hp.length?hp:[0]).map(n=>[from,to,n])
 })
 return index
}
