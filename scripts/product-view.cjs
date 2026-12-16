exports.status=(e,esc)=>`<span class="${e.status==='В наличии'?'product-stock-ready':''}">${esc(e.status)}</span>`

exports.gallery = (product, esc) => {
  if (!product.gallery.length) return ''
  const frames = product.gallery.map(({ webp, width, height, original, alt, caption }, i) => {
    // When the preview is a scaled copy, keep one frame and link the full image.
    const responsive = original.webp !== webp && original.width > width
      ? ` srcset="../${webp} ${width}w, ../${original.webp} ${original.width}w" sizes="(max-width: 919px) min(84vw, 380px), (max-width: 1279px) 46vw, 570px"` : ''
    const loading = i ? 'loading="lazy" decoding="async"' : 'loading="eager" fetchpriority="high"'
    return `<figure><a href="../${original.webp}"><img width="${width}" height="${height}" ${loading} src="../${webp}"${responsive} alt="${esc(alt)}"></a><figcaption>${esc(caption)}</figcaption></figure>`
  })
  return `<div class="product-gallery">${frames.join('')}</div>`
}

exports.layout = (product, esc, fit) => {
  const media = exports.gallery(product, esc) + exports.description(product, esc)
  const specs = exports.specs(product, esc)
  if (!media) return `<div class="product-layout">${fit}${specs}</div>`
  return `<div class="product-layout"><div class="product-media">${media}</div><div class="product-details">${fit}${specs}</div></div>`
}

exports.description = (product, esc) => product.description
  ? `<section class="product-spec product-description"><h2 class="mb-4">Описание двигателя</h2><p>${esc(product.description)}</p></section>`
  : ''

exports.specs = (e, esc) => {
  const specs = {
    'Артикул': e.id, 'Объём': e.volume, 'Топливо': e.fuel, 'Пробег': e.mileage,
    'Страна вывоза': e.origin, 'Склад': e.warehouse,
    'Компрессия': e.compression?.length ? e.compression.join(' / ') + ' бар' : 'Уточняется',
    'Эндоскопия': e.endoscopy, 'Комплектация': e.completeness, 'Документы и гарантия': e.docs
  }
  const details = Object.entries(specs).filter(([,v]) => v)
    .map(([k,v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')
  return `<section class="product-spec"><h2>Характеристики и проверка</h2><dl>${details}</dl></section>`
}
