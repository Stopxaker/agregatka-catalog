// The same offer rule protects records from consolidation and drives the catalog filter.
const hasOffer = p => Boolean(p.stockItem || p.price > 0 || p.thumbnail || p.photos.length)
// Keep source records intact. Collapse reference records only, never two offers.
module.exports=function consolidate(items){
 const redirects=new Map(),products=[]
 const separate=new Set(['EP6','DCBE','198A4000','CNKA','CUPA','A25A-FXS'])
 function key(p){
  const litres=p.volume.match(/^\d+[.,]\d+/)?.[0].replace(',','.')
  return separate.has(p.code)||!litres?p.url:p.code+'|'+litres
 }
 const urls=new Set(items.map(p=>p.url))
 for(const group of Map.groupBy(items,key).values()){
  const offers=group.filter(hasOffer)
  if(offers.length>1){products.push(...group);continue}
  const main=offers[0]||group[0]
  const merged=group.length>1
  // A price change must not change the public SKU or the canonical address.
  const sharedPage=merged&&!main.stockItem
  const url=sharedPage?'dvs-'+main.code.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.html':main.url
  if(url!==main.url&&urls.has(url))throw Error('URL collision '+url)
  const fitments=group.flatMap(p=>p.fitments)
  for(const old of [...group,...fitments].map(p=>p.url)){
   if(old===url)continue
   if(!/^[a-z0-9-]+\.html$/.test(old)||redirects.has(old)&&redirects.get(old)!==url)throw Error(old)
   redirects.set(old,url)
  }
  const makes=[...new Set([...main.brand.replace('VAG (','').replace(')','').split(' / '),...fitments.map(f=>f.brand)])]
  const p={...main,url,fitments:fitments.map(f=>({...f,url}))}
  if(merged){
   p.brand=makes.join(' / ')
   if(sharedPage){
    p.models=fitments.map(f=>f.brand+' '+f.model).join(', ')
    p.id=url.slice(0,-5).toUpperCase()
   }
  }
  products.push(p)
 }
 const targets=new Set(products.map(p=>p.url))
 if(targets.size!==products.length||new Set(products.map(p=>p.id)).size!==products.length)throw Error('Duplicate target')
 for(const [old,to] of redirects)if(targets.has(old)||!targets.has(to))throw Error(old)
 return {products,redirects}
}
module.exports.hasOffer=hasOffer
