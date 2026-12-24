'use strict'

// Merchandising order only. Prices, photos and the list of eligible vehicles
// come from the same resolved generation pages as the comparison tables.
const featured = ['nissan-x-trail-t31','kia-rio-3','toyota-camry-xv40','mitsubishi-lancer-x']
const hub = 'dvigateli/po-modelyam.html'
const makeName = p => p.brand === 'VW' ? 'Volkswagen' : p.brand
const modelName = p => p.model + ' ' + p.generation
const url = p => 'dvigateli/' + p.slug + '.html'

module.exports = function homeFeature(pages, esc, productSwitch) {
  const sorted = [...pages].sort((a,b) => makeName(a).localeCompare(makeName(b),'en') ||
    modelName(a).localeCompare(modelName(b),'en',{numeric:true}))
  const groups = Map.groupBy(sorted, makeName)
  const choices = [...groups].map(([brand,models]) =>
    '<optgroup label="'+esc(brand)+'">'+models.map(p =>
      '<option value="'+esc(url(p))+'">'+esc(modelName(p))+'</option>'
    ).join('')+'</optgroup>'
  ).join('')
  const picker = `<div class="home-picker">
      <h2>Подбор по автомобилю</h2>
      <div id="homeVehicle" hidden>
        ${productSwitch}
        <label for="homeMake">Марка</label>
        <select id="homeMake" autocomplete="off"><option value="">Выберите марку</option></select>
        <label for="homeModel" id="homeModelLabel">Модель и поколение</label>
        <select id="homeModel" autocomplete="off" disabled>${choices}</select>
      </div>
      <a class="home-picker-go" id="homeVehicleLink" href="${hub}">Все модели</a>
    </div>`

  const cards = [...new Set([...featured.map(slug=>pages.find(p=>p.slug===slug)).filter(Boolean), ...sorted])].slice(0,4)
  const links = cards.map(p => {
    const priced = p.offers.filter(item => Number.isFinite(item.price) && item.price > 0)
    const offer = priced.reduce((best,item) => !best || item.price < best.price ? item : best, null)
    // An image of a different version must not illustrate the minimum price.
    const photo = (offer || p.offers.find(item => item.gallery.length))?.gallery[0]
    const source = photo?.avif ? '<source type="image/avif" srcset="'+esc(photo.avif)+'">' : ''
    const picture = photo ? `<picture>${source}<img src="${esc(photo.webp)}" width="${photo.width}" height="${photo.height}" loading="lazy" decoding="async" alt="${esc(photo.alt)}"></picture>` :
      '<small>Фото по запросу</small>'
    const price = offer ? (priced.some(item=>item.price>offer.price) ? 'от ' : '') + offer.price.toLocaleString('ru-RU') + ' ₽' : 'Цена по запросу'
    return `<a href="${esc(url(p))}">
      ${picture}
      <h3>${esc(makeName(p)+' '+modelName(p))}</h3>
      <span>${price}</span>
    </a>`
  }).join('')
  const models = `<section class="home-models" aria-labelledby="homeModelsTitle">
    <div class="home-models-title"><h2 id="homeModelsTitle">Двигатели по моделям</h2><a href="${hub}">Все модели →</a></div>
    <div class="home-models-grid">${links}</div>
  </section>`
  return {picker, models}
}
