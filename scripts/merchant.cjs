// Keep the seller distinct from the manufacturer and the product brand.
function seller(site) {
  return { '@type': 'Organization', '@id': site + '#organization', name: 'Agregatka', url: site }
}

function organization(site) {
  const warehouses = [
    ['Оптовый склад', 'Видное', 'д. Калиновка 85с3'],
    ['Розничный склад', 'Москва', 'ул. Бусиновская горка 2Ас3'],
    ['Оптовый склад и цех дефектовки', 'Владивосток', 'ул. Нейбута, д. 125с3']
  ]
  return {
    ...seller(site),
    telephone: require('./contacts.cjs').phone,
    location: warehouses.map(([name, addressLocality, streetAddress]) => ({
      '@type': 'Place', name,
      address: { '@type': 'PostalAddress', addressCountry: 'RU', addressLocality, streetAddress }
    })),
    // The calculator shows estimates. It does not publish a fixed rate or delivery deadline.
    hasShippingService: {
      '@type': 'ShippingService',
      '@id': site + 'dostavka.html#shipping',
      url: site + 'dostavka.html',
      name: 'Доставка по России и СНГ',
      description: 'Груз упаковывают в жёсткую обрешётку и страхуют на полную стоимость. Стоимость и сроки доставки уточняют у менеджера.',
      shippingConditions: ['RU', 'BY', 'KZ'].map(addressCountry => ({
        '@type': 'ShippingConditions',
        shippingDestination: { '@type': 'DefinedRegion', addressCountry }
      }))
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

module.exports = { seller, organization, warrantyText, warranty }
