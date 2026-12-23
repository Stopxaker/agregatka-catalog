const { labelMake, familyName } = require('../assets/js/dvs-search.js')
const { warrantyText } = require('./merchant.cjs')

function exampleModels(item, make, listed) {
  const valid = r => !r.referenceOnly && r.sourceScope !== 'review'
  const allowed = brand => !item.offerMake || brand === item.offerMake || item.additionalOfferMakes?.includes(brand)
  let rows = item.fitments.filter(valid)
  // Editorial selections must still exist in the compatibility table.
  if (item.metaModels) {
    for (const model of item.metaModels) {
      if (!rows.some(r => r.brand === make && r.model === model)) throw Error('Unknown SEO model for ' + item.sku + ': ' + model)
    }
    return item.metaModels.slice(0, 3)
  }
  if (listed.length) {
    rows = listed.map(([brand, model]) => ({ brand, model })).filter(({ brand, model }) =>
      !item.fitments.some(r => r.brand === brand && r.model === model && !valid(r)))
  }
  const choices = new Map()
  // Prefer different models of the main make before other makes or facelifts.
  for (const { brand, model } of rows.filter(r => allowed(r.brand)).sort((a,b) => (b.brand === make) - (a.brand === make))) {
    // Some directory entries repeat the last token as a generation (Adam Adam, 928 928).
    const name = model.replace(/ ---$/, '').trim().replace(/\b([\w-]+) \1$/i, '$1')
    const key = brand + ' ' + familyName(name)
    if (!name || choices.has(key)) continue
    choices.set(key, brand === make ? name : labelMake(brand) + ' ' + name)
    if (choices.size === 3) break
  }
  return [...choices.values()]
}

const list = new Intl.ListFormat('ru', { type: 'conjunction' })
module.exports = function engineMeta(item, listed, delivery) {
  const electric = item.fuel === 'Электричество'
  const code = item.code
  const featured = item.makes.find(brand => item.displayName?.startsWith('Двигатель ' + labelMake(brand) + ' ' + code))
  const make = item.offerMake || item.skuMake || featured || item.makes[0]
  const label = code.toLowerCase().startsWith(make.toLowerCase() + '-') ? code : labelMake(make) + ' ' + code
  const capacity = !electric && item.volume?.match(/^(\d+(?:[.,]\d+)?(?:[-–]\d+(?:[.,]\d+)?)?)\s*(?:л(?![а-я.])|L\b)/i)
  const size = capacity ? ' ' + capacity[1].replaceAll(',', '.').replace('-', '–') + ' л' : ''
  const subject = (electric ? 'электродвигатель ' : 'двигатель ') + label + size
  const models = exampleModels(item, make, listed)
  const mileage = item.mileage?.replace(/\s/g, '').match(/^(\d+)км$/i)
  const km = mileage ? mileage[1].replace(/\B(?=(\d{3})+$)/g, ' ') + ' км' : ''
  // A second offer of the same engine needs a distinguishing, visible detail.
  const variant = item.skuSuffix && (item.skuSuffix === 'V2' && km || models[0])
  const title = 'Купить контрактный ' + subject + (variant ? ' — ' + variant : '')
  const documents = warrantyText(item)
  const term = documents.match(/гарантия (\d+ (?:день|дня|дней))/i)
  const facts = [
    km && 'Пробег ' + km,
    term && 'Гарантия ' + term[1],
    documents.includes('ГТД') && 'ГТД',
    delivery && 'Доставка по России',
    'Подбор по VIN'
  ].filter(Boolean).join('. ') + '.'
  const describe = (details = facts) => 'Контрактный ' + subject + (models.length ? ' для ' + list.format(models) : '') + '. ' + details
  // Keep the second model when a shorter shipping label fits the same budget.
  while (models.length > 1 && describe().length > 165) {
    if (delivery) {
      const compact = describe(facts.replace('Доставка по России', 'Доставка по РФ'))
      if (compact.length <= 165) return { title, description: compact }
    }
    models.pop()
  }
  return { title, description: describe() }
}
