// Temporary, separate copies for the VK import. Never replace the website gallery.
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const images = require('./vk-images.json')
const legacy = require('./legacy-photos.json')

async function build(out) {
  const assets = path.join(out, 'assets')
  const target = path.join(assets, 'vk')
  if (new Set(images).size !== images.length) throw Error('Duplicate VK image')
  fs.mkdirSync(target)
  for (const name of images) {
    if (!/^[a-z0-9]+\/[a-z0-9-]+$/.test(name)) throw Error('Invalid VK image name')
    const jpg = path.join(target, name + '.jpg')
    fs.mkdirSync(path.dirname(jpg), { recursive: true })
    // Keep links in existing VK imports stable when a website cover is renamed.
    const source = 'assets/' + name + '.webp'
    const { format, width, height } = await sharp(path.join(out, legacy[source] || source))
      .rotate().flatten({ background: '#ffffff' }).jpeg({ quality: 90 }).toFile(jpg)
    const short = Math.min(width, height)
    if (format !== 'jpeg' || short < 400 || Math.max(width, height) > 20 * short)
      throw Error('Invalid VK image: ' + name)
  }
  console.log('VK import:', images.length, 'JPEG copies')
}

build(process.argv[2]).catch(error => { console.error(error); process.exitCode = 1 })
