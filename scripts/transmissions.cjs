// Join to the canonical engine page only after engine consolidation and stock matching.
const { hasOffer } = require('./consolidate.cjs')
const key = (brand, model, engine) => [brand, model, engine.toUpperCase()].join('|')
const unique = values => [...new Set(values)].join(', ')

module.exports = function transmissions(source, engineRows, esc) {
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
    const seen = new Set()
    const fitments = p.fitments.map(r => {
      const {brand, model, engine, drive, source} = r
      const id = key(brand, model, engine)
      const targets = engines.get(id)
      if (targets?.size !== 1 || seen.has(id+drive) || !['2WD','4WD'].includes(drive) || !source?.startsWith('https://'))
        throw Error('Check transmission fitment ' + [p.code, id, drive].join(' '))
      seen.add(id+drive)
      if (r.offer && (!hasOffer(p) || p.offerDrive !== drive || p.offerEngine !== engine))
        throw Error('Invalid transmission offer ' + p.id)
      const [[enginePage,engineUrl]] = targets
      if (!reverse.has(enginePage)) reverse.set(enginePage, new Map())
      const matches = reverse.get(enginePage)
      if (!matches.has(p.url)) matches.set(p.url, { code:p.code, kind:p.kind, models:new Set(), reference:hasOffer(p) })
      const match = matches.get(p.url)
      if (r.offer) match.reference = false
      match.models.add(brand+' '+model)
      if (!brands.has(brand)) brands.set(brand, [])
      const entries = brands.get(brand)
      if (!entries.some(([url]) => url === p.url)) entries.push([p.url, p.code])
      rows.push([brand, model, p.code, p.aliases.join(' '), p.url, engine, drive, p.kind, !!r.offer, r.axis || null])
      return {...r, engineUrl, url:p.url}
    })
    if (!fitments.length || !p.description || hasOffer(p) && !fitments.some(r=>r.offer))
      throw Error('Incomplete transmission ' + p.id)
    const enginesLabel = unique(fitments.map(r => r.engine))
    const drives = unique(fitments.map(r => r.drive))
    const summarySpec = p.gears ? p.kind + ' · ' + p.gears + (p.gears === '4' ? ' передачи' : ' передач') : 'Вариатор (CVT)'
    const displayName = [p.kind, p.brand, p.code, p.offerDrive].filter(Boolean).join(' ')
    const models = p.models || unique(fitments.map(r => r.model))
    return {...p, fitments, enginesLabel, drives, summarySpec, displayName, models}
  })
  const cards = require('./cards.cjs')(esc, items)
  if (cards.byUrl.size !== items.length) throw Error('Duplicate transmission URL')
  const index = cards.products.map(({id,url,price,status,mileage,hasOffer,displayName,summarySpec,code,kind,aliases}) =>
    ({id,url,price,status,mileage,hasOffer,displayName,summarySpec,code,kind,aliases}))
  return {...cards, rows, index, reverse, brands, groups: Map.groupBy(rows, r=>r[4])}
}
