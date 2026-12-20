// Offline only. One export per period, with no form text, names or contact data.
const { readFileSync } = require('node:fs')
const enumValue = (x, allowed) => allowed.includes(x) ? x : 'unknown'
const device = x => enumValue(x,['mobile','desktop'])
const engine = x => enumValue(x,['google','yandex'])
const count = (groups,key) => groups.set(key,(groups.get(key)||0)+1)
function canonical(url){
 try {
  const u=new URL(url,'https://agregatka77.ru/')
  return u.hostname==='agregatka77.ru' ? u : null
 } catch { return null }
}
function inspect({pages=[],vitals=[],requests=[],outcomes=[]}){
 const index=new Map(), samples=new Map(), leads=new Map(), baselines=new Map()
 const limits={LCP:2500,INP:200,CLS:0.1}
 const templates=['home','catalog','product_photo','product_reference','guide','delivery','contacts']
 function baseline(build){
  if(!baselines.has(build)){
   const groups=new Map()
   for(const t of templates)for(const d of ['mobile','desktop'])for(const metric of Object.keys(limits))
    groups.set([t,d,metric].join('/'),[])
   baselines.set(build,groups)
  }
  return baselines.get(build)
 }
 for(const {url,selected,system} of pages){
  const u=canonical(url)
  if(!u)continue
  const type=['make','model','gen','q','code','scope','drive','engine','type','page','min','max','ready','priced','sort','size','fit','version'].some(k=>u.searchParams.has(k))
   ? 'filtered' : u.search?'other_params':'plain'
  const choice=selected&&canonical(selected)
  const expected=u.pathname==='/spravochnik/'?'/spravochnik/index.html':u.pathname.replace(/^\/((?:dvigateli\/|kpp\/|baza-znaniy\/)?)index\.html$/,'/$1')
  const result=!selected?'unreported':choice?.protocol==='https:'&&choice.pathname===expected&&!choice.search?'canonical':'different'
  count(index,[engine(system),type,result].join('/'))
 }
 for(const {name,score,template,device:d,origin,navigation,build} of vitals){
  if(!['LCP','INP','CLS'].includes(name)||!Number.isFinite(score)||score<0)continue
  const id=[enumValue(template,templates),
   device(d),enumValue(origin,['search','internal','other']),
   enumValue(navigation,['navigate','reload','back-forward','back-forward-cache','prerender','restore']),name].join('/')
  if(!samples.has(id))samples.set(id,[])
  const value=name==='CLS'?score/1000:score
  samples.get(id).push(value)
  const release=typeof build==='string'&&/^[a-f0-9]{10}-[a-f0-9]{10}$/.test(build)?build:'unversioned'
  baseline(release).get([template,d,name].join('/'))?.push(value)
 }
 if(!baselines.size)baseline('unversioned')
 const results=new Map(),used=new Set()
 const key=r=>{
  const channel=enumValue(r.channel||r.form_type,['vin','callback','chat','phone'])
  const external=['phone','chat'].includes(channel)
  const id=external?r.provider_id:r.request_id
  return channel!=='unknown'&&typeof id==='string'&&id ? (external?channel:'form')+'/'+id : null
 }
 for(const row of outcomes){
  const id=key(row)
  if(!id)continue
  const status=enumValue(row.status,['open','won','lost'])
  results.set(id, results.has(id)&&results.get(id)!==status?'conflict':status)
 }
 let skipped=0
 for(const row of requests){
  const f=row.fields||row,a=f.attribution||{}
  const id=key({...f,request_id:row.request_id})
  if(!id||used.has(id)){skipped++;continue}
  used.add(id)
  const source=enumValue(a.source,['google','yandex','other','direct'])
  const route=a.search===true?'internal_search':a.search===false?(a.first_sku?'product_entry':'other_entry'):'unknown'
  const channel=enumValue(f.channel||f.form_type,['vin','callback','chat','phone'])
  count(leads,[source,device(a.device),route,channel,results.get(id)||'unmatched'].join('/'))
 }
 return {
  fieldVitals:Object.fromEntries([...baselines].map(([version,groups])=>[version,Object.fromEntries(
   [...groups].map(([key,values])=>{
    const limit=limits[key.split('/').at(-1)], n=values.length
    const p75=n?values.sort((a,b)=>a-b)[Math.ceil(.75*n)-1]:null
    return [key,{n,p75,limit,status:!n?'no_data':n<30?'small_sample':p75<=limit?'ok':'over_limit'}]
   })
  )])),
  canonical:Object.fromEntries(index),sales:Object.fromEntries(leads),skipped,
  performance:Object.fromEntries(Array.from(samples,([key,values])=>{
   const n=values.length
   values.sort((a,b)=>a-b)
   return [key,{n,p75:values[Math.ceil(.75*n)-1],smallSample:n<30}]
  }))
 }
}
if(require.main===module){
 const input=JSON.parse(readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''))
 console.log(JSON.stringify(inspect(input),null,2))
}
module.exports=inspect
