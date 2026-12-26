// Join to the canonical engine page only after engine consolidation and stock matching.
const { hasOffer } = require('./consolidate.cjs')
const { transmissionTitle, indexModels } = require('../assets/js/dvs-search.js')
const key = (brand, model, engine) => [brand, model, engine.toUpperCase()].join('|')
const unique = values => [...new Set(values)].join(', ')

module.exports = function transmissions(source, engineRows, esc, byUrl) {
  const engines = new Map()
  for (const [brand, model, engine, , file] of engineRows) {
    const id = key(brand, model, engine)
    if (!engines.has(id)) engines.set(id, new Map())
    const matches = engines.get(id)
    const page = file.split('#')[0]
    if (!matches.has(page) || file === page) matches.set(page, file)
  }
  const reverse = new Map(), rows = [], brands = new Map()
  const items = source.map(p => {
    if (!['Вариатор','АКПП','МКПП','Робот'].includes(p.kind) || !Array.isArray(p.aliases))
      throw Error('Invalid transmission type or aliases ' + p.id)
    const offerEngines = new Set([].concat(p.offerEngine || []))
    // For code-specific gearboxes, distinguish 2WD and 4WD in the shared model summary.
    const showDrive = p.selectByCode && new Set(p.fitments.map(r => r.drive)).size > 1
    const seen = new Set(), productRows = []
    const fitments = p.fitments.map(r => {
      const {brand, model, engine, drive, source} = r
      const id = key(brand, model, engine)
      const targets = engines.get(id)
      if (!targets?.size || seen.has(id+drive) || !['2WD','4WD'].includes(drive) || !source?.startsWith('https://'))
        throw Error('Check transmission fitment ' + [p.code, id, drive].join(' '))
      seen.add(id+drive)
      if (r.offer && (!hasOffer(p) || p.offerDrive !== drive || !offerEngines.has(engine)))
        throw Error('Invalid transmission offer ' + p.id)
      const engineLinks = [...targets].map(([page,link]) => {
        const item = byUrl.get(page)
        if ([...targets.keys()].some(other => other!==page && !item?.versions?.some(v=>v.url===other)))
          throw Error('Unrelated engines for '+id)
        if (!reverse.has(page)) reverse.set(page, new Map())
        const matches = reverse.get(page)
        if (!matches.has(p.url)) matches.set(p.url, { code:p.code, kind:p.kind, detail:p.sku && p.sku !== p.code ? p.mileage : '', models:new Set(), reference:hasOffer(p) })
        const match = matches.get(p.url)
        if (r.offer) match.reference = false
        match.models.add(brand+' '+model)
        return {link,label:targets.size===1 ? engine : engine+' · '+(item.mileage || item.sku)}
      })
      if (!brands.has(brand)) brands.set(brand, [])
      const entries = brands.get(brand)
      if (!entries.some(([url]) => url === p.url)) entries.push([p.url, p.code])
      // A family can include variants with different gearbox codes and drives.
      const aliases = r.variantAliases ?? p.aliases
      const row = [brand, model, p.code, aliases.concat(r.searchAliases || []).join(' '), p.url, engine, drive, p.kind, !!r.offer, r.axis || null]
      if (showDrive) row.push(true)
      productRows.push(row)
      return {...r, engineLinks, url:p.url}
    })
    const confirmed = new Set(fitments.filter(r => r.offer).map(r => r.engine))
    if (!fitments.length || !p.description || hasOffer(p) && (!confirmed.size || confirmed.size !== offerEngines.size))
      throw Error('Incomplete transmission ' + p.id)
    const enginesLabel = unique(fitments.map(r => r.engine))
    const drives = unique(fitments.map(r => r.drive))
    const summarySpec = p.gears ? p.kind + ' · ' + p.gears + (p.gears === '4' ? ' передачи' : ' передач') : 'Вариатор (CVT)'
    const displayName = p.displayName || transmissionTitle(p, p.brand, p.offerDrive || (drives.includes(',') ? '' : drives))
    rows.push(...productRows)
    const models = showDrive ? indexModels(productRows).get(p.url) : p.models || unique(fitments.map(r => r.model))
    return {...p, sku:p.sku || p.code, offerEngine:unique(offerEngines), fitments, enginesLabel, drives, summarySpec, displayName, models}
  })
  const cards = require('./cards.cjs')(esc, items)
  if (cards.byUrl.size !== items.length) throw Error('Duplicate transmission URL')
  if (new Set(items.map(p => p.sku.toUpperCase())).size !== items.length) throw Error('Duplicate transmission SKU')
  const index = cards.products.map(({id,sku,url,price,status,mileage,origin,hasOffer,displayName,summarySpec,code,kind,aliases}) =>
    ({id,sku,url,price,status,mileage,origin:origin||undefined,hasOffer,displayName,summarySpec,code,kind,aliases}))
  return {...cards, rows, index, reverse, brands, groups: Map.groupBy(rows, r=>r[4])}
}
