const { labelMake } = require('../assets/js/dvs-search.js')

// Only group makes listed together in this catalog record. A single make
// or a mixed family (e.g. Ford / VW) must not acquire an umbrella label.
function catalogGroup(brand) {
  const makes = new Set(brand?.replace(/^VAG \((.*)\)$/, '$1').split(' / '))
  if (makes.size < 2) return
  if (makes.size === 2 && makes.has('Hyundai') && makes.has('Kia')) return 'Hyundai / Kia'
  const vag = ['VW', 'Audi', 'Skoda', 'Seat', 'Cupra'].filter(make => makes.has(make))
  if (vag.length === makes.size) return 'VAG (' + vag.join(' / ') + ')'
}

// Each model/generation contributes once, even with multiple engines or drives.
// Catalog order breaks ties. Fitments never establish a manufacturer or an MPN.
function productBrand(item, rows = item.fitments || []) {
  if (item.brandSource && item.productBrand) return item.productBrand
  const group = catalogGroup(item.brand)
  if (group) return group
  const models = new Map((item.makes || []).map(make => [labelMake(make), new Set()]))
  for (const { brand, model, sourceScope } of rows) {
    if (!brand || !model || sourceScope === 'review') continue
    const make = labelMake(brand)
    if (!models.has(make)) models.set(make, new Set())
    models.get(make).add(model.replace(/ ---$/, '').trim())
  }
  let winner, best = 0
  for (const [make, names] of models) {
    if (names.size > best) {
      winner = make
      best = names.size
    }
  }
  return winner || (models.size === 1 ? models.keys().next().value : undefined)
}

const shippingId = site => site + 'dostavka.html#shipping'

function shippingDetails(site) {
  return { '@type': 'OfferShippingDetails', hasShippingService: { '@id': shippingId(site) } }
}

// Keep the seller distinct from the manufacturer and the product brand.
function seller(site) {
  return { '@type': 'Organization', '@id': site + '#organization', name: 'Agregatka', url: site }
}

function organization(site) {
  const { warehouses } = require('./warehouse.cjs')
  return {
    ...seller(site),
    telephone: require('./contacts.cjs').phone,
    location: warehouses.map(({ name, city: addressLocality, street: streetAddress }) => ({
      '@type': 'Place', name,
      address: { '@type': 'PostalAddress', addressCountry: 'RU', addressLocality, streetAddress }
    })),
    // The calculator shows estimates. It does not publish a fixed rate or delivery deadline.
    hasShippingService: {
      '@type': 'ShippingService',
      '@id': shippingId(site),
      url: site + 'dostavka.html',
      name: 'Доставка по России',
      description: 'Груз упаковывают в жёсткую обрешётку и страхуют на полную стоимость. Стоимость и сроки доставки уточняют у менеджера.',
      shippingConditions: [{
        '@type': 'ShippingConditions',
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'RU' }
      }]
    }
  }
}

// Both the visible specification and the structured warranty use the same text.
function warrantyText(item) {
  if (item.type === 'transmission') return item.warranty
  if (item.fuel === 'Электричество' || item.fuelCell)
    return item.docs || (item.hasOffer ? 'Уточните документы и срок гарантии до заказа' : '')
  return item.docs?.trim() || 'ГТД, гарантия 30 дней'
}

function warranty(item) {
  const text = warrantyText(item)?.trim() || ''
  const match = item.type === 'transmission'
    ? /^([1-9]\d*)\s+(?:день|дня|дней)$/i.exec(text)
    : /^(?:ГТД,\s*)?гарантия\s+([1-9]\d*)\s+(?:день|дня|дней)$/i.exec(text)
  if (!match) return
  return {
    '@type': 'WarrantyPromise',
    durationOfWarranty: { '@type': 'QuantitativeValue', value: Number(match[1]), unitCode: 'DAY' }
  }
}

module.exports = { seller, organization, productBrand, shippingDetails, warrantyText, warranty }
