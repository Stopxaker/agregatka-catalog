const { phone, phoneLabel, channels } = require('./contacts.cjs')

// Only the Kalinovka location has a confirmed map pin and opening hours.
const village = 'Калиновка', building = '85с3'
const location = {
  name: 'Оптовый склад', city: 'Видное', street: `д. ${village} ${building}`,
  region: 'Московская область', address: `деревня ${village}, ${building}`,
  lat: '55.522271', lon: '37.724499',
  hours: [['Пн–Пт', '11:00', '18:00'], ['Сб', '11:00', '15:00'], ['Вс']],
  email: 'agregatka77@gmail.com'
}

// Keep existing footer spellings, and spell out the building for visitors and map search.
function branch(anchor, name, city, road, house, unit, separator = ' ') {
  const building = `${house}, стр. ${unit}`
  return {
    anchor, name, city, road, building, street: `${road}${separator}${house}с${unit}`,
    address: `${road}, ${building}`
  }
}
const branches = [
  branch('moscow', 'Розничный склад', 'Москва', 'ул. Бусиновская горка', '2А', '3'),
  branch('vladivostok', 'Оптовый склад и цех дефектовки', 'Владивосток', 'ул. Нейбута', '125', '3', ', д. ')
]
const warehouses = [location, ...branches]

const path = 'adres-sklada.html'
function render(esc, standalone = false) {
  const { address, region, lat, lon, hours, email } = location
  // Yandex ll/pt use longitude first. The route destination uses latitude first.
  const point = lon + ',' + lat
  const params = new URLSearchParams({ ll: point, z: '17', pt: point + ',pm2rdm', lang: 'ru_RU' })
  const map = 'https://yandex.ru/maps/?' + params
  const widget = 'https://yandex.ru/map-widget/v1/?' + params
  const route = 'https://yandex.ru/maps/?rtext=~' + lat + '%2C' + lon + '&rtt=auto'
  const external = 'target="_blank" rel="noopener noreferrer"'
  const icon = path => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
  const pin = icon('M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z')
  const envelope = icon('M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm-1 1 9 7 9-7')
  const methods = ['whatsapp', 'max', 'telegram'].map(id => {
    const { name, url } = channels[id]
    return `<li><a href="${esc(url)}" ${external}><img src="assets/icons/${id}.svg" width="22" height="22" alt="">${esc(name)} →</a></li>`
  }).join('\n')
  const heading = standalone ? '<h1 id="warehouse-title">Адрес склада</h1>'
    : `<h2 id="warehouse-title"><a href="${path}">Адрес склада →</a></h2>`
  const otherLocations = standalone ? branches.map(({ anchor, name, city, road, building, address }) => {
    const url = 'https://yandex.ru/maps/?text=' + encodeURIComponent(city + ', ' + address)
    return `<article class="warehouse-branch">
<a href="${esc(url)}" ${external}>
<h2 id="${anchor}">${esc(name)}</h2>
<p>${pin}<span><strong>${esc(city)}</strong>, ${esc(road)}, <span class="warehouse-unit">${esc(building)}</span></span></p>
<span class="warehouse-map-link">Открыть в Яндекс Картах ${icon('M6 18 18 6M6 6h12v12')}</span>
</a>
</article>`
  }).join('\n') : ''
  const time = t => `<time datetime="${t}">${t}</time>`
  const schedule = hours.map(([day, from, to]) =>
    `<div><dt>${day}</dt><dd>${from ? time(from) + '–' + time(to) : 'Выходной'}</dd></div>`).join('\n')
  return `<section id="warehouse" aria-labelledby="warehouse-title">
<div class="warehouse-heading">
${heading}
<a href="kontakty.html">Все контакты →</a>
</div>${standalone ? `
<p class="mt-4 text-sm">Розничная выдача — в Москве. Для оптовых заказов выберите Калиновку или Владивосток. Перед поездкой подтвердите наличие по артикулу и время выдачи. График ниже относится только к Калиновке.</p>
<div class="warehouse-branches">
${otherLocations}
</div>` : ''}
<div class="warehouse-card">
<div class="warehouse-info" id="kalinovka">${standalone ? `
<h2>${esc(location.name)}</h2>` : ''}
<a class="warehouse-place" href="${esc(map)}" ${external} aria-label="${esc(region + ', ' + address)}. Открыть в Яндекс Картах">
${pin}
<span>${esc(region)}<strong>${esc(address)}</strong></span>
</a>
<div class="warehouse-hours">
<h3>Режим работы</h3>
<dl>${schedule}</dl>
</div>
<address>
<a href="tel:${phone}">${icon('M5 3h3l2 5-2 2c1 2.5 3.5 5 6 6l2-2 5 2v3a2 2 0 0 1-2 2C10 21 3 14 3 5a2 2 0 0 1 2-2Z')}${esc(phoneLabel)}</a>
<a href="mailto:${esc(email)}">${envelope}${esc(email)}</a>
</address>
<div class="warehouse-actions">
<a class="warehouse-route" href="${esc(route)}" ${external}>${icon('m21 3-7 18-3-8-8-3 18-7Z')}Построить маршрут</a>
<details class="warehouse-write">
<summary>Написать нам ${icon('m6 9 6 6 6-6')}</summary>
<ul aria-label="Способы связи">
${methods}
<li><a href="mailto:${esc(email)}">${envelope}Электронная почта →</a></li>
</ul>
</details>
</div>
</div>
<iframe title="Яндекс Карты — ${esc(region + ', ' + address)}" loading="lazy" referrerpolicy="no-referrer" src="${esc(widget)}" allowfullscreen></iframe>
</div>
</section>`
}

function page(esc) {
  return `<main class="warehouse-page">
<nav aria-label="Хлебные крошки"><a href="./">Главная</a> / <span aria-current="page">Адрес склада</span></nav>
${render(esc, true)}
</main>`
}

module.exports = { location, branches, warehouses, path, render, page }
