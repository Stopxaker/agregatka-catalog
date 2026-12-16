// Build one ordered set for tile, gallery, sharing metadata and image sitemap.
const captions = require('./photo-captions.json')
const media = require('./media.json')
const { photoIdentity } = require('./photo-names.cjs')

function photosFor(product) {
  const { thumbnail, photos, code } = product
  if (!thumbnail && !photos.length) return []
  const full = thumbnail && captions[thumbnail]?.full
  if (full && !photos.includes(full)) throw Error('Missing cover original for ' + code)
  const paths = thumbnail ? [thumbnail, ...photos.filter(path => path !== full)] : photos
  const { label } = photoIdentity(product)

  return paths.map(path => {
    const preview = path === thumbnail
    const file = media[(preview ? 'small:' : '') + path]
    const original = preview && full ? media[full] : file
    const entry = captions[original.webp]
    const caption = typeof entry === 'string' ? entry : entry?.caption
    if (!caption?.trim() || caption.trim() !== caption) throw Error('Missing caption for ' + original.webp)
    const alt = entry.alt || label + ' — ' + caption[0].toLowerCase() + caption.slice(1)
    if (!alt.includes(code.split(' ')[0])) throw Error('Check image code for ' + path)
    return { ...file, original, caption, alt }
  })
}

function imageUrls(product, site) {
  return product.gallery.map(photo => site + photo.webp)
}

module.exports = { photosFor, imageUrls }
