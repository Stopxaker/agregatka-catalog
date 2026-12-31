// Shortcuts selected from regional demand (Nov–Dec 2026). Only use destinations
// in the existing calculator. The selection is not a list of fulfilment sites.
const routes = new Map([
  ['MR20DE', ['spb','krasnodar','rostov']],
  ['276DT Euro 4', ['kazan','spb','rostov']],
  ['2AZ-FE', ['novosibirsk','krasnoyarsk','irkutsk']],
  ['AWT', ['spb','nizhny']],
  ['AWM', ['novosibirsk','krasnoyarsk','krasnodar']],
  ['BSE', ['spb','krasnoyarsk','ekb']],
  ['CBZB', ['nizhny','krasnodar']],
  ['CAXA', ['ekb','rostov']],
  ['QR25DE', ['novosibirsk','ekb','krasnoyarsk']],
  ['1ZZ-FE', ['krasnoyarsk','irkutsk','novosibirsk']],
  ['G4FC', ['nizhny','rostov','krasnodar']],
  ['G4NA', ['spb','novosibirsk','krasnodar']],
  ['Z18XER', ['ekb','rostov','nizhny']],
  ['G4KD', ['spb','krasnoyarsk']],
  ['D4CB', ['krasnodar','spb']],
  ['CFNA', ['krasnodar','rostov','krasnoyarsk']],
  ['4G18', ['rostov','ekb']],
  ['1ZR-FE', ['krasnodar','novosibirsk']],
  ['S6D', ['krasnodar','novosibirsk']],
  ['QG18DE', ['irkutsk','krasnoyarsk']],
  ['CWVA', ['kazan','nizhny']],
  ['1AZ-FE', ['novosibirsk','irkutsk','krasnodar']],
  ['QR20DE', ['krasnoyarsk','novosibirsk','irkutsk']],
  ['G4EC', ['rostov','krasnodar','ekb']],
  ['4B12', ['spb','ekb']],
  ['1KR-FE', ['krasnodar','irkutsk','novosibirsk']],
  ['3ZZ-FE', ['novosibirsk','ekb']],
  ['4B11', ['kazan','novosibirsk']],
  ['HR16DE', ['spb','novosibirsk','ekb']],
  ['QG15DE', ['novosibirsk','ekb']]
])

// Use the offer's explicit equipment field. An unknown configuration should
// still be quotable through the normal form, without guessing a shipping weight.
const loads = [
  ['без навесного', 'engine', 'Без навесного'],
  ['с навесным', 'assembled', 'С навесным']
]
function shipping(products, calculator, esc) {
  const cities = new Map([...calculator.matchAll(/<option value="([a-z]+)" data-factor="[^"]+" data-days="[^"]+">([^<]+)<\/option>/g)]
    .map(([,id,label]) => [id,label]))
  const cards = new Map(), offers = []
  for (const item of products) {
    const destinations = routes.get(item.code)
    if (!destinations || !item.hasOffer || !(item.price > 0) || !item.gallery.length || item.status !== 'В наличии') continue
    const configs = loads.filter(([phrase]) => item.completeness?.toLowerCase().includes(phrase))
    if (!configs.length) continue
    const {sku,code,warehouse} = item
    const cityLinks = configs.map(([,cargo,label]) => {
      const links = destinations.map(city => {
        if (!cities.has(city)) throw Error('Unknown calculator city ' + city)
        const params = new URLSearchParams({city, cargo, carrier:'pek', sku})
        // The global analytics handler only covers links ending in dostavka.html.
        return `<a class="inline-block underline py-2" href="../dostavka.html#${esc(params.toString())}" aria-label="${esc(cities.get(city)+' · '+label.toLowerCase()+' · '+code)}" onclick="window.ym?.(114954399,'reachGoal','delivery_click')">${esc(cities.get(city))}</a>`
      })
      return `<p><b>${label}</b> · ${links.join(' · ')}</p>`
    }).join('')
    const location = warehouse ? `Склад · ${esc(warehouse)}. ` : ''
    const equipment = configs.length > 1 ? 'Уточните цену выбранной комплектации до оплаты.' :
      configs[0][1] === 'assembled' ? 'Перед отправкой согласуем состав навесного оборудования.' :
      'В расчёте учтён двигатель без навесного оборудования.'
    cards.set(item.url, `<h2 id="lb-delivery" tabindex="-1" data-native-scroll>Доставка двигателя ${esc(code)} по России</h2><p>${location}На цену и срок влияют город доставки, склад отправки и размер груза в обрешётке.</p>
      <p>${equipment}</p>
      <p>Выберите город для предварительного расчёта или нажмите «Запросить расчёт» и укажите свой город.</p>${cityLinks}`)
    offers.push(item)
  }
  // Serve static links in both directions. The calculator can only pick up
  // a known SKU from this list, never a URL or text supplied in a fragment.
  const groups = Map.groupBy(offers, p => p.code)
  const links = offers.sort((a,b) => a.code.localeCompare(b.code,'en',{numeric:true})).map(item => {
    const suffix = groups.get(item.code).length > 1 ? ' · ' + (item.mileage || item.sku) : ''
    return `<a href="dvigateli/${item.url}" data-shipping-sku="${esc(item.sku)}">${esc(item.code + suffix)}</a>`
  })
  const directory = links.length ? `<details class="delivery-engines"><summary>Проверить комплектацию двигателя по маркировке</summary><nav aria-label="Карточки двигателей">${links.join('')}</nav></details>` : ''
  return {cards,directory}
}
function gearboxDirectory(products, esc) {
  const links = products.filter(p => p.hasOffer && p.price > 0 && p.status === 'В наличии').map(p =>
    '<a href="kpp/' + esc(p.url) + '" data-shipping-sku="' + esc(p.sku) + '" data-cargo="transmission">' + esc(p.displayName) + '</a>')
  return links.length ? '<details class="delivery-engines"><summary>Выбрать КПП для доставки</summary><nav aria-label="Карточки КПП">' + links.join('') + '</nav></details>' : ''
}
module.exports = {shipping,routes,gearboxDirectory}
