const identities = require('./product-identities.json')

// Seller-sourced fields take priority. A model reference must match both
// the public article and its code. Never infer identity from vehicle fitments.
function productIdentity(item) {
  const sku = item.sku || item.id
  const ref = Object.hasOwn(identities, sku) ? identities[sku] : undefined
  if (ref && ref.code !== item.code) throw Error('Review product identity for ' + sku)
  const brand = item.brandSource && item.productBrand || ref?.brand
  const manufacturer = item.manufacturerSource && item.manufacturer || ref?.manufacturer
  return { brand, manufacturer }
}

const shippingId = site => site + 'dostavka.html#shipping'

function shippingDetails(site) {
  return {
    '@type': 'OfferShippingDetails',
    shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'RU' },
    hasShippingService: { '@id': shippingId(site) }
  }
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

module.exports = { seller, organization, productIdentity, shippingDetails, warrantyText, warranty }
