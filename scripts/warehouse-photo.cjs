// Use one permanent image URL for the lightbox, structured data and image sitemap.
const base = 'assets/warehouse/sklad-dvigateley-agregatka-prohod-'
const width = 1788, height = 1335
const webp = base + width + '.webp'
const avif = base + width + '.avif'
const alt = 'Ряды контрактных двигателей и погрузчик на складе Agregatka'
const share = 'assets/images/sklad-agregatka-1200x630.jpg'

// Cover crops horizontally on desktop. Keep the 1788 px file for the dialog.
const widths = [640, 768, 960, 1200, 1440]
const sizes = '(max-width: 760px) calc(100vw - max(32px, 6vw)), (max-width: 1023px) 600px, min(56vw, 768px)'
const srcset = format => widths.map(w => base + w + '.' + format + ' ' + w + 'w').join(', ')

function picture(esc, full = false) {
  const size = full ? '' : ' sizes="' + sizes + '"'
  const source = full ? avif : srcset('avif')
  const fallback = full ? webp : base + '960.webp'
  const attributes = full ? 'loading="lazy" decoding="async"' :
    'srcset="' + srcset('webp') + '"' + size + ' fetchpriority="high"'
  return '<picture><source type="image/avif" srcset="' + source + '"' + size + '>' +
    '<img src="' + fallback + '" width="' + width + '" height="' + height + '" alt="' +
    esc(alt) + '" ' + attributes + '></picture>'
}

module.exports = { webp, avif, width, height, alt, share, widths, base, picture }
