// Article cards, reading pages and their metadata share the same source.
const directory = 'baza-znaniy/'
const media = require('./media.json')
const articles = [
  {
    slug: 'sovmestimost-dvigatelya',
    topic: 'Подбор ДВС',
    question: 'Подойдёт ли двигатель к моей машине?',
    title: 'Как проверить совместимость двигателя',
    description: 'Почему одной маркировки недостаточно и что отправить для проверки по VIN или номеру кузова.',
    photo: 'assets/276dt/dvigatel-land-rover-276dt-2-7.webp',
    alt: 'Двигатель Land Rover 276DT Euro 4 со стороны ременного привода',
    example: ['Land Rover 276DT Euro 4', 'dvigateli/land-rover-276dt-euro-4.html#fit-title'],
    intro: 'Даже при одинаковой маркировке проверьте крепления, датчики и разъёмы. Подготовьте VIN или номер кузова.',
    sections: [
      ['Сначала определите модификацию автомобиля',
        'Сообщите продавцу марку, модель, год выпуска и тип коробки передач. Если двигатель уже меняли, приложите фото маркировки установленного мотора. Он может отличаться от заводского.'],
      ['Сверьте данные в карточке',
        'Найдите свою модель и поколение в разделе «Применяемость». Например, для 276DT Euro 4 в таблице указаны Land Rover Discovery L319 и Range Rover Sport L320.',
        'Если вашей модификации нет в списке, отправьте менеджеру ссылку на двигатель и данные автомобиля.'],
      ['Сравните два двигателя по фото',
        'Попросите автосервис сфотографировать места крепления, разъёмы и навесное оборудование старого мотора. Запросите те же ракурсы у продавца. До оплаты выясните, что подойдёт без изменений и какие детали нужно будет переставить.']
    ],
    request: 'Подбираю 276DT Euro 4 для Land Rover Discovery. Пришлю VIN и фото старого двигателя. Проверьте, пожалуйста, крепления и разъёмы. Что нужно будет переставить с моего мотора?',
    action: 'Проверить двигатель по VIN'
  },
  {
    slug: 'komplektaciya-dvs',
    topic: 'Комплектация',
    question: 'Что входит в комплект ДВС с навесным?',
    title: 'ДВС с навесным и без него. В чём разница?',
    description: 'Какие детали уточнить у продавца и как сравнить стоимость двух двигателей с разной комплектацией.',
    photo: 'assets/mr20de/nissan-mr20de-generator.webp',
    alt: 'Генератор и приводной ремень двигателя Nissan MR20DE',
    example: ['Nissan MR20DE', 'dvigateli/nissan-mr20de.html'],
    intro: 'При покупке ДВС без навесного часть деталей придётся переставить со старого мотора или купить отдельно. Для ДВС с навесным запросите список оборудования, которое входит в цену.',
    sections: [
      ['Что может входить в комплект',
        'Часть навесного оборудования могли снять. Уточните, входят ли в цену генератор, стартер, компрессор кондиционера и оба коллектора. Если важны проводка, датчики или дроссельная заслонка, добавьте их в список.',
        'Например, на фото Nissan MR20DE виден генератор. Спросите, останется ли он на двигателе при отгрузке.'],
      ['Когда рассмотреть ДВС без навесного',
        'Если на старом моторе часть оборудования исправна, уточните у мастера, можно ли её переставить. Попросите оценить работу и назвать детали, которые всё равно придётся купить.'],
      ['Как сравнить предложения',
        'К цене каждого мотора прибавьте расходы на недостающие детали, их установку и доставку. Когда выберете вариант, попросите продавца зафиксировать состав заказа и прислать фото двигателя перед отправкой.']
    ],
    request: 'Интересует MR20DE. Входят ли в цену генератор, стартер и оба коллектора? Пришлите, пожалуйста, фото комплекта и стоимость двигателя без навесного.',
    action: 'Уточнить комплектацию ДВС'
  },
  {
    slug: 'podbor-kpp',
    topic: 'Подбор КПП',
    question: 'Как подобрать КПП по маркировке?',
    title: 'Как выбрать коробку передач по маркировке и приводу',
    description: 'Как сверить маркировку КПП, двигатель и тип привода на примере вариатора Nissan JF011E.',
    photo: 'assets/jf011e/nissan-jf011e-gidrotransformator.webp',
    alt: 'Корпус и гидротрансформатор вариатора Nissan JF011E',
    example: ['Nissan JF011E', 'kpp/jf011e.html'],
    intro: 'Для Nissan Qashqai J10 с MR20DE в таблице JF011E указаны версии 2WD и 4WD. Сначала сверьте привод.',
    sections: [
      ['Уточните двигатель и привод',
        'В разделе «Применяемость» найдите строку с вашим двигателем и приводом. 2WD означает привод на одну ось, 4WD — полный привод.',
        'Если цена указана за версию 4WD, а вам нужна 2WD, нажмите «Уточнить это исполнение» в строке 2WD.'],
      ['Сфотографируйте табличку коробки',
        'Попросите мастера снять табличку крупным планом, чтобы хорошо читались буквы и цифры. Перепишите обозначение целиком, включая суффиксы. Если табличка повреждена, сообщите продавцу VIN или номер кузова.'],
      ['Согласуйте конкретное исполнение',
        'Отправьте продавцу фото маркировки, данные машины и ссылку на выбранную КПП. Запросите общие фото. Уточните, что входит в комплект, и попросите подтвердить стоимость именно вашей версии.']
    ],
    request: 'Нужен вариатор JF011E на Nissan Qashqai J10, двигатель MR20DE, полный привод. Пришлю VIN и фото таблички. Подойдёт ли эта коробка и что входит в цену?',
    action: 'Проверить КПП по VIN'
  },
  {
    slug: 'proverka-dvigatelya',
    topic: 'Проверка ДВС',
    question: 'Как проверить состояние двигателя?',
    title: 'Как проверить состояние двигателя перед покупкой',
    description: 'Где найти замеры компрессии, какие снимки цилиндров запросить и как сверить их с выбранным двигателем.',
    photo: 'assets/qqdb/dvigatel-ford-qqdb-1-8.webp',
    alt: 'Двигатель Ford QQDB 1,8 л со стороны приводных шкивов',
    example: ['Ford QQDB', 'dvigateli/ford-qqdb.html'],
    intro: 'Сохраните ссылку на двигатель и его артикул. Попросите фото общего вида мотора, замеры компрессии и снимки цилиндров.',
    sections: [
      ['Найдите замеры компрессии',
        'В карточке Ford QQDB найдите строку «Компрессия» в разделе «Характеристики и проверка». Уточните, при какой температуре двигателя проводили замер и в каком порядке записаны результаты.'],
      ['Запросите снимки каждого цилиндра',
        'Эндоскопия позволяет рассмотреть стенки цилиндров и днища поршней. Попросите снимки по каждому цилиндру.',
        'Снятые с автомобилей двигатели могут храниться несколько лет. При каждом проворачивании коленчатого вала на холодную частицы нагара могут оставлять тёмные полосы на стенках цилиндров.',
        'Такая полоса — это след от нагара, а не задир. В отличие от задиров, следы нагара не имеют глубины, поэтому при осмотре эндоскопом на их месте не видно борозд.'],
      ['Передайте материалы мастеру',
        'Убедитесь, что снимки и замеры относятся к выбранному двигателю. Передайте мастеру общее фото, снимки цилиндров и результаты замера компрессии.']
    ],
    request: 'Рассматриваю Ford QQDB. Пришлите, пожалуйста, замеры компрессии и снимки эндоскопии по каждому цилиндру. Есть ли фото маркировки этого двигателя?',
    action: 'Запросить результаты проверки'
  }
].map(item => ({
  ...item,
  path: directory + item.slug + '.html',
  image: media[item.photo] || media['small:' + item.photo]
}))

// Only articles with a short question appear on the home page.
const featured = articles.filter(item => item.question)

const questions = [
  ['Можно ли подобрать двигатель или КПП без VIN?',
    'Да, вместо VIN можно указать номер кузова. Если его нет под рукой, сообщите марку, модель и год выпуска автомобиля, пришлите фото маркировки агрегата. Перед оплатой уточните совместимость.',
    ['Как проверить совместимость двигателя', 'sovmestimost-dvigatelya.html'],
    ['Как подобрать КПП', 'podbor-kpp.html']],
  ['Что входит в стоимость двигателя?',
    'В карточке ДВС проверьте поле «Комплектация». Если указано несколько вариантов, уточните цену каждого. Для электромотора запросите список деталей по артикулу. Доставка рассчитывается отдельно.',
    ['Что уточнить по комплектации', 'komplektaciya-dvs.html']],
  ['Что означает «Цена по запросу»?',
    'Цену сообщит менеджер. В карточке двигателя нажмите «Запросить цену», в карточке коробки передач — «Запросить КПП». Для расчёта с доставкой укажите город получения.'],
  ['Можно ли получить замеры компрессии и фото цилиндров?',
    'В карточке ДВС откройте раздел «Характеристики и проверка». Если данных нет, назовите менеджеру артикул. Он уточнит, какие замеры и снимки доступны для этого двигателя.',
    ['Как проверить состояние двигателя', 'proverka-dvigatelya.html']],
  ['Какие документы и гарантию я получу?',
    'В карточке двигателя проверьте строку «Документы и гарантия», в карточке КПП — «Гарантия». Если строки нет, сообщите менеджеру артикул. До оплаты уточните список документов, срок гарантии, условия установки и возврата.'],
  ['Как узнать стоимость и срок доставки?',
    'В калькуляторе выберите город получения, тип комплектации и транспортную компанию. Примерный вес указан рядом с комплектацией. Если заказываете только КПП, нажмите «Запросить расчёт» в её карточке. Точную стоимость и срок доставки уточнит менеджер.',
    ['Рассчитать доставку', '../#delivery']]
]

function picture(item, prefix, lazy, esc) {
  const { width, height, avif } = item.image
  const source = avif ? '<source type="image/avif" srcset="' + prefix + avif + '">' : ''
  return `<picture class="kb-photo">${source}<img src="${prefix + item.photo}" width="${width}" height="${height}" alt="${esc(item.alt)}" ${lazy ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async"></picture>`
}

function contact(label, esc) {
  return `<button class="kb-action" type="button" onclick="openCallbackModal(this.textContent)">${esc(label)}</button>`
}

function cards(items, home, esc) {
  return '<div class="kb-cards">' + items.map((item, index) => {
    const href = home ? item.path : item.slug + '.html'
    const title = esc(home ? item.question : item.title)
    const caption = home
      ? `<h3>${title}</h3>`
      : `<span class="kb-topic">${esc(item.topic)}</span><h2>${title}</h2><span class="kb-read">Читать статью</span>`
    return `<article class="kb-card"><a href="${href}">
${picture(item, home ? '' : '../', home || index > 0, esc)}
<div class="kb-caption">${caption}<span class="kb-arrow" aria-hidden="true">→</span></div>
</a></article>`
  }).join('') + '</div>'
}

function home(esc) {
  return `<section id="knowledge" aria-labelledby="knowledge-title">
<h2 id="knowledge-title"><a href="${directory}">База знаний →</a></h2>
${cards(featured, true, esc)}
</section>
<script>
  // Keep the former home-page FAQ bookmark working.
  (() => {
    function openQuestions() {
      if (location.hash === '#questions') location.replace('${directory}' + (location.protocol === 'file:' ? 'index.html' : '') + '#questions');
    }
    openQuestions();
    window.addEventListener('hashchange', openQuestions);
  })();
</script>`
}

function indexPage(esc) {
  const answers = questions.map(([question, answer, ...links]) => {
    const related = links.map(([label, href]) => `<a href="${esc(href)}">${esc(label)} →</a>`).join('')
    return `<details><summary>${esc(question)}</summary><div class="kb-answer"><p>${esc(answer)}</p>${related}</div></details>`
  }).join('')
  return `<main class="kb-index">
<nav aria-label="Хлебные крошки"><a href="../">Главная</a> / <span aria-current="page">База знаний</span></nav>
<div class="kb-heading"><h1>База знаний</h1><a href="#questions">Вопросы и ответы <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 3v14m-6-6 6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div>
${cards(articles, false, esc)}
<section id="questions" aria-labelledby="questions-title">
<h2 id="questions-title">Вопросы и ответы</h2>
<div class="kb-questions">${answers}</div>
<div class="kb-help"><p>Нужна помощь с подбором? Укажите VIN или номер кузова, чтобы мы проверили совместимость.</p>${contact('Подобрать по VIN', esc)}</div>
</section></main>`
}

function articlePage(item, esc) {
  const [label, target] = item.example
  const rest = articles.filter(a => a !== item).map(a => `<a href="${a.slug}.html">${esc(a.title)} →</a>`).join('')
  return `<main><article class="kb-article">
<nav aria-label="Хлебные крошки"><a href="../">Главная</a> / <a href="./">База знаний</a> / <span aria-current="page">${esc(item.topic)}</span></nav>
<h1>${esc(item.title)}</h1>
<div class="kb-layout"><div class="kb-copy">
<p class="kb-intro">${esc(item.intro)}</p>
${item.sections.map(([head, ...paragraphs]) => `<h2>${esc(head)}</h2>` + paragraphs.map(text => `<p>${esc(text)}</p>`).join('')).join('')}
<div class="kb-example"><h2>Пример запроса продавцу</h2><p>«${esc(item.request)}»</p>${contact(item.action, esc)}</div>
</div><aside aria-label="Пример из каталога"><a class="kb-product" href="../${target}">${picture(item, '../', false, esc)}<span>${esc(label)} в каталоге →</span></a>
<div class="kb-related"><h2>Читайте также</h2>${rest}<a href="./#questions">Вопросы и ответы →</a></div></aside></div>
</article></main>`
}

module.exports = { directory, articles, featured, questions, home, indexPage, articlePage }
