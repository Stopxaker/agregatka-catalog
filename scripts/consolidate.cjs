// Explicit membership, frozen public address and primary record. New SKUs
// stay independent until catalog staff review the actual application.
const families = require('./engine-families.json')
const byMember = new Map()
const valid = name => /^[a-z0-9-]+\.html$/.test(name)
for (const family of families) {
  if (!family.basis || !valid(family.url) || !family.members.includes(family.primary)) throw Error('Invalid family '+family.url)
  for (const id of family.members) {
    if (byMember.has(id)) throw Error('Duplicate membership '+id)
    byMember.set(id,family)
  }
}
function hasOffer(p) {
  return !!p.stockItem || p.price > 0 || ['В наличии','В пути'].includes(p.status)
}
function consolidate(items) {
  const products=[], redirects=new Map()
  const ids=new Set(items.map(p=>p.id))
  for (const family of families)if(!ids.has(family.primary)&&family.members.some(id=>ids.has(id)))
    throw Error('Missing family primary '+family.url)
  function register(item,rows,identity) {
    const {url,id}=identity
    const fitments=rows.flatMap(p=>p.fitments)
    const previous = rows.flatMap(p => p.legacyUrls || [])
    for (const old of new Set([...rows,...fitments].map(p=>p.url).concat(previous))) {
      if (old===url) continue
      if (!valid(old) || redirects.has(old)&&redirects.get(old)!==url) throw Error('Ambiguous old URL '+old)
      redirects.set(old,url)
    }
    const p={...item,url,id,fitments:fitments.map(f=>({...f,url}))}
    if (rows.length>1) {
      p.brand=[...new Set([...item.brand.replace('VAG (','').replace(')','').split(' / '),...fitments.map(f=>f.brand)])].join(' / ')
      if (item.id!==id && !item.offerMake) p.models=fitments.map(f=>f.brand+' '+f.model).join(', ')
    }
    products.push(p)
    return p
  }
  for (const [family,rows] of Map.groupBy(items,p=>byMember.get(p.id)||p).entries()) {
    if (!family.members) { register(family,rows,family); continue }
    const primary=rows.find(p=>p.id===family.primary)
    if (!primary || rows.length!==family.members.length || rows.some(p=>p.code!==family.code))
      throw Error('Review changed family '+family.url)
    // Keep the published SKU on the primary record. A new offer gets its
    // own source address instead of replacing that SKU or inheriting its price.
    const extra=rows.filter(p=>p!==primary&&hasOffer(p))
    const main=register(primary,rows.filter(p=>!extra.includes(p)),family)
    if (extra.length) {
      const entries=[main,...extra.map(p=>register(p,[p],p))]
      for (const entry of entries) entry.versions=entries.filter(p=>p!==entry).map(({id,url,brand})=>({id,url,brand}))
    }
  }
  const targets=new Set(products.map(p=>p.url))
  if (targets.size!==products.length||new Set(products.map(p=>p.id)).size!==products.length)throw Error('Duplicate target')
  for (const [old,to] of redirects)if(targets.has(old)||!targets.has(to))throw Error(old)
  return {products,redirects}
}
module.exports=consolidate
module.exports.hasOffer=hasOffer
