// Read-only preflight. Original photos stay in the ZIP and never become file paths.
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { spawnSync } = require('node:child_process')
const sharp = require('sharp')
const EngineZip = require('./archive.js')
const EngineGallery = require('./gallery.js')
const consolidate = require('../../scripts/consolidate.cjs')
const families = require('../../scripts/engine-families.json')
const { photosFor } = require('../../scripts/photos.cjs')

// Reuse the text importer's validation without ever passing --apply.
function checkFields(changes) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agregatka-check-'))
  const file = path.join(dir, 'changes.json')
  try {
    fs.writeFileSync(file, JSON.stringify(changes), { flag: 'wx', mode: 0o600 })
    const result = spawnSync(process.execPath, [path.join(__dirname, 'import.cjs'), file], {
      encoding: 'utf8'
    })
    if (result.error) throw result.error
    if (result.status !== 0) throw Error(result.stderr.trim() || 'Не удалось проверить характеристики')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

async function checkImage(blob, info) {
  const name = info.path
  const expected = name.split('.').at(-1)
  const err = 'Повреждено изображение ' + name
  let actual
  try {
    const image = sharp(Buffer.from(await blob.arrayBuffer()), { failOn: 'truncated' })
    const metadata = await image.metadata()
    actual = metadata.format === 'heif' && metadata.compression === 'av1' ? 'avif'
      : metadata.format === 'jpeg' ? 'jpg' : metadata.format
    // Checking only metadata misses files that end immediately after the header.
    if (actual === expected) await image.stats()
  } catch {
    throw Error(err)
  }
  if (actual !== expected) throw Error('Формат изображения не соответствует расширению ' + name)
  return info
}

async function checkArchive(blob) {
  const files = await EngineZip.unpack(blob)
  const catalog = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../scripts/catalog.json'), 'utf8'))
  const engines = catalog.products.filter(p => p.type === 'engine')
  const primary = new Map(families.map(f => [f.id, f.primary]))
  const listings = new Map(consolidate(engines).products.map(p => {
    const id = primary.get(p.id) || p.id
    const pictures = photosFor(p).map(a => ({ path: a.original.webp }))
    return [id, { id, sku: p.sku, code: p.code, pictures }]
  }))
  // The same checks as the browser, but against today's local catalog, not the snapshot.
  const { changes, albums } = await EngineGallery.unpack(files, listings, new Map(), checkImage)
  checkFields(changes)
  let removed = 0
  for (const [id, album] of albums) {
    const kept = new Set(album.order)
    removed += listings.get(id).pictures.filter(p => !kept.has(p.path)).length
  }
  return { changes: changes.changes.length, galleries: albums.size, originals: files.size - 2, removed }
}

async function run(args) {
  if (args.length !== 1) throw Error('Использование — node tools/engines/check-archive.cjs файл.zip')
  const result = await checkArchive(await fs.openAsBlob(args[0]))
  console.log('Архив проверен. Каталог не изменён.')
  console.log('Карточек с правками характеристик — ' + result.changes)
  console.log('Изменённых галерей — ' + result.galleries)
  console.log('Новых оригиналов — ' + result.originals)
  console.log('Удалённых из галерей снимков — ' + result.removed)
}

module.exports = checkArchive
if (require.main === module) run(process.argv.slice(2)).catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
