// Explicit membership, legacy address and primary record. New SKUs
// stay independent until catalog staff review the actual application.
const families = require('./engine-families.json')
const byMember = new Map()
const valid = name => /^[a-z0-9-]+\.html$/.test(name)
for (const family of families) {
  if (!family.basis || !valid(family.url) || !family.members.includes(family.primary)) throw Error('Invalid family '+family.url)
  for (const id of family.separate || []) {
    if (id===family.primary || !family.members.includes(id)) throw Error('Invalid standalone SKU '+id)
  }
  for (const id of family.members) {
    if (byMember.has(id)) throw Error('Duplicate membership '+id)
    byMember.set(id,family)
  }
}
function hasOffer(p) {
  // A gearbox price alone does not confirm a particular engine and drive.
  const priced = p.price > 0 && (p.type !== 'transmission' || !!p.offerEngine || !!p.offerDrive)
  return !!p.stockItem || priced || ['В наличии','В пути'].includes(p.status)
}
// Keep the internal id for photos, family membership and old links.
// One public article belongs to the whole listing, regardless of the active filter.
function engineSku(item,family) {
  const part=value=>value.normalize('NFD').replace(/\p{M}/gu,'').toUpperCase()
    .replace(/[^A-Z0-9]+/g,'-').replace(/^-|-$/g,'')
  const makes=item.brand.replace('VAG (','').replace(')','').split(' / ')
  const make=item.skuMake||item.offerMake||makes[0]
  if (!makes.includes(make)&&!family.some(p=>p.fitments.some(f=>f.brand===make))) throw Error('Unknown SKU make for '+item.id+' '+make)
  const brand=part(make),code=part(item.code)
  if (!brand||!code) throw Error('Incomplete SKU for '+item.id)
  const name=code.startsWith(brand+'-')?code:brand+'-'+code
  return 'DVS-'+name+(item.skuSuffix?'-'+part(item.skuSuffix):'')
}
function consolidate(items) {
  const products=[], redirects=new Map()
  const ids=new Set(items.map(p=>p.id))
  for (const family of families)if(!ids.has(family.primary)&&family.members.some(id=>ids.has(id)))
    throw Error('Missing family primary '+family.url)
  function register(item,rows,identity,family=rows,primary) {
    const {id}=identity
    const fitments=rows.flatMap(p=>p.fitments)
    const p={...item,id}
    if (rows.length>1) {
      p.brand=[...new Set([...item.brand.replace('VAG (','').replace(')','').split(' / '),...fitments.map(f=>f.brand)])].join(' / ')
      if (item.id!==id && !item.offerMake) p.models=fitments.map(f=>f.brand+' '+f.model).join(', ')
    }
    p.sku=engineSku(p,family)
    // Reserve the primary article and its address when an extra offer splits out.
    if (p.sku===primary?.sku) p.sku+='-V2'
    p.url=p.sku.slice(4).toLowerCase()+'.html'
    p.fitments=fitments.map(f=>({...f,url:p.url}))
    // Resolve every former SKU, family and application link in one step.
    const previous=rows.flatMap(row=>row.legacyUrls||[])
    for (const old of new Set([identity,...rows,...fitments].map(row=>row.url).concat(previous))) {
      if (old===p.url || (primary && old===primary.url)) continue
      if (!valid(old) || redirects.has(old)&&redirects.get(old)!==p.url) throw Error('Ambiguous old URL '+old)
      redirects.set(old,p.url)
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
    // own article address instead of replacing that SKU or inheriting its price.
    // Published units must not merge into another SKU when both price and status change.
    const extra=rows.filter(p=>p!==primary&&(family.separate?.includes(p.id)||hasOffer(p)))
    const main=register(primary,rows.filter(p=>!extra.includes(p)),family,rows)
    if (extra.length) {
      const entries=[main,...extra.map(p=>register(p,[p],p,[p],main))]
      for (const entry of entries) entry.versions=entries.filter(p=>p!==entry).map(({id,url,brand,sku})=>({id,url,brand,sku}))
    }
  }
  const articles=new Map()
  for (const p of products) {
    if (!/^DVS-[A-Z0-9]+(?:-[A-Z0-9]+)+$/.test(p.sku)) throw Error('Invalid SKU '+p.sku)
    if (articles.has(p.sku)) throw Error('Duplicate SKU '+p.sku)
    articles.set(p.sku,p)
  }
  for (const p of products) {
    const owner=articles.get(p.id.toUpperCase())
    if (owner&&owner!==p&&!p.versions?.some(v=>v.url===owner.url)) throw Error('Ambiguous old SKU '+p.id)
  }
  const targets=new Set(products.map(p=>p.url))
  if (targets.size!==products.length||new Set(products.map(p=>p.id)).size!==products.length)throw Error('Duplicate target')
  for (const [old,to] of redirects)if(targets.has(old)||!targets.has(to))throw Error(old)
  return {products,redirects}
}
module.exports=consolidate
module.exports.hasOffer=hasOffer
