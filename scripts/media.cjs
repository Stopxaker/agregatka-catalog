const fs = require('node:fs')
const crypto = require('node:crypto')
const sharp = require('sharp')
const path = require('node:path')
const captions = require('./photo-captions.json')
const legacy = require('./legacy-photos.json')

// Keep tiny selectors separate from the original photos and the image sitemap.
async function makeThumbnail(file) {
  const dest = file.replace(/^assets\//, 'assets/thumbs/')
  if (file === dest) throw Error('Bad thumbnail path ' + file)
  fs.mkdirSync(path.dirname(dest), {recursive: true})
  await sharp(file).resize(128, 128, {fit: 'inside', withoutEnlargement: true})
    .webp({quality: 78, effort: 4}).toFile(dest)
  return dest
}
process.chdir(__dirname + '/..')
const { products } = require('./catalog.json')
const { photoFiles } = require('./photo-names.cjs')

async function buildMedia() {
  const map = {}
  const thumbs = {}
  const folders = new Set()
  for (const product of products) {
    const { id, thumbnail, photos } = product
    if (!thumbnail && !photos.length && !product.archivedPhotos?.length) continue
    const { folder, files } = photoFiles(product)
    if (folders.has(folder)) throw Error('Duplicate photo folder for ' + id)
    folders.add(folder)
    const cover = captions[thumbnail]?.full
    const frames = new Set([thumbnail,...photos].filter(f => f && f !== cover))
    for (const [i, file] of files.entries()) {
      if (!i && !file) continue
      if (!fs.existsSync(file)) {
        const inputs = ['png', 'jpg', 'jpeg'].map(ext => file.slice(0, -4) + ext).filter(f => fs.existsSync(f))
        if (inputs.length !== 1) throw Error('Expected one source for ' + file)
        const bytes = await sharp(inputs[0]).rotate()
          .resize({ width: i ? 1400 : 800, height: i ? 1400 : 600, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: i ? 80 : 82, effort: 6 }).toBuffer()
        fs.writeFileSync(file, bytes, { flag: 'wx' })
      }
      const { width, height, format } = await sharp(file).metadata()
      if (format !== 'webp') throw Error('Invalid WebP ' + file)
      if (frames.size > 1 && frames.has(file)) {
        const thumb = await makeThumbnail(file)
        thumbs[thumb] = crypto.hash('sha256', fs.readFileSync(thumb))
      }
      const item = { webp: file, width, height }
      const alt = file.slice(0, -4) + 'avif'
      if (!i && fs.existsSync(alt)) {
        const a = await sharp(alt).metadata()
        if (width !== a.width || height !== a.height) throw Error('Invalid preview ' + alt)
        item.avif = alt
      }
      map[(i ? '' : 'small:') + file] = item
    }
  }
  // Cached pages may still request a gallery selector by its former name.
  for (const [old, target] of Object.entries(legacy)) {
    if (!old.startsWith('assets/thumbs/')) continue
    if (!/^assets\/thumbs\/[a-z0-9]+\/[a-z0-9-]+\.webp$/.test(old) ||
        !Object.hasOwn(thumbs, target) || Object.hasOwn(legacy, target) || Object.hasOwn(thumbs, old)) {
      throw Error('Invalid thumbnail alias ' + old)
    }
    fs.copyFileSync(target, old)
    thumbs[old] = thumbs[target]
  }
  fs.writeFileSync('scripts/media.json', JSON.stringify(map))
  fs.writeFileSync('scripts/thumbnail-hashes.json', JSON.stringify(thumbs, null, 2) + '\n')
  console.log(folders.size, 'products with photos,', Object.keys(map).length, 'images')
}

module.exports = buildMedia
if (require.main === module) buildMedia().catch(e => { console.error(e); process.exitCode = 1 })
