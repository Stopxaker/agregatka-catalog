// Exercise the real CLI against a disposable project, including actual backup and rename.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { spawnSync } = require('node:child_process')

function fixture(t) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'engines-test-'))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  const file = p => path.join(tmp, p)
  fs.mkdirSync(file('scripts'))
  fs.mkdirSync(file('tools/engines'), { recursive: true })
  for (const p of ['tools/engines/import.cjs', 'scripts/consolidate.cjs'])
    fs.copyFileSync(path.resolve(__dirname, '../..', p), file(p))
  const item = (id, brand, code, fields) => ({
    id, brand, code, type: 'engine', url: id + '.html', fitments: [],
    status: 'Уточнить наличие', price: null, ...fields
  })
  const products = [
    item('a', 'Audi', 'CBZA', { mileage: '72100 км', status: 'В наличии' }),
    item('b', 'VW', 'CBZA'),
    item('e', 'Audi', 'E', { fuel: 'Электричество' }),
    item('x', 'Seat', 'CBZA', { status: 'В наличии' }),
    item('t', 'Audi', 'T', { type: 'transmission' })
  ]
  fs.writeFileSync(file('scripts/engine-families.json'), JSON.stringify([{
    id: 'group', code: 'CBZA', basis: 'test', primary: 'a', members: ['a', 'b', 'x'], url: 'old.html'
  }]))
  const initial = JSON.stringify({ products })
  fs.writeFileSync(file('scripts/catalog.json'), initial)
  const read = () => fs.readFileSync(file('scripts/catalog.json'), 'utf8')
  const run = (changes, apply = true) => {
    fs.writeFileSync(file('patch.json'), JSON.stringify({ format: 'agregatka-engines-v1', changes }))
    const args = ['tools/engines/import.cjs', 'patch.json']
    if (apply) args.push('--apply')
    return spawnSync(process.execPath, args, { cwd: tmp, encoding: 'utf8' })
  }
  return { file, products, read, initial, run }
}
const change = (before, after) => ({ id: 'a', code: 'CBZA', sku: 'DVS-AUDI-CBZA', before, after })
const price = change({ price: null }, { price: 87000 })

test('Preview, apply, backup, repeat and conflicting import', t => {
  const { file, products, read, initial, run } = fixture(t)
  const before = { price: null, mileage: '72100 км', compression: [], origin: '', warehouse: '',
    status: 'В наличии', fuel: '', completeness: '', endoscopy: '' }
  const after = { price: 87000, mileage: '78 200 км', compression: ['14.0', '13.9', '14.1', '14.0'],
    origin: 'Япония', warehouse: 'Владивосток', status: 'В пути', fuel: 'Бензин',
    completeness: 'ДВС без навесного оборудования', endoscopy: 'Хон сохранён' }
  const changes = [change(before, after), { ...price, id: 'e', code: 'E', sku: 'DVS-AUDI-E' }]
  const preview = run(changes, false)
  assert.equal(preview.status, 0, preview.stderr)
  assert.equal(read(), initial)
  assert(!fs.existsSync(file('backups')))
  const result = run(changes)
  assert.equal(result.status, 0, result.stderr)
  Object.assign(products[0], after)
  products[2].price = 87000
  const written = read()
  assert.deepEqual(JSON.parse(written), { products })
  assert.equal(run(changes).status, 0)
  assert.match(run([change({ price: null }, { price: 87001 })]).stderr, /конфликт/)
  assert.equal(read(), written)
  const backups = fs.readdirSync(file('backups'))
  assert.equal(backups.length, 1)
  assert.equal(fs.readFileSync(file('backups/' + backups[0]), 'utf8'), initial)
  assert(!fs.existsSync(file('scripts/catalog.json.importing')))
})

test('Reject invalid batches without writing partial changes', t => {
  const { file, read, initial, run } = fixture(t)
  const electric = { id: 'e', code: 'E', sku: 'DVS-AUDI-E' }
  const invalid = [
    [price, price], [price, { ...price, ...electric, before: { fuel: '' }, after: { fuel: 'Бензин' } }],
    [{ ...price, id: 'b' }], [{ ...price, id: 'group' }], [{ ...price, code: 'CBZB' }],
    [{ ...price, sku: 'DVS-VW-CBZA' }], [{ ...price, url: 'other.html' }],
    [change({ price: null }, { mileage: '70 000 км' })],
    [change({ mileage: '72100 км' }, { mileage: '70000 км' })],
    [change({ compression: [] }, { compression: ['14'] })],
    [change({ price: null }, { price: 0 })], [change({ price: null }, { price: '87000' })],
    [change({ warehouse: '' }, { warehouse: '  ' })],
    [change({ constructor: 'a' }, { constructor: 'b' })],
    [{ ...change({ status: 'В наличии' }, { status: 'Уточнить наличие' }), id: 'x', sku: 'DVS-SEAT-CBZA' }]
  ]
  for (const changes of invalid) {
    const result = run(changes)
    assert.equal(result.status, 1, JSON.stringify(changes))
    assert(result.stderr)
  }
  assert.equal(read(), initial)
  assert(!fs.existsSync(file('backups')))
})
