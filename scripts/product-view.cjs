const productQuestions = require('./engine-questions.cjs')
const engineMeta = require('./engine-meta.cjs')
const { warrantyText, warranty } = require('./merchant.cjs')
const status = (e, esc) => `<span class="${e.status === 'В наличии' ? 'product-stock-ready' : ''}">${esc(e.status)}</span>`

const { engineSpec } = require('../assets/js/dvs-search.js')

function gallery(product, esc) {
  if (!product.gallery.length) {
    const sku = product.sku || product.id
    const label = product.code === sku ? sku : product.code + ' (' + sku + ')'
    return `<div class="lb-photo-request">
      <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M5 6h2l2-3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/></svg>
      <span>Фото по запросу</span>
      <button type="button" data-photo="${esc(label)}" data-sku="${esc(sku)}" onclick="openCallbackModal('Запрос фото — '+this.dataset.photo, {...productSelection(), sku:this.dataset.sku})">Запросить фото</button>
    </div>`
  }
  const frames = product.gallery.map(({ webp, width, height, original, alt, caption }, i) => {
    // When the preview is a scaled copy, keep one frame and link the full image.
    const responsive = original.webp !== webp && original.width > width
      ? ` srcset="../${webp} ${width}w, ../${original.webp} ${original.width}w" sizes="(max-width: 919px) min(84vw, 380px), (max-width: 1279px) 46vw, 570px"` : ''
    const loading = i ? 'loading="lazy" decoding="async"' : 'loading="eager" fetchpriority="high"'
    return `<figure><a href="../${original.webp}"><img width="${width}" height="${height}" ${loading} src="../${webp}"${responsive} alt="${esc(alt)}"></a><figcaption>${esc(caption)}</figcaption></figure>`
  })
  const thumbnails = product.gallery.length < 2 ? '' : product.gallery.map(({webp,caption}, i) => {
    const preview = webp.replace(/^assets\//, 'assets/thumbs/')
    const label = esc(caption)
    return `<button type="button" aria-label="Фото ${i+1} из ${frames.length}. ${label}" title="${label}"${i?'':' aria-current="true"'}><img alt="" width="128" height="128" loading="lazy" decoding="async" src="../${preview}"></button>`
  }).join('')
  const controls = thumbnails ? `<div class="lb-thumbs" role="group" aria-label="Выбор фотографии">${thumbnails}</div>` : ''
  return `<div class="lb-photos" role="group" aria-label="Фотографии ${esc(product.code)}"><div class="product-gallery">${frames.join('')}</div>${controls}</div>`
}

const description = (product, esc, comparison) => product.description
  ? `<section class="product-spec product-description"><h2 class="mb-4">${product.type==='transmission'?'Описание КПП':product.fuelCell?'Описание блока':'Описание двигателя'}</h2><p>${esc(product.description)}</p>${comparison}</section>`
  : ''

function specifications(e) {
  const electric = e.fuel === 'Электричество' || e.fuelCell
  return e.type === 'transmission' ? {
    'Артикул': e.sku !== e.code ? e.sku : '', 'Маркировка': e.code, 'Тип КПП': e.summarySpec,
    'Обозначения семейства': e.aliases.join(', '), 'Привод': e.offerDrive || e.drives,
    'Страна вывоза': e.origin || 'По запросу', 'Пробег': e.mileage,
    'Склад': e.warehouse || (e.hasOffer ? 'Уточните склад перед заказом' : ''), 'Комплектация': e.completeness,
    'Гарантия': warrantyText(e)
  } : {
    'Артикул': e.sku, [e.catalogDesignation ? 'Обозначение в каталоге' : 'Маркировка']: e.code,
    'Другие обозначения': e.engineAliases?.join(', '),
    [e.fuelCell ? 'Узел' : electric ? 'Тип двигателя' : 'Объём и тип']: engineSpec(e.volume),
    [e.fuel === 'Электричество' ? 'Питание' : 'Топливо']: e.fuel,
    'Пробег': e.mileage,
    'Страна вывоза': e.origin, 'Склад': e.warehouse || (e.hasOffer ? 'Уточните склад перед заказом' : ''),
    'Компрессия': electric ? '' : e.compression?.length ? e.compression.join(' / ') + ' бар' : e.hasOffer ? 'Уточняется' : '',
    'Эндоскопия': electric ? '' : e.endoscopy,
    'Проверка ГБЦ': electric ? '' : e.headTest,
    'Комплектация': electric ? '' : e.completeness?.trim() || 'ДВС с навесным оборудованием / ДВС без навесного оборудования',
    'Документы и гарантия': warrantyText(e)
  }
}

function rows(specs, esc) {
  return Object.entries(specs).filter(([,v]) => v)
    .map(([k,v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')
}

function fitHint(item) {
  if (item.fuelCell) return 'Укажите VIN или номер кузова. Сверим исполнение и маркировку блока.'
  const checks = item.type === 'transmission' ? 'маркировку КПП, двигатель и привод'
    : item.fuel === 'Электричество' ? 'тип привода, крепления и разъёмы'
    : 'крепления, разъёмы и навесное оборудование'
  return 'Укажите VIN или номер кузова и год выпуска автомобиля. Сверим ' + checks + '.'
}

function fitPanel(item, listed, subject, esc, models, link, generations = []) {
  // A stock record can have only the seller's model list and no reference rows.
  const rows = item.fitments.length ? item.fitments :
    listed.map(([brand, model]) => ({ brand, model, spec: item.volume }))
  const gear = item.type === 'transmission'
  // Link one matching row per generation. A seller's offer may have no matching
  // table row (e.g. Discovery 3 and 4 share L319). Keep those links separate.
  const remaining = new Set(generations)
  const carLink = (page, name) => `<a class="${link}" href="${esc(page.href)}">${esc(name)}</a>`
  const rowName = r => {
    const name = r.brand + ' ' + r.model.replace(/ ---$/, '')
    if (!r.referenceOnly && r.sourceScope !== 'review') {
      for (const page of remaining) {
        if (page.brand !== r.brand || !page.rows.includes(r.model)) continue
        remaining.delete(page)
        return carLink(page, name)
      }
    }
    return esc(name)
  }
  const details = r => gear
    ? `${r.engineLinks.map(({link,label})=>`<a class="text-[#1D4ED8] font-semibold hover:underline" href="../dvigateli/${link}">${esc(label)}</a>`).join(' / ')} · ${r.drive === '4WD' ? 'Полный привод' : r.axis === 'FWD' ? 'Передний привод' : r.axis === 'RWD' ? 'Задний привод' : 'Одна ведущая ось'} (${r.drive})${item.selectByCode && !r.offer ? ' · Другое исполнение' : ''} <button type="button" class="text-[#1D4ED8] font-semibold hover:underline" data-fitment="${esc([item.sku || item.code,r.brand,r.model,r.engine,r.drive].join(' · '))}" onclick="openCallbackModal('Подбор КПП по VIN',{selection:this.dataset.fitment})">Уточнить это исполнение</button>`
    : esc(engineSpec(r.spec || item.volume))
  const pending = rows.filter(r=>r.sourceScope==='review').map(r=>r.brand+' '+r.model)
  const warning = pending.length ? '<p class="fit-note">Требуют проверки по VIN или номеру кузова — '+esc(pending.join(', '))+'. Совместимость с этими версиями пока не подтверждена.</p>' : ''
  const table = rows.length ? `<table class="fit-table" aria-labelledby="fit-title">
    <thead><tr><th scope="col">Модель и поколение</th><th scope="col">${gear ? 'Двигатель и привод' : item.fuel === 'Электричество' || item.fuelCell ? 'Исполнение' : 'Характеристики ДВС'}</th></tr></thead>
    <tbody>${rows.map(r =>
      `<tr><th scope="row">${rowName(r)}</th><td>${details(r)}</td></tr>`).join('')}</tbody></table>` : ''
  const more = remaining.size
    ? `<p class="fit-note">Двигатели по моделям — ${[...remaining].map(p => carLink(p, p.label)).join(' · ')}</p>` : ''
  return `<section class="fit-panel" aria-labelledby="fit-title">
    <h2 id="fit-title">Применяемость ${gear ? 'КПП' : item.fuelCell ? 'блока' : 'двигателя'} ${esc(item.code)}</h2>
    ${models ? `<p class="product-models">${models}</p>` : ''}
    <p class="fit-note">${gear
      ? item.selectByCode ? 'В таблице указаны варианты этого семейства КПП. Для проверки конкретной коробки пришлите VIN или номер кузова и фото маркировки вашей КПП.'
      : (item.hasOffer ? `Цена и наличие указаны для ${esc(item.offerDrive)} с ${item.offerEngine.includes(',') ? 'двигателями' : 'двигателем'} ${esc(item.offerEngine)}. ` : '') + 'В таблице приведены варианты семейства. Выберите строку с вашим двигателем и приводом.'
      : item.fuelCell ? 'В таблице указаны модели с этим блоком.'
      : item.hasOffer && item.showOfferForFitments && item.offerModels
      ? 'В таблице перечислены модели, на которые устанавливали ' + esc(item.code) + '. Цена и наличие относятся к двигателю в этой карточке. Совместимость зависит от года выпуска и типа привода.'
      : item.hasOffer && item.offerMake
      ? 'Наличие и пробег указаны для двигателя ' + esc([item.offerMake,...item.additionalOfferMakes||[]].join(' / ')) + '. Для других марок с этой же маркировкой проверим исполнение отдельно.'
      : item.fitments.length
      ? 'В таблице указаны модели с этой маркировкой двигателя. Комплектация может отличаться.'
      : 'Модели из описания товара. Точную модификацию уточним при подборе.'}</p>
    ${warning}${table}${more}
    <div class="fit-foot"><p>${fitHint(item)}</p>
    <button type="button" data-item="${esc(subject)}" onclick="openCallbackModal('Проверка по VIN — '+this.dataset.item, productSelection())">Проверить по VIN</button></div>
  </section>`
}

// The same facts feed the summary and the full specification. Keep unknown measurements unknown.
function summary(item, facts, esc) {
  const keys = item.type === 'transmission' ? ['Тип КПП','Привод'] : ['Объём и тип','Комплектация','Тип двигателя','Узел']
  const values = keys.map(k=>facts[k]).filter(Boolean)
  const variant = item.versions?.length && item.price > 0 && facts['Пробег'] && facts['Страна вывоза']
  if (variant) values.unshift('Пробег ' + facts['Пробег'], 'Страна вывоза — ' + facts['Страна вывоза'])
  if (item.price > 0) {
    if (item.type === 'transmission' && facts['Комплектация']) values.push(facts['Комплектация'])
    if (facts['Документы и гарантия']?.includes('ГТД')) values.push('ГТД')
  }
  const days = warranty(item)?.durationOfWarranty.value
  if (days) values.push('Гарантия ' + (facts['Документы и гарантия'] || facts['Гарантия']).trim().replace(/^(?:ГТД,\s*)?гарантия\s+/i,''))
  const highlights = rows({'Пробег':!variant && facts['Пробег'], 'Страна вывоза':!variant && facts['Страна вывоза'], 'Компрессия':facts['Компрессия']}, esc)
  return {
    subtitle: values.length ? `<p class="lb-item-sub">${esc(values.join(' · '))}</p>` : '',
    stats: highlights ? `<dl class="lb-item-stats">${highlights}</dl>` : ''
  }
}

function purchaseNote(item, facts, esc) {
  if (!(item.price > 0)) return ''
  const terms = item.type === 'transmission'
    ? 'До оплаты уточните комплектность, документы, дату начала гарантии и условия возврата.'
    : 'До оплаты уточните дату начала гарантии, требования к установке и условия возврата.'
  const warehouse = facts['Склад']
  const location = !warehouse || /уточн/i.test(warehouse)
    ? 'Уточните склад отправки. '
    : 'Склад · ' + esc(warehouse) + '. '
  return '<p class="lb-item-sub">' + location + terms + '</p>'
}

function gearboxQuote(item, esc) {
  if (item.type !== 'transmission' || !item.hasOffer || !(item.price > 0) || item.status !== 'В наличии') return ''
  const sku = esc(encodeURIComponent(item.sku))
  return `<h2 id="lb-delivery" tabindex="-1" data-native-scroll>Стоимость и доставка КПП</h2><p>Укажите город доставки. Уточним наличие, комплектацию и цену КПП ${esc(item.code)}. Стоимость доставки рассчитывает выбранная транспортная компания.</p><p><a class="underline" href="../dostavka.html#cargo=transmission&amp;sku=${sku}">Выбрать город и перевозчика для отдельной КПП</a></p>`
}

// A family can include other fitments. The price belongs to the individual SKU.
const accentGetz = ['Hyundai Accent и Getz', '2WD',
  'Двигатели для Accent — G4EC, G4ED или G4EE, для Getz — G4ED или G4EE. Для Kia Cerato и Rio цену уточните отдельно.']
const transmissionOffers = {
  JF011E: ['Nissan', 'MR20DE 2,0 л, полный привод 4WD',
    'Для 2WD или другого двигателя уточните стоимость отдельно.'],
  U250E: ['Toyota Camry XV40', '2AZ-FE 2,4 л, 2WD',
    'Гидротрансформатор входит в цену. Перед заказом сверим индекс коробки.'],
  A4CF1: ['Hyundai и Kia', 'G4FC 1,6 л, 2WD',
    'Для G4FA, G4ED и G4EE уточните стоимость отдельно.'],
  iB5: ['Ford Focus II DA3', 'HWDA, HXDA или QQDB, 2WD',
    'Для Focus DYB с двигателем PNDA уточните цену отдельно.'],
  '4F27E': ['Ford Focus II DA3', 'HWDA или AODA, 2WD',
    'Перед заказом сверим номер коробки по табличке Ford.'],
  'FW6A-EL': ['Mazda 3 BM, Mazda 6 GJ и CX-5 KE', 'PE-VPS 2,0 л, 2WD',
    'Для полноприводной CX-5 уточните цену FW6AX-EL.'],
  AF17: ['Opel Astra G и H', 'Z18XE, 2WD, код TB',
    'Для Z18XER и A18XER уточните исполнение и цену отдельно.'],
  '55-51SN': ['Volvo XC90 I', 'B5254T2 2,5 л, 4WD',
    'Гидротрансформатор входит в цену. Сверим номер Volvo на табличке АКПП.'],
  'A4AF3-68760': accentGetz,
  'A4AF3-70060': accentGetz,
  '1XT2D': ['Nissan Qashqai J10, Dualis J10 и X-Trail T31', 'MR20DE, 4WD',
    'Перед заказом сверим номер 31020-1XT2D. Для 2WD уточните цену отдельно.'],
  '1XT0D': ['Nissan Serena NC25', 'MR20DE, 4WD',
    'Для Qashqai J10 отдельно проверим совместимость и стоимость.'],
  F4A42: ['Hyundai Tucson JM и Kia Sportage KM', 'G4GC 2,0 л, 4WD',
    'Для D4EA и G6BA уточните стоимость отдельно.'],
  '1XF1C': ['Nissan X-Trail T31 и Renault Koleos I', 'QR25DE / 2TR, 4WD',
    'Перед заказом сверим номер 31020-1XF1C и фланец углового редуктора.'],
  '6T40': ['Chevrolet Cruze J300', 'F18D4, 2WD, код 1CHW',
    'Для других версий Cruze, Orlando и Opel Mokka уточните исполнение и цену отдельно.']
}

function transmissionPriceNote(item, esc) {
  if (item.type !== 'transmission' || !(item.price > 0) || !item.hasOffer) return ''
  const offer = transmissionOffers[item.sku]
  if (!offer) return ''
  const [models, spec, advice] = offer
  const unit = item.kind === 'Вариатор' ? 'этот вариатор' : 'эту ' + item.kind
  const mileage = item.sku !== item.code && item.mileage
    ? ' с пробегом <b>' + esc(item.mileage).replace(/ /g, '&nbsp;') + '</b>' : ''
  return `<p class="text-sm text-slate-600" data-price-note>Цена указана за ${esc(unit)}${mileage} для ${esc(models)} (<b>${esc(spec)}</b>). ${esc(advice)}</p>`
}

function overview({item, h1, price, jump, choices, makes, facts, request, subject, esc}) {
  const title = `<h1>${esc(h1)}</h1>`
  const cost = `<strong>${price}</strong><span class="product-sku">Арт. ${esc(item.sku||item.id)}</span>`
  const priceNote = transmissionPriceNote(item, esc)
  const info = `<div class="product-info" data-options="${esc(JSON.stringify([...choices.values()]))}">`
  const {subtitle, stats} = summary(item, facts, esc)
  return `<div class="lb-item">
      ${gallery(item, esc)}
      ${info}
        <div class="price-line"><div class="lb-makes">${esc([...makes].join(' / ') || item.brand || '')}</div>${status(item,esc)}
          ${title}${subtitle}${cost}
        </div>${priceNote}
        ${purchaseNote(item, facts, esc)}${stats}
        <button type="button" class="lb-vin" data-vin-item="${esc(subject)}" onclick="openCallbackModal('Проверка по VIN — '+this.dataset.vinItem, productSelection())">Проверить совместимость по VIN</button>
        ${request}
        <div class="lb-item-links">${jump}<a href="#lb-details">Характеристики и гарантия ↓</a><a href="#lb-delivery">Расчёт доставки ↓</a></div>
      </div>
    </div>`
}

function layout(item, facts, fit, esc, comparison) {
  const text = description(item, esc, comparison)
  const details = `<section class="product-spec" id="lb-details" tabindex="-1" data-native-scroll><h2>Характеристики и проверка</h2><dl>${rows(facts,esc)}</dl></section>`
  return `<div class="product-layout">
    <div class="product-media">${text}${details}</div>
    <div class="product-details">${fit}</div>
  </div>`
}

// Limit cross-links to an exact make and generation, never a partial model match.
function relatedIndex(products) {
  const index = new Map()
  const key = row => row.brand + '|' + row.model
  for (const product of products) {
    for (const row of product.fitments) {
      if (!row.model) continue
      if (!index.has(key(row))) index.set(key(row), [])
      index.get(key(row)).push(product)
    }
  }
  return item => {
    const matches = new Set()
    for (const row of item.fitments) {
      for (const other of index.get(key(row)) || []) {
        if (other !== item && other.code !== item.code) matches.add(other)
        if (matches.size === 10) return [...matches]
      }
    }
    return [...matches]
  }
}

// Only use alternatives that the generation comparison actually presents.
// An engine for another version of this car is not a confirmed replacement.
function compareOffers(item, pages, other, esc, link) {
  const peers = new Map()
  for (const page of pages) {
    for (const peer of page.offers) {
      if (peer.code === item.code || peer === other) continue
      if (!peers.has(peer)) peers.set(peer, page.label)
    }
  }
  if (!peers.size) return ''
  const links = [...peers].map(([peer,model]) => {
    const detail = peer.versions?.length ? ' · ' + (peer.mileage || peer.sku) : ''
    return `<a class="${link}" href="${peer.url}">${esc(peer.code + detail)} <span class="text-sm font-normal text-slate-600">${esc(model)}</span></a>`
  })
  return `<section class="product-related"><h2>Двигатели для других версий этих моделей</h2><p class="fit-note">В одном поколении встречаются разные моторы. Перед заменой сверьте маркировку и проверьте совместимость по VIN.</p><div>${links.join('')}</div></section>`
}

function pageInfo(item, listed, dir, brandFile, delivery) {
  const brands = new Set([...item.fitments.map(r => r.brand), ...listed.map(r => r[0])])
  const combustion = item.type === 'engine' && item.fuel !== 'Электричество' && !item.fuelCell
  // Keep the full name for breadcrumbs, structured data and distinguishing variants in search.
  const name = item.displayName || 'Двигатель ' + item.brand + ' ' + item.code
  const h1 = combustion ? 'ДВС ' + item.code : productTitle(name)
  const crumbs = [['Главная', ''], [item.type === 'transmission' ? 'Каталог КПП' : 'Каталог двигателей', dir]]
  if (brands.size === 1) {
    const [make] = brands
    crumbs.push([make, dir + brandFile(make)])
  }
  crumbs.push([name, dir + item.url])
  const price = item.price > 0 ? item.price.toLocaleString('ru') + ' ₽' : 'Цена по запросу'
  const info = { item, name, h1, price, crumbs }
  if (item.type === 'engine' && !item.fuelCell) return { ...info, ...engineMeta(item, listed, delivery) }

  const heading = name.startsWith('Двигатель ') && name.endsWith(' ' + item.code)
    ? 'Двигатель ' + item.code + ' ' + item.brand
    : name
  const suffix = (item.price > 0 ? ' — цена и ' : ' — ') + 'подбор по VIN'
  const budget = 70 - ' | Agregatka'.length
  const short = heading.length > budget ? heading.replace(/^Электродвигатель /,'Электромотор ') : heading
  const base = short.length > budget && short.includes(' / ') ? short.split(' / ')[0] : short
  const title = base.length + suffix.length <= budget ? base + suffix
    : item.price > 0 && base.length + 7 <= budget ? base + ' — цена' : base
  const models = [...new Set(item.fitments.map(r => r.model).filter(Boolean))]
  const summary = item.type === 'transmission'
    ? [item.aliases.join(', '), item.offerEngine || item.enginesLabel].filter(Boolean).join(' · ')
    : engineSpec(item.summarySpec || item.volume).replaceAll('\u00a0', ' ')
  const meta = [name, summary, models.length ? models.slice(0, 3).join(', ') : item.models, price, 'Подбор по VIN']
  if (meta.join(' · ').length > 165) meta.splice(2, 1)
  return { ...info, title, description: item.metaDescription || meta.filter(Boolean).join(' · ') }
}

const { productTitle, mazdaFamily, labelMake } = require('../assets/js/dvs-search.js')
exports.renderProducts = ({ products, models, options, fitments, page, box, btn, link, dir, brandFile, esc, transmissions, generations, delivery }) => {
  const direct = Map.groupBy(fitments, r => r[4])
  const related = relatedIndex(products)
  const byId = new Map(products.map(p => [p.id, p]))
  for (const item of products) {
    const listed = direct.get(item.url) || []
    const shipping = delivery?.get(item.url)
    const pages = generations?.get(item.url) || []
    const info = pageInfo(item, listed, dir, brandFile, !!shipping)
    const { h1, title, price, crumbs } = info
    const gear = item.type === 'transmission'
    const subject = gear ? [item.sku || item.code, item.offerEngine, item.offerDrive].filter(Boolean).join(' ') : item.code + ' (' + item.sku + ')'
    const pairs = [...(transmissions?.get(item.url) || [])].map(([url,p]) =>
      `<a class="${link}" href="../kpp/${url}${p.reference?'#fit-title':''}">${esc([p.kind + ' ' + p.code, p.detail].filter(Boolean).join(' · '))} <span class="text-sm font-normal text-slate-600">${esc([...p.models].join(', '))}</span></a>`).join('')
    const trail = crumbs.map(([label, path], i) => {
      if (i === crumbs.length - 1) return `<li aria-current="page">${esc(label)}</li>`
      const href = path === dir ? 'index.html#catalog' : path ? path.slice(dir.length) : '../index.html'
      return `<li><a class="${link}" href="${href}">${esc(label)}</a></li>`
    }).join('')
    // A similar marking is not an alias or another offer of this product.
    const other = byId.get(item.compareWith)
    if (item.compareWith && (!other || other === item || other.compareWith !== item.id || !item.description))
      throw Error('Invalid comparison for ' + item.id)
    const comparison = other
      ? `<p class="mt-3">Похожая маркировка у другого двигателя — <a class="${link} underline" href="${other.url}">${esc(other.code + ' · ' + engineSpec(other.volume))}</a>.</p>`
      : ''
    const alternatives = shipping ? '' : related(item).filter(p => p !== other).map(p =>
      `<a class="${link}" href="${p.url}">${esc(p.code)}</a>`).join('')
    const versions = item.versions?.map(v=>{
      const peer = byId.get(v.id)
      const label = [v.brand,peer.mileage,peer.origin,v.sku].filter(Boolean).join(' · ')
      return `<a class="${link}" href="${v.url}">${esc(label)}</a>`
    }).join(' ')
    const choices = new Map(), makes = new Set()
    const addChoice = (label, model, variant) => {
      if (!choices.has(label)) choices.set(label, [label,model,[]])
      if (!choices.get(label)[2].includes(variant)) choices.get(label)[2].push(variant)
    }
    for (const [make, model, code,,,engine,drive] of options.get(item.url) || []) {
      const marque = make === 'VW' ? 'Volkswagen' : make
      makes.add(marque)
      const label = marque + ' ' + model
      const variant = gear ? [code,engine,drive].join(' · ') : code
      addChoice(label,model,variant)
      // The product form accepts only entries derived from this SKU's own rows.
      const family = mazdaFamily(make,model)
      if (family) addChoice(make+' '+family,'',variant)
    }
    const modelList = esc(models.get(item.url) || 'Модели уточняются')
    const facts = specifications(item)
    const fit = fitPanel(item, listed, subject, esc, modelList, link, pages)
    const brandLinks = shipping ? [...new Set(pages.map(p => p.brand))]
      .filter(make => !crumbs.some(([,path]) => path === dir + brandFile(make)))
      .map(make => `<a class="${link}" href="${brandFile(make)}">Двигатели ${esc(labelMake(make))}</a>`) : []
    const browse = brandLinks.length ? `<nav class="product-related" aria-label="Каталог по маркам"><div>${brandLinks.join('')}</div></nav>` : ''
    const more = shipping ? compareOffers(item, pages, other, esc, link) + browse
      : alternatives ? `<section class="product-related"><h2>Другие ${gear ? 'КПП' : 'двигатели'} для этих моделей</h2>${gear ? '<p class="fit-note">У разных комплектаций одной модели коробки могут отличаться.</p>' : ''}<div>${alternatives}</div></section>` : ''
    const deliveryInfo = shipping || gearboxQuote(item, esc) || `<h2 id="lb-delivery" tabindex="-1" data-native-scroll>${gear ? 'Стоимость и доставка КПП' : 'Что входит в стоимость?'}</h2><p>Укажите город доставки. Уточним наличие, комплектацию и цену ${gear ? 'КПП' : item.fuelCell ? 'блока' : 'двигателя'} ${esc(item.code)}, рассчитаем стоимость отправки.</p>${gear ? '' : '<a class="inline-block mt-3 underline" href="../dostavka.html">Рассчитать доставку</a>'}`
    const questions = productQuestions(item, esc)
    const jump = questions
      ? '<a href="#questions" class="product-questions-link">Вопросы и ответы ↓</a>'
      : '<a href="#fit-title">Применяемость по моделям ↓</a>'
    const request = `<button type="button" class="${btn}" data-item="${esc(subject)}" onclick="openCallbackModal('Запрос ${gear?'КПП':item.fuelCell?'блока топливных элементов':item.fuel==='Электричество'?'электродвигателя':'ДВС'} '+this.dataset.item, productSelection())">${gear ? 'Запросить КПП' : item.price > 0 ? 'Запросить двигатель' : 'Запросить цену'}</button>`
    const body = `<main class="product-page ${box}">
      <nav class="product-trail" aria-label="Путь по каталогу"><ol>${trail}</ol></nav>
      ${overview({item,h1,price,jump,choices,makes,facts,request,subject,esc})}
      ${versions ? `<section class="product-related"><h2>Другие предложения ${esc(item.code)}</h2><div>${versions}</div></section>` : ''}
      ${layout(item, facts, fit, esc, comparison)}${questions}
      ${pairs ? `<section class="product-related"><h2>Коробки передач для ${esc(item.code)}</h2><p class="fit-note">Выберите модель и проверьте привод и исполнение КПП в таблице применяемости.</p><div>${pairs}</div></section>` : ''}
      ${more}
      <section class="vin-box"><div>${deliveryInfo}</div>
        <button type="button" data-sku="${esc(item.sku || item.id)}" data-quote="${esc(subject)}" aria-haspopup="dialog" aria-controls="callbackModal" onclick="openCallbackModal('Расчёт доставки${gear ? ' КПП' : ''} — '+this.dataset.quote, {...productSelection(), sku:this.dataset.sku}, 'delivery')">Запросить расчёт</button>
      </section>
    </main>`
    page(dir + item.url, title, info.description, body, { product: info })
  }
}
