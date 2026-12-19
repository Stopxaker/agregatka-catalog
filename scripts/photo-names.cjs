// Use the offer's make for photos, even if the fitment list includes other makes.
function photoIdentity(product) {
  const { id, code, volume, brand, photoBrand } = product
  const folder = code.trim().split(/\s/)[0].toLowerCase().replace(/[-.]/g, '')
  const make = photoBrand || brand.replace(/^VAG \(/, '').split(' / ')[0]
  const name = make === 'VW' ? 'Volkswagen' : make
  const slug = name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ +/g, '-')
  if (!/^[a-z0-9]+$/.test(folder) || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(slug)) {
    throw Error('Invalid photo make or code for ' + id)
  }
  const litres = volume?.match(/^\d+[.,]\d+/)?.[0]
  const label = name + ' ' + code + (litres ? ' ' + litres.replace('.', ',') + ' л' : '')
  const prefix = 'assets/' + folder + '/' + slug + '-' + folder + '-'
  return { folder, label, prefix }
}

function photoFiles(product) {
  const { folder, prefix } = photoIdentity(product)
  // Keep old photo URLs available, even after a frame leaves the public gallery.
  const files = [product.thumbnail, ...product.photos, ...(product.archivedPhotos || [])]
  const seen = new Set()
  for (const [i, file] of files.entries()) {
    if (!i && !file) continue
    const suffix = file.startsWith(prefix) ? file.slice(prefix.length) : ''
    if (!/^[a-z0-9]+(-[a-z0-9]+)*\.webp$/.test(suffix) || /^\d+\.webp$/.test(suffix) || seen.has(file)) {
      throw Error(product.id + ' invalid or duplicate photo ' + file + ' (expected ' + prefix + '...)')
    }
    seen.add(file)
  }
  return { folder, files }
}

module.exports = { photoIdentity, photoFiles }
