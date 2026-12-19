const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const sharp = require('sharp')
const EngineZip = require('./archive.js')
const EngineGallery = require('./gallery.js')
const checkArchive = require('./check-archive.cjs')

const catalog = path.resolve(__dirname, '../../scripts/catalog.json')
const original = fs.readFileSync(catalog)
const families = new Map(require('../../scripts/engine-families.json').map(f => [f.id, f.primary]))
const engines = JSON.parse(original).products.filter(p => p.type === 'engine')
const { products } = require('../../scripts/consolidate.cjs')(engines)
const { photosFor } = require('../../scripts/photos.cjs')

function entry(p) {
  const pictures = photosFor(p).map(a => ({ path: a.original.webp }))
  return { id: families.get(p.id) || p.id, sku: p.sku, code: p.code, pictures }
}

const filled = entry(products.find(p => p.photos.length >= 3 && families.has(p.id) && families.get(p.id) !== p.id))
const blank = entry(products.find(p => !p.photos.length && !p.thumbnail))
const lookup = new Map([filled, blank].map(p => [p.id, p]))
const patch = { format: 'agregatka-engines-v1', changes: [] }
const json = value => new Blob([JSON.stringify(value)])

async function photo(ext) {
  const bytes = await sharp({ create: { width: 40, height: 24, channels: 3, background: '#1188ff' } })
    .toFormat(ext).toBuffer()
  return { path: 'originals/shot-' + ext + '.' + ext, name: 'Фото 1.' + ext, size: bytes.length, blob: new Blob([bytes]) }
}

const compose = (albums, changes = patch) => EngineZip.pack(EngineGallery.entries(changes, albums, lookup))

test('Read the editor ZIP, add originals to an empty listing and reorder a family gallery', async t => {
  const files = await Promise.all(['jpg', 'png', 'webp', 'avif'].map(photo))
  const order = files.map(f => f.path).reverse()
  const existing = EngineGallery.original(filled)
  const remaining = existing.order.slice(1).reverse()
  const albums = new Map([
    [blank.id, { files, order, cover: order[2] }],
    [filled.id, { order: remaining, cover: remaining[1], files: [] }]
  ])
  const { id, sku, code } = filled
  const price = engines.find(p => p.id === id).price ?? null
  const edits = { ...patch, changes: [{ id, sku, code, before: { price }, after: { price: price === 60000 ? 71000 : 60000 } }] }
  const blob = await compose(albums, edits)
  assert.deepEqual(await checkArchive(blob), { changes: 1, galleries: 2, originals: 4, removed: 1 })
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'editor-zip-test-'))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  const file = path.join(tmp, 'Двигатели 1.zip')
  fs.writeFileSync(file, Buffer.from(await blob.arrayBuffer()))
  const run = spawnSync(process.execPath, [path.join(__dirname, 'check-archive.cjs'), file], { encoding: 'utf8' })
  assert.equal(run.status, 0, run.stderr)
  assert.match(run.stdout, /Новых оригиналов — 4/)
  assert(fs.readFileSync(catalog).equals(original))
})

test('An existing gallery can be changed without uploads or field edits', async () => {
  const gallery = EngineGallery.original(filled)
  gallery.cover = gallery.order[1]
  assert.deepEqual(await checkArchive(await compose(new Map([[filled.id, gallery]]))),
    { changes: 0, galleries: 1, originals: 0, removed: 0 })
})

test('Reject conflicting originals, identifiers, stale order, invalid preview, and bad fields', async () => {
  const f = await photo('jpg')
  const gallery = { files: [f], order: [f.path], cover: f.path }
  const row = EngineGallery.manifest(blank, gallery)
  const invalid = async ({ galleries = [row], changes = patch, files = [f] }) => {
    const blob = await EngineZip.pack([
      { name: 'changes.json', blob: json(changes) },
      { name: 'photos.json', blob: json({ format: 'agregatka-photos-v1', galleries }) },
      ...files.map(({ path, blob }) => ({ name: path, blob }))
    ])
    await assert.rejects(checkArchive(blob))
  }
  await invalid({ files: [] })
  await invalid({ files: [f, await photo('png')] })
  await invalid({ files: [{ ...f, blob: new Blob([new Uint8Array(f.size)]) }] })
  const png = await photo('png')
  await invalid({ files: [{ ...f, blob: png.blob }], galleries: [{ ...row, files: [{ ...row.files[0], size: png.size }] }] })
  await invalid({ galleries: [row, row] })
  await invalid({ galleries: [row, EngineGallery.manifest(filled, gallery)] })
  await invalid({ galleries: [{ ...row, sku: filled.sku }] })
  await invalid({ galleries: [{ ...row, before: row.after }] })
  await invalid({ galleries: [{ ...row, after: { ...row.after, cover: null } }] })
  await invalid({ galleries: [{ ...row, after: { ...row.after, order: [f.path, f.path] } }] })
  await invalid({ galleries: [{ ...row, after: { ...row.after, order: [f.path, filled.pictures[0].path] } }] })
  const { id, sku, code } = blank
  await invalid({ changes: { ...patch, changes: [{ id, sku, code, before: { price: null }, after: { price: -10 } }] } })
  assert(fs.readFileSync(catalog).equals(original))
})
