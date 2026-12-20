// Model-specific answers only. The general buying guide stays in the knowledge base.
module.exports = function engineQuestions(item, esc) {
  if (item.sku !== 'DVS-NISSAN-MR20DE') return ''
  const rows = [
    ['Подойдёт ли MR20DE от Serena C25 на X-Trail T31?',
      'Обе модели выпускались с MR20DE. Перед заменой нужно сравнить опоры двигателя, впуск и разъёмы. Для проверки пришлите VIN или номер кузова X-Trail, год выпуска, тип коробки и привод.'],
    ['Какой двигатель нужен для Qashqai 2.0 — MR20DE или MR20DD?',
      'На Qashqai J10 ставили MR20DE с распределённым впрыском. Для российского Qashqai J11 с мотором 2,0 л нужен MR20DD с непосредственным впрыском. Если двигатель уже меняли, сверьте маркировку на блоке.',
      ['Посмотреть MR20DD', 'nissan-mr20dd.html']],
    ['Почему у Serena C25 с MR20DE указаны 137 и 129 л. с.?',
      'Мощность зависит от привода. У переднеприводных версий C25 и CC25 — 137 л. с., у полноприводных NC25 и CNC25 — 129 л. с. Посмотрите код кузова на заводской табличке.']
  ]

  // Keep measurements tied to this unit. Omit them if the test data is incomplete.
  const values = (item.compression || []).map(n => Number(String(n).replace(',', '.')))
  if (values.length === 4 && values.every(n => Number.isFinite(n) && n > 0)) {
    const bar = n => n.toLocaleString('ru-RU', {maximumFractionDigits: 2})
    const spread = Math.max(...values) - Math.min(...values)
    rows.push(['Насколько различается компрессия по цилиндрам?',
      'Разница между самым высоким и самым низким показанием — ' + bar(spread) + ' бар. Результаты по четырём цилиндрам — ' + values.map(bar).join(' / ') + ' бар. Сравнивать эти значения с замерами другого двигателя стоит при одинаковых условиях проверки.'])
  }
  if (item.endoscopy?.trim()) {
    rows.push(['Что показала проверка ГБЦ и цилиндров этого MR20DE?',
      item.endoscopy.trim() + ' Для оценки состояния стенок попросите снимки каждого цилиндра по артикулу ' + item.sku + '.'])
  }

  const answers = rows.map(([question, answer, more], i) => {
    const link = more ? `<a href="${esc(more[1])}">${esc(more[0])} →</a>` : ''
    return `<details${i === 0 ? ' open' : ''}><summary>${esc(question)}</summary><div class="kb-answer"><p>${esc(answer)}</p>${link}</div></details>`
  }).join('')
  return `<section id="questions" aria-labelledby="questions-title" style="--kb-border:#d7e0eb;--kb-gap:clamp(16px,1.8vw,22px)">
<h2 id="questions-title">Вопросы о Nissan MR20DE</h2>
<div class="kb-questions">${answers}</div>
<div class="kb-answer"><a href="../baza-znaniy/#questions">Общие вопросы о покупке →</a></div>
</section>`
}
