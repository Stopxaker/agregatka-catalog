// The source register stays in scripts/. Only reviewed text reaches the static product page.
const profiles = require('./product-questions.json')

function readings(item) {
  const values = (item.compression || []).map(x => Number(String(x).replace(',', '.')))
  if (values.length < 2 || !values.every(x => Number.isFinite(x) && x > 0)) return null
  const fmt = n => n.toLocaleString('ru-RU', {minimumFractionDigits: 1, maximumFractionDigits: 2})
  const min = Math.min(...values), max = Math.max(...values)
  const spread = max === min ? 'Все значения совпадают.' : 'Разброс — ' + fmt(max - min) + ' бар.'
  return ['Какой разброс компрессии у этого ' + item.code + '?',
    'Показания по цилиндрам — ' + values.map(fmt).join(' / ') + ' бар. ' + spread +
    ' Для сравнения с другим мотором уточните температуру при проверке и скорость прокрутки.']
}

// New stock can have a gallery before the editor has checked a technical profile.
// Use only the product's own records in that case, never risks from an adjacent code.
function pending(item) {
  const gearbox = item.type === 'transmission'
  const check = gearbox ? 'номер коробки, двигатель, привод и разъёмы' : 'впуск, опоры и разъёмы'
  return [['Что проверить при выборе ' + item.code + '?',
    'По VIN или номеру кузова сверьте ' + check + '. Для сравнения запросите фото маркировки на агрегате и данные автомобиля-донора.']]
}

function productQuestions(item, esc) {
  const sku = item.sku || item.code
  const profile = profiles[sku]
  if (!profile && !(item.price > 0 && item.gallery?.length)) return ''
  if (profile && profile.code !== item.code) throw Error('Review question profile for ' + sku)
  if (!profile) console.warn('Нет технической подборки для ' + sku)
  const rows = (profile?.rows || pending(item)).map(row => row.slice())
  const engine = item.type === 'engine'
  if (engine && item.fuel !== 'Электричество' && !item.fuelCell) {
    const data = readings(item)
    if (data) rows.push(data)
    if (item.headTest && profile?.headTest) rows[0].push(item.headTest + ' Уточните результат по протоколу проверки.')
  }
  const link = profile?.related
  const brands = item.brand.replace(/^VAG \((.*)\)$/, '$1').split(' / ')
  const make = item.offerMake || brands.find(m => sku.startsWith('DVS-' + m.toUpperCase().replaceAll(' ', '-') + '-')) || brands[0]
  const title = engine ? make + ' ' + item.code : (item.kind === 'Вариатор' ? 'вариаторе ' : 'КПП ') + item.code
  const heading = (/^(Audi|Opel) /.test(title) ? 'Вопросы об ' : 'Вопросы о ') + title
  const group = profile ? '<span class="product-series">' + esc(profile.group) + '</span>' : ''
  const answers = rows.map(([question, answer, note], i) => {
    const related = link && i === profile.rows.length - 1
      ? '<a href="' + esc(link.url) + '">Посмотреть ' + esc(link.label) + ' →</a>' : ''
    return '<details' + (i ? '' : ' open') + '><summary>' + esc(question) +
      '</summary><div class="kb-answer"><p>' + esc(answer) + '</p>' +
      (note ? '<p class="product-test">' + esc(note) + '</p>' : '') + related + '</div></details>'
  }).join('')
  return `<section id="questions" tabindex="-1" data-native-scroll aria-labelledby="questions-title">
<h2 id="questions-title">${esc(heading)} ${group}</h2>
<div class="kb-questions">${answers}</div>
<div class="kb-answer"><a href="#fit-title">Таблица применяемости ↑</a><a href="../baza-znaniy/#questions">Общие вопросы о покупке →</a></div>
</section>`
}

module.exports = productQuestions

