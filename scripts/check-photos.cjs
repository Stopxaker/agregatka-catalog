const fs = require('node:fs')
const assert = require('node:assert/strict')
const { photosFor } = require('./photos.cjs')
const { photoIdentity, photoFiles } = require('./photo-names.cjs')
const captions = require('./photo-captions.json')
const legacy = require('./legacy-photos.json')
const media = require('./media.json')
const db = require('./catalog.json')
const { hasOffer } = require('./consolidate.cjs')
const { products } = require('./consolidate.cjs')(db.products.filter(p => p.type === 'engine'))
process.chdir(__dirname + '/..')
const read = file => fs.readFileSync(file, 'utf8')
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const site = 'https://agregatka77.ru/'
const map = read('sitemap.xml')
assert(map.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'))
assert(read('robots.txt').includes('Sitemap: ' + site + 'sitemap.xml'))
const entries = new Map([...map.matchAll(/<url><loc>([^<]+)<\/loc>(.*?)<\/url>/gs)]
  .map(([,url,tags]) => [url, Array.from(tags.matchAll(/<image:image><image:loc>([^<]+)<\/image:loc><\/image:image>/g), m => m[1])]))
// Existing image links must still load on a plain static host without redirect support.
const current = new Set(Object.values(media).flatMap(m => [m.webp, m.avif].filter(Boolean)))
for (const file of Object.keys(require('./thumbnail-hashes.json'))) {
  if (!Object.hasOwn(legacy, file)) current.add(file)
}
for (const [old, target] of Object.entries(legacy)) {
  assert(!current.has(old) && current.has(target), old)
  assert(fs.readFileSync(old).equals(fs.readFileSync(target)), old + ' differs from ' + target)
}
const alts = new Set()
const descriptions = new Set()
const templates = ['index.html','dvigateli/index.html'].map(read)
let total = 0

const gearTemplates = ['kpp/index.html','dvigateli/index.html'].map(read)
const data={}
require('node:vm').runInNewContext(read('assets/js/home-card-data.js'),{window:data})
assert(!templates[0].includes('<template id="item-'))
for (const p of products.concat(db.products.filter(p=>p.type==='transmission'))) {
  const gear = p.type==='transmission'
  const page = (gear?'kpp/':'dvigateli/') + p.url
  const html = read(page)
  const gallery = html.match(/<div class="product-gallery">([\s\S]*?)<\/div>/)?.[1] || ''
  const srcs = [...gallery.matchAll(/<img [^>]*?src="\.\.\/([^"]+)"[^>]*>/g)]
  const images = srcs.map(([,src]) => site + src)
  assert.deepEqual(entries.get(site+page), images, page)
  for (const archived of p.archivedPhotos || []) {
    assert(current.has(archived), 'Missing archived file ' + archived)
    assert(!html.includes(archived) && !map.includes(archived), 'Archived image still listed ' + archived)
    assert(!p.photos.includes(archived) && archived !== p.thumbnail, 'Duplicate frame ' + archived)
  }
  if (!p.thumbnail && !p.photos.length) {
    assert(!gallery && html.includes('assets/images/share-'), page)
    continue
  }
  const cover = p.thumbnail || p.photos[0]
  const { label } = photoIdentity(p)
  if (p.thumbnail) assert(p.thumbnail.split('/').pop().startsWith(gear ? 'kpp-' : 'dvigatel-'), page)
  const expected = photosFor(p)
  assert(gear ? p.kind?.trim() : p.fuel?.trim(), page)
  if (captions[cover].full) {
    assert(srcs[0][0].includes('../' + captions[cover].full + ' '), 'Cover srcset ' + page)
  }
  assert.equal(srcs[0][1], cover, page)
  assert(p.description?.includes(p.code.split(' ')[0]) && !descriptions.has(p.description), page)
  descriptions.add(p.description)
  assert(html.includes('<div class="product-media"><section class="product-spec product-description">'), page)
  const buttons = html.match(/<div class="lb-thumbs"[^>]*>([\s\S]*?)<\/div>/)?.[1] || ''
  const thumbs = [...buttons.matchAll(/<img [^>]*?src="\.\.\/([^"]+)"[^>]*>/g)].map(m=>m[1])
  assert.deepEqual(thumbs,expected.length < 2 ? [] : expected.map(pic=>pic.webp.replace(/^assets\//,'assets/thumbs/')),page)
  for(const file of thumbs){
    const data=fs.readFileSync(file)
    assert(data.length>0 && data.toString('ascii',8,12)==='WEBP' && !map.includes(file),file)
  }
  assert.equal((buttons.match(/aria-current="true"/g)||[]).length,Number(thumbs.length>0),page)
  assert(html.includes('<p>'+esc(p.description)+'</p>'), page)
  const ice = !gear && p.fuel !== 'Электричество' && !p.fuelCell
  const warranty = gear ? ['Гарантия',db.transmissionWarranty] : ['Документы и гарантия',ice ? 'ГТД, гарантия 30 дней' : p.docs]
  // A gallery alone says nothing about availability or the mileage of a unit.
  const offer = hasOffer(p)
  const pending = !gear && offer && !p.stockItem && !p.price
  for (const [label, value] of [['Склад',p.warehouse],warranty,['Пробег',p.mileage]]) {
    let expectedValue = value
    if (!value && pending && label === 'Склад') expectedValue = 'Уточните склад перед заказом'
    if (!value && pending && label === 'Документы и гарантия') expectedValue = 'Уточните документы и срок гарантии до заказа'
    if (!expectedValue) {
      // An in-stock engine can have photos before its mileage is supplied.
      assert(!offer || (pending && label === 'Пробег'), page+' missing '+label)
      assert(!html.includes('<dt>'+label+'</dt>'), page+' '+label)
    } else {
      assert(html.includes('<dt>'+label+'</dt><dd>'+esc(expectedValue)+'</dd>'),page+' '+label)
    }
  }

  const links = Array.from(gallery.matchAll(/<a href="\.\.\/([^"]+)">/g), m => m[1])
  const originals = new Set(p.photos)
  if (!captions[cover].full) originals.add(cover)
  assert.deepEqual(new Set(links), originals, page)
  assert.equal(links.length, originals.size, page)
  assert.equal(srcs.length, links.length, page)
  assert.equal(images.length, new Set(images).size, page)
  const labels = Array.from(gallery.matchAll(/<figcaption>([^<]+)<\/figcaption>/g),m => m[1])
  assert.equal(labels.length, srcs.length, page)
  assert.equal(new Set(labels).size, labels.length, page)
  for (const [i,[tag,src]] of srcs.entries()) {
    assert(tag.includes(i ? 'loading="lazy"' : 'loading="eager" fetchpriority="high"'),src)
    const alt = tag.match(/alt="([^"]+)"/)?.[1]
    assert.equal(alt, esc(expected[i].alt), src)
    assert(alt.includes(esc(label)) && !/фото\s*\d+/i.test(alt) && !alts.has(alt), src)
    alts.add(alt)
    assert(labels[i].trim() && tag.includes('width="') && tag.includes('height="'),src)
    if (!i) {
      assert(html.includes('property="og:image:alt" content="'+alt+'"'),page)
      const product=data.homeCardData[p.id]
      assert.equal(product.photo[0],cover,page)
      assert.equal(product.photo[4],expected[0].alt,page)
      assert.equal(product.photo[5],thumbs.length>0,page)
      for (const catalog of gear ? gearTemplates : templates.slice(1)) {
        const card = catalog.split('id="item-'+p.id+'">')[1]?.split('</template>')[0]
        assert(card?.includes(cover+'" alt="'+alt+'"'),page)
        const preview = card.includes(' data-thumb ')?cover.replace(/^assets\//,'assets/thumbs/'):undefined
        assert.equal(preview, thumbs[0], page)
      }
    }
  }
  assert(html.includes('property="og:image" content="'+images[0]+'"'),page)
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph']
  const schema = graph.find(e => e['@type'] === (p.price > 0 ? 'Product' : 'WebPage'))
  assert(schema, page)
  assert.deepEqual(schema.image, images, page)
  assert.equal(schema.description, p.description, page)
  total += images.length
}
const warehouse = require('./warehouse-photo.cjs')

async function checkWarehouse(home) {
  const { warehouse: budget } = require('./performance-budget.cjs').limits
  const sharp = require('sharp')
  const { base, widths, webp, width, height, alt, share } = warehouse
  const graph = JSON.parse(home.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1])['@graph']
  const page = graph.find(n => n['@type'] === 'WebPage' && n.url === site)
  const photo = graph.find(n => n['@type'] === 'ImageObject' && n['@id'] === page.primaryImageOfPage['@id'])
  assert.deepEqual([photo.url, photo.contentUrl, photo.width, photo.height, photo.caption],
    [site + webp, site + webp, width, height, alt])
  assert(home.includes('href="' + webp + '"'))
  for (const [suffix, value] of Object.entries({ '': site + share, ':alt': alt, ':type': 'image/jpeg', ':width': 1200, ':height': 630 }))
    assert(home.includes('property="og:image' + suffix + '" content="' + value + '"'), 'og:image' + suffix)
  async function checkFile(file, w, h, codec, max) {
    const bytes = fs.statSync(file).size
    assert(bytes > 0 && bytes <= max, file + ' ' + bytes + ' bytes, limit ' + max)
    const m = await sharp(file).metadata()
    assert.deepEqual([m.width, m.height, m.format === 'heif' ? m.compression : m.format], [w, h, codec], file)
  }
  for (const w of [...widths, width]) {
    const h = Math.round(w * height / width)
    const cap = w === width ? budget.full : w <= 768 ? budget.standard : budget.dense
    await checkFile(base + w + '.avif', w, h, 'av1', cap)
    await checkFile(base + w + '.webp', w, h, 'webp', budget.webp)
  }
  await checkFile(share, 1200, 630, 'jpeg', budget.share)
}
checkWarehouse(templates[0]).catch(e => { console.error(e); process.exitCode = 1 })

assert.deepEqual(entries.get(site), [site + warehouse.webp], 'The home page must list the full warehouse photo once')
assert.equal((map.match(/<image:image>/g)||[]).length, total + 1)
const files = db.products.flatMap(p => [p.thumbnail,...p.photos,...(p.archivedPhotos || [])]).filter(Boolean)
assert.deepEqual(new Set(Object.keys(captions)), new Set(files))
for (const p of db.products.filter(p => p.type !== 'engine')) photosFor(p)

// Exercise both fallback cases with a standalone test preview.
const single = products.find(p => p.thumbnail && !captions[p.thumbnail].full && p.photos.length)
// A gallery can be published while the engine is still on its way.
const incoming = require('./cards.cjs')(esc, [{...single, status:'В пути'}])
assert.equal(incoming.products[0].status, 'В пути')
assert(incoming.templates('').includes('>В пути</span>'))
assert.equal(photosFor({...single,photos:[]})[0].webp, single.thumbnail)
assert.equal(photosFor({...single,thumbnail:''})[0].webp, single.photos[0])
// Descriptive paths stay stable when gallery order changes.
const mixed = {...single, photos: [...single.photos].reverse()}
assert.deepEqual(photoFiles(mixed).files, [single.thumbnail, ...mixed.photos])
const { prefix } = photoIdentity(single)
assert.throws(() => photoFiles({...single, thumbnail:single.thumbnail.replace('dvigatel-', '')}), /invalid engine cover/)
assert.throws(() => photoFiles({...single, volume:'99,9 л'}), /invalid engine cover/)
for (const path of [single.thumbnail, prefix+'1.webp', prefix+'../file.webp', prefix+'a b.webp', 'other.webp']) {
  assert.throws(() => photoFiles({...single, photos:[path]}), /invalid or duplicate photo/)
}
console.log('Photo SEO OK', descriptions.size, 'products,', total, 'frames,', alts.size, 'unique alt texts,', Object.keys(legacy).length, 'legacy paths')
