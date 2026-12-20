// One source for the header, footer, contact shortcuts, contact page and seller.
const phone = '+79850461219'
const phoneLabel = phone.replace(/^(\+7)(\d{3})(\d{3})(\d{2})(\d{2})$/, '$1 ($2) $3-$4-$5')
const channels = {
  max: { name: 'MAX', url: 'https://max.ru/u/f9LHodD0cOJEl6RnWPaShawSyHVWtSO88gAXvHh8uDx7Wh9wIU1kG_mqrGw' },
  telegram: { name: 'Telegram', url: 'https://t.me/AGREGATKA77' },
  whatsapp: { name: 'WhatsApp', url: 'https://wa.me/' + phone.slice(1) },
  vk: { name: 'ВКонтакте', url: 'https://vk.ru/agregatka77', action: 'Открыть сообщество' },
  rutube: { name: 'RUTUBE', url: 'https://rutube.ru/channel/59991622/', action: 'Смотреть видео' }
}

function template(text, esc) {
  const values = { phone, phoneLabel, ...Object.fromEntries(Object.entries(channels).map(([id, c]) => [id, c.url])) }
  return text.replace(/{{contact\.(\w+)}}/g, (_, key) => {
    if (!Object.hasOwn(values, key) || !values[key]) throw Error('Missing contact ' + key)
    return esc(values[key])
  })
}

function render(esc) {
  function link(id) {
    const { name, url, action } = channels[id]
    return `<a class="contact-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">
<img src="assets/icons/${id}.svg" alt="" width="36" height="36">
<span>${esc(name)}${action ? '<small>' + esc(action) + '</small>' : ''}</span>
<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg>
</a>`
  }
  return `<main class="contact-page">
<nav aria-label="Хлебные крошки"><a href="./">Главная</a> / <span aria-current="page">Контакты</span></nav>
<h1>Контакты</h1>
<div class="contact-grid">
<section class="contact-card contact-call">
<h2>Позвонить</h2>
<a class="contact-number" href="tel:${phone}">${esc(phoneLabel)}</a>
<p>Уточните наличие, цену и доставку двигателя или КПП. Если уже выбрали товар, назовите его артикул.</p>
<button type="button" onclick="openCallbackModal('Заказать обратный звонок')">Заказать обратный звонок</button>
</section>
<section class="contact-card contact-write">
<h2>Написать в мессенджер</h2>
<p>Для проверки совместимости пришлите VIN или номер кузова и фото маркировки агрегата.</p>
${['max','telegram','whatsapp'].map(link).join('')}
</section>
</div>
<a class="contact-link" href="adres-sklada.html">Адрес склада и маршрут →</a>
<section class="contact-social"><h2>Мы в соцсетях</h2>
<div class="contact-grid">${['vk','rutube'].map(link).join('')}</div>
</section>
</main>`
}

module.exports = { phone, phoneLabel, channels, template, render }
