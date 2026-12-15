const fs = require('node:fs')
const sharp = require('sharp')
process.chdir(__dirname + '/..')
const { products } = require('./catalog.json')

async function buildMedia() {
  const map = {}
  const folders = new Set()
  for (const product of products) {
    const { id, thumbnail, photos } = product
    if (!thumbnail && !photos.length) continue
    const code = product.code.trim().split(/\s/)[0].toLowerCase().replace(/-/g, '')
    if (!/^[a-z0-9]+$/.test(code) || folders.has(code)) {
      throw Error('Invalid or duplicate photo folder for ' + id)
    }
    folders.add(code)
    const base = 'assets/' + code + '/' + code + '-'
    for (const [i, file] of [thumbnail, ...photos].entries()) {
      if (!i && !file) continue
      const expected = base + (i || 'preview') + '.webp'
      if (file !== expected) throw Error(id + ' expected ' + expected)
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
      const item = { webp: file, width, height }
      const alt = base + 'preview.avif'
      if (!i && fs.existsSync(alt)) {
        const a = await sharp(alt).metadata()
        if (width !== a.width || height !== a.height) throw Error('Invalid preview ' + alt)
        item.avif = alt
      }
      map[(i ? '' : 'small:') + file] = item
    }
  }
  fs.writeFileSync('scripts/media.json', JSON.stringify(map))
  console.log(folders.size, 'products with photos,', Object.keys(map).length, 'images')
}

module.exports = buildMedia
if (require.main === module) buildMedia().catch(e => { console.error(e); process.exitCode = 1 })
