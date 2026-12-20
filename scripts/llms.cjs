// Use the same public brand directories and canonical products as the sitemap.
module.exports = ({ site, brandFile, pagesByPath, articles, sections }) => {
  const lines = [
    '# Agregatka',
    '',
    '> Контрактные двигатели и коробки передач. Подбор по марке, модели, маркировке агрегата и VIN.',
    '',
    'В скобках рядом с маркой указано количество карточек, включая справочные. Цену, наличие и комплектацию смотрите в карточке товара. Совместимость конкретного агрегата уточняют по VIN или номеру кузова.',
    '',
    '## Каталоги и услуги',
    ''
  ]
  function link(label, path) {
    const text = label.replace(/\s+/g, ' ').trim().replace(/[\\[\]]/g, '\\$&')
    lines.push(`- [${text}](${site}${path})`)
  }
  link('Главная и подбор по VIN', '')
  for (const { title, dir } of sections) link(title, dir)
  link('Справочник автомобилей по маркам и поколениям', 'spravochnik/index.html')
  link('Проверка агрегатов и гарантия', '#diagnostics')
  link('Доставка', 'dostavka.html')
  link('Контакты Agregatka', 'kontakty.html')
  link('Адрес склада и маршрут', 'adres-sklada.html')
  link('Карта сайта со всеми карточками ДВС и КПП', 'sitemap.xml')

  lines.push('', '## База знаний', '')
  link('Все статьи и ответы на вопросы', require('./knowledge.cjs').directory)
  for (const { title, path } of articles) link(title, path)

  for (const { title, dir, brands } of sections) {
    lines.push('', '## ' + title + ' по маркам', '')
    for (const [make, entries] of [...brands].sort(([a], [b]) => a.localeCompare(b, 'en'))) {
      link(`${make} (${entries.length})`, dir + brandFile(make))
    }
  }
  for (const { title, dir } of sections) {
    const photos = [...pagesByPath].filter(([path, p]) => path.startsWith(dir) && p.gallery.length)
    if (!photos.length) continue
    lines.push('', '## ' + title + ' с фотографиями', '')
    photos.sort(([, a], [, b]) => a.code.localeCompare(b.code, 'en'))
    for (const [path, p] of photos) link(p.code, path)
  }
  return lines.join('\n') + '\n'
}
