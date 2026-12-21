// Use the offer's make for photos, even if the fitment list includes other makes.
function photoIdentity(product) {
  const { id, code, volume, brand, photoBrand } = product
  const marking = code.trim().split(/\s/)[0].toLowerCase().replace(/[-.]/g, '')
  // Use separate directories for physical units with the same engine code.
  const folder = marking + (product.skuSuffix || '').toLowerCase()
  const make = photoBrand || brand.replace(/^VAG \(/, '').split(' / ')[0]
  const name = make === 'VW' ? 'Volkswagen' : make
  const slug = name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ +/g, '-')
  if (!/^[a-z0-9]+$/.test(folder) || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(slug)) {
    throw Error('Invalid photo make or code for ' + id)
  }
  const litres = volume?.match(/^\d+[.,]\d+/)?.[0]
  const label = name + ' ' + code + (litres ? ' ' + litres.replace('.', ',') + ' л' : '')
  const dir = 'assets/' + folder + '/'
  const stem = slug + '-' + marking + '-'
  const prefix = dir + stem
  const coverPrefix = dir + (product.type === 'transmission' ? 'kpp-' : 'dvigatel-') + stem
  return { folder, label, prefix, coverPrefix, litres }
}

function photoFiles(product) {
  const { folder, prefix, coverPrefix, litres } = photoIdentity(product)
  // Keep old photo URLs available, even after a frame leaves the public gallery.
  const files = [product.thumbnail, ...product.photos, ...(product.archivedPhotos || [])]
  const seen = new Set()
  for (const [i, file] of files.entries()) {
    if (!i && !file) continue
    const start = i ? prefix : coverPrefix
    const suffix = file.startsWith(start) ? file.slice(start.length) : ''
    if (!i && product.type === 'engine' && (!litres || suffix !== litres.replace(/[.,]/, '-') + '.webp')) {
      throw Error(product.id + ' invalid engine cover ' + file + ' (expected ' + coverPrefix + ' and displacement)')
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*\.webp$/.test(suffix) || /^\d+\.webp$/.test(suffix) || seen.has(file)) {
      throw Error(product.id + ' invalid or duplicate photo ' + file + ' (expected ' + start + '...)')
    }
    seen.add(file)
  }
  return { folder, files }
}

module.exports = { photoIdentity, photoFiles }
