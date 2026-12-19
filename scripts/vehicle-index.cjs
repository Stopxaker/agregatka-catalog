// Build the guide and the interactive picker from the very same associations.
// Row numbers refer to the search arrays, never to the order of the product grid.
const {makeOf,inModel}=require('./guide-links.cjs')
const legacy=require('./legacy-generation-ids.json')
const crypto=require('node:crypto')
function generationId(file,model,gen){
 const id=legacy[file]?.[model+'|'+(gen||'')]
 return id!==undefined?'g-'+id:'g-v'+crypto.hash('sha256',JSON.stringify([file,model,gen])).slice(0,12)
}
module.exports=function vehicleIndex(vehicles,engines,gears){
 const byMake=rows=>Map.groupBy(rows.map((row,i)=>({row,i})),x=>x.row[0])
 const motors=byMake(engines),boxes=byMake(gears)
 return vehicles.map(({name,file,data})=>{
  const make=makeOf(name),cars=typeof data[0]==='string'?[data]:data
  const models=[...Map.groupBy(cars,r=>r[0])].map(([model,variants])=>{
   const gens=[...new Set(variants.map(v=>v[1]))].map(g=>[g,generationId(file,model,g)])
   const linked=(index,gear)=> (index.get(make)||[]).filter(({row:r})=>
    inModel(make,r[1],model,gear?'':r[5]||r[3])).map(x=>x.i)
   return [model,gens,linked(motors,false),linked(boxes,true)]
  })
  return [make,file,models]
 })
}
module.exports.generationId=generationId
