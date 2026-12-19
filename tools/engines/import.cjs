// Local import only. The default operation checks the whole batch without writing.
const fs = require('node:fs')
const path = require('node:path')
const { isDeepStrictEqual: same } = require('node:util')
const consolidate = require('../../scripts/consolidate.cjs')
const families = require('../../scripts/engine-families.json')
const root = path.resolve(__dirname, '../..')
const catalogPath = path.join(root, 'scripts/catalog.json')
const primary = new Map(families.map(f => [f.id, f.primary]))
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x)
const exact = (obj, keys) => record(obj) && Object.keys(obj).length === keys.length &&
  keys.every(k => Object.hasOwn(obj, k))
const text = max => x => typeof x === 'string' && x.length <= max && !!x.trim() &&
  !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(x)
const valid = {
  price: x => Number.isInteger(x) && x >= 1 && x <= 99999999,
  mileage: x => typeof x === 'string' && /^(?:[1-9]\d{0,2}(?: \d{3})?|[1-9] \d{3} \d{3}) км$/.test(x),
  origin: text(100),
  warehouse: text(100),
  completeness: text(250),
  endoscopy: text(500),
  fuel: x => ['Бензин', 'Дизель'].includes(x),
  status: x => ['В наличии', 'В пути', 'Уточнить наличие'].includes(x),
  compression: x => Array.isArray(x) && x.length >= 1 && x.length <= 16 &&
    x.every(v => typeof v === 'string' && /^(?:0|[1-9]\d?)\.\d$/.test(v))
}
const engineOnly = new Set(['completeness', 'endoscopy', 'compression', 'fuel'])
const empty = k => k === 'price' ? null : k === 'compression' ? [] : ''

function prepare(catalog, patch) {
  if (!exact(patch, ['format', 'changes']) || patch.format !== 'agregatka-engines-v1' ||
      !Array.isArray(patch.changes)) throw Error('Неверный формат файла правок')
  const engines = catalog.products.filter(p => p.type === 'engine')
  const source = new Map(engines.map(p => [p.id, p]))
  const listings = () => consolidate(engines).products.map(p =>
    [primary.get(p.id) || p.id, p.sku, p.code, p.url])
  const previous = listings()
  const articles = new Map(previous.map(([id, sku]) => [id, sku]))
  if (source.size !== engines.length || articles.size !== previous.length)
    throw Error('Повторяющиеся идентификаторы в каталоге')
  const seen = new Set()
  const summary = []
  for (const [i, change] of patch.changes.entries()) {
    if (!exact(change, ['id', 'sku', 'code', 'before', 'after']) || !record(change.after))
      throw Error(`Неверная запись № ${i + 1}`)
    const { id, sku, code, before, after } = change
    const item = source.get(id)
    if (!item || !articles.has(id) || articles.get(id) !== sku || item.code !== code)
      throw Error(`Запись № ${i + 1} не совпадает с артикулом или маркировкой в каталоге`)
    if (seen.has(id)) throw Error(`Повторная запись для ${sku}`)
    seen.add(id)
    const fields = Object.keys(after)
    if (!fields.length || !exact(before, fields)) throw Error(`${sku} — проверьте набор полей`)
    const changed = []
    for (const k of fields) {
      if (!Object.hasOwn(valid, k) ||
          (engineOnly.has(k) && (item.fuel === 'Электричество' || item.fuelCell)))
        throw Error(`${sku} — запрещённое поле ${k}`)
      const current = item[k] ?? empty(k)
      if (!valid[k](after[k]) || same(after[k], before[k]))
        throw Error(`${sku} — неверное или неизменённое значение ${k}`)
      if (same(current, after[k])) continue
      if (!same(current, before[k]))
        throw Error(`${sku} — конфликт в поле ${k}. Данные каталога изменились`)
      item[k] = after[k]
      changed.push(k)
    }
    if (changed.length) summary.push(`${sku}  ${changed.join(', ')}`)
  }
  if (!same(previous, listings()))
    throw Error('Изменится состав карточек или артикулы. Проверьте цену и наличие связанных двигателей')
  return summary
}

function save(original, catalog) {
  const dir = path.join(root, 'backups')
  fs.mkdirSync(dir, { recursive: true })
  const backup = path.join(dir, 'catalog-before-' + new Date().toISOString().replaceAll(':', '-') + '.json')
  // An exclusive adjacent staging file also prevents concurrent importers writing together.
  const temp = catalogPath + '.importing'
  const fd = fs.openSync(temp, 'wx')
  try {
    try {
      fs.writeFileSync(backup, original, { flag: 'wx' })
      fs.writeFileSync(fd, JSON.stringify(catalog, null, 1) + '\n')
      fs.fsyncSync(fd)
    } finally {
      fs.closeSync(fd)
    }
    if (fs.readFileSync(catalogPath, 'utf8') !== original)
      throw Error('Каталог изменился во время импорта. Повторите проверку')
    fs.renameSync(temp, catalogPath)
  } catch (error) {
    fs.rmSync(temp, { force: true })
    throw error
  }
  console.log(`Резервная копия — ${backup}`)
}

function run(args) {
  const apply = args.includes('--apply')
  const file = args.find(arg => !arg.startsWith('--'))
  if (!file || args.length !== (apply ? 2 : 1))
    throw Error('Использование — node tools/engines/import.cjs правки.json [--apply]')
  const patch = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
  const original = fs.readFileSync(catalogPath, 'utf8')
  const catalog = JSON.parse(original)
  const summary = prepare(catalog, patch)
  if (!summary.length) return console.log('Новых правок нет')
  console.log(summary.join('\n'))
  if (!apply) return console.log(`К обновлению ${summary.length} карточек. Для записи добавьте --apply`)
  save(original, catalog)
  console.log(`Обновлено карточек — ${summary.length}. Для локальной пересборки выполните npm run build && npm test`)
}

try {
  run(process.argv.slice(2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
