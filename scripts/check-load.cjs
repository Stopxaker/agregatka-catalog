// Run against the exact release package, independently of Pages, analytics and the lead service.
const fs = require('node:fs')
const path = require('node:path')
const http = require('node:http')
const { once } = require('node:events')
const { chromium } = require('playwright-core')
const { limits, pages, gzip, htmlBytes, checkSizes, median, checkLoad } = require('./performance-budget.cjs')

const profiles = [
  { name: 'mobile', width: 390, height: 844, mbps: 10, latency: 60 },
  { name: 'desktop', width: 1360, height: 900, mbps: 30, latency: 20 }
]
const mime = {
  html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css',
  json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp',
  jpg: 'image/jpeg', avif: 'image/avif', woff2: 'font/woff2'
}

async function serve(root, hashes) {
  // Allow only files in the release manifest. Never serve the source tree or the report.
  const cache = new Map()
  const server = http.createServer((req, res) => {
    const file = req.url.split('?')[0].slice(1).replace(/(^|\/)$/, '$1index.html')
    const ext = path.extname(file).slice(1)
    if (req.method !== 'GET' || !Object.hasOwn(hashes, file) || !Object.hasOwn(mime, ext))
      return res.writeHead(404).end()
    const compress = ['html','css','js','json','svg'].includes(ext)
    if (!cache.has(file)) {
      const body = fs.readFileSync(path.join(root, file))
      cache.set(file, compress ? gzip(body) : body)
    }
    const body = cache.get(file)
    res.setHeader('Content-Type', mime[ext])
    res.setHeader('Content-Length', body.length)
    if (compress) res.setHeader('Content-Encoding', 'gzip')
    res.end(body)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return server
}

// Check actual transfers, including images reused by the catalog and knowledge links.
async function checkHomeImages(page, dense) {
  const { base, avif, width, height } = require('./warehouse-photo.cjs')
  const { src, priority, images } = await page.evaluate(async () => {
    const cover = document.querySelector('.lb-cover img')
    await cover.decode()
    return {
      src: new URL(cover.currentSrc).pathname, priority: cover.fetchPriority,
      images: performance.getEntriesByType('resource')
        .filter(e => e.transferSize && /\.(avif|webp)(\?|$)/i.test(e.name))
        .map(e => ({ path: new URL(e.name).pathname, bytes: e.encodedBodySize, end: Math.round(e.responseEnd) }))
    }
  })
  const seen = new Set()
  for (const { path } of images) {
    const id = path.replace(/\.(avif|webp)$/i, '')
    if (seen.has(id)) throw Error('Duplicate image transfer: ' + id)
    seen.add(id)
  }
  const photos = images.filter(i => i.path.startsWith('/' + base))
  if (photos.length !== 1 || photos[0].path !== src || priority !== 'high' || src === '/' + avif)
    throw Error('Expected one high priority warehouse preview: ' + JSON.stringify(photos))
  const photo = photos[0]
  const max = dense ? limits.warehouse.dense : limits.warehouse.standard
  if (!(photo.bytes > 0 && photo.bytes <= max)) throw Error('Warehouse preview: ' + photo.bytes + ' bytes, limit ' + max)
  if (dense) {
    await page.locator('.lb-cover').click()
    const full = await page.locator('#warehousePhoto[open] img').evaluate(async img => {
      await img.decode()
      return [new URL(img.currentSrc).pathname, img.naturalWidth, img.naturalHeight]
    })
    if (full[0] !== '/' + avif || full[1] !== width || full[2] !== height)
      throw Error('Expected full warehouse photo on click: ' + full)
  }
  return photo
}

// Check the public first page before and after JS binds; the same catalog
// cards must remain visible and interactive on desktop and phone.
async function checkHomeCatalog(browser, origin, profile) {
  const assert = require('node:assert/strict')
  const {width,height}=profile
  const desktop=width>=930
  const snapshot=async page=>page.locator('#dvsGrid > article:visible').evaluateAll(cards=>cards.map(c=>{
    const text=sel=>c.querySelector(sel)?.textContent.trim()
    const img=c.querySelector('img')
    return [c.dataset.sku,c.querySelector('h3 a').getAttribute('href'),text('h3'),text('strong'),text('.motor-state'),
      text('.motor-location'),text('.volume'),text('.mileage'),text('.motor-models'),img?.getAttribute('src'),img?.alt]
  }))
  const open=async js=>{
    const context=await browser.newContext({viewport:{width,height},javaScriptEnabled:js,isMobile:!desktop,hasTouch:!desktop,locale:'ru-RU'})
    await context.route('**/*',route=>route.request().method()==='GET'&&route.request().url().startsWith(origin+'/')?route.continue():route.abort())
    const page=await context.newPage()
    await page.goto(origin+'/',{waitUntil:'load'})
    return {context,page}
  }
  const staticPage=await open(false),interactive=await open(true)
  try {
    await interactive.page.waitForFunction(()=>window.lastCatalogResult&&document.querySelector('#dvsGrid article[data-sku]'))
    const before=await snapshot(staticPage.page),after=await snapshot(interactive.page)
    assert.equal(before.length,desktop?12:2,profile.name+' static card count')
    assert.deepEqual(after,before,profile.name+' initial card parity')
    const columns=await interactive.page.locator('#dvsGrid').evaluate(node=>getComputedStyle(node).gridTemplateColumns.split(' ').length)
    assert.equal(columns,desktop?4:2)
    if(desktop){
      const page=interactive.page,search=page.locator('#heroSearchInput')
      await search.fill('a4af')
      assert.deepEqual(await page.locator('#dvsGrid > article').evaluateAll(cards=>cards.map(c=>c.dataset.sku)),['A4AF3-68760','A4AF3-70060'])
      await search.fill('CAX')
      assert.equal(await page.locator('#dvsGrid > article').count(),2)
      await search.fill('MR20DE')
      assert.equal(await page.locator('#dvsGrid article[data-sku="DVS-NISSAN-MR20DE"]').count(),1)
      await page.locator('#dvsGrid .motor-actions button').first().click()
      assert(await page.locator('#callbackModal').isVisible())
      // The form is never submitted.
    }
    console.log('Home catalog',profile.name,'static/interactive parity',before.length)
  } finally {await staticPage.context.close();await interactive.context.close()}
}

async function measure(browser, origin, url, profile, dense = false) {
  const { width, height, mbps, latency } = profile
  const mobile = profile.name === 'mobile'
  const context = await browser.newContext({
    viewport: { width, height }, isMobile: mobile, hasTouch: mobile,
    deviceScaleFactor: (mobile ? 2 : 1) + Number(dense), locale: 'ru-RU', serviceWorkers: 'block'
  })
  try {
    await context.route('**/*', route => {
      const req = route.request()
      return req.method() === 'GET' && req.url().startsWith(origin + '/') ? route.continue() : route.abort()
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('response', r => {
      if (r.url().startsWith(origin + '/') && r.status() >= 400) errors.push(r.status() + ' ' + r.url())
    })
    const cdp = await context.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency, downloadThroughput: mbps * 125000, uploadThroughput: mbps * 125000
    })
    await page.addInitScript(() => {
      new PerformanceObserver(entries => {
        for (const e of entries.getEntries()) window.lastPaint = e.startTime
      }).observe({ type: 'largest-contentful-paint', buffered: true })
    })
    const response = await page.goto(origin + url, { waitUntil: 'load', timeout: 20000 })
    if (response?.status() !== 200) throw Error('Navigation failed: ' + url)
    await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 10000 })
    // Let late font and image paints reach the observer without interacting with the page.
    await page.waitForTimeout(1000)
    const timing = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0]
      return {
        fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        lcp: window.lastPaint, load: nav.loadEventEnd
      }
    })
    if (url === '/') timing.warehouse = await checkHomeImages(page, dense)
    if (errors.length) throw Error(url + ' ' + errors.join(', '))
    return timing
  } finally {
    await context.close()
  }
}

async function main() {
  if (!process.argv[2]) throw Error('Usage: npm run check:load -- <release-directory>')
  const folder = path.resolve(process.argv[2])
  const root = path.join(folder, 'public')
  const { hashes, revision } = JSON.parse(fs.readFileSync(path.join(folder, 'manifest.json')))
  const files = new Map(pages.map(p => [p.url, fs.readFileSync(path.join(root, p.file))]))
  const home = files.get('/').toString('utf8')
  const pageBytes = Object.fromEntries(pages.map(p => [p.url, htmlBytes(files.get(p.url))]))
  const product = home.match(/class="motor-photo" href="(dvigateli\/[a-z0-9-]+\.html)"/)?.[1]
  if (!product) throw Error('Missing engine card with photo')
  const routes = [...files.keys(), '/kpp/', '/' + product]
  const results = [], failures = []
  const summary = [
    '## Performance check', '',
    'HTML sizes in bytes (actual / limit)', '',
    '| Page | HTML | Gzip | Brotli | Status |', '|---|---:|---:|---:|---|'
  ]
  for (const page of pages) {
    const bytes = pageBytes[page.url]
    let status = 'OK'
    try { checkSizes(bytes, page) } catch (e) {
      failures.push(e.message)
      status = 'FAIL'
    }
    const sizes = ['html','gzip','brotli'].map(k => bytes[k] + ' / ' + page.budget[k])
    const line = '| ' + [page.url, ...sizes, status].join(' | ') + ' |'
    console.log(line)
    summary.push(line)
  }
  summary.push(
    '', 'Cold loads in Chrome, median of three, milliseconds. LCP limit ' + limits.lcp + ' ms.', '',
    '| Page | Profile | FCP | LCP | Load | Status |', '|---|---|---:|---:|---:|---|'
  )
  const server = await serve(root, hashes)
  const origin = 'http://127.0.0.1:' + server.address().port
  let browser
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true })
    for (const profile of profiles) await checkHomeCatalog(browser, origin, profile)
    for (const profile of profiles) for (const url of routes) {
      const samples = []
      for (let i=0; i<3; i++) samples.push(await measure(browser, origin, url, profile))
      const [fcp, lcp, load] = ['fcp','lcp','load'].map(k => median(samples.map(s => s[k])))
      let status = 'OK'
      try { checkLoad(lcp) } catch (e) {
        failures.push(profile.name + ' ' + url + ' ' + e.message)
        status = 'FAIL'
      }
      const line = '| ' + [url, profile.name, fcp, lcp, Math.round(load), status].join(' | ') + ' |'
      console.log(line)
      summary.push(line)
      results.push({ url, profile: profile.name, fcp, lcp, load, status, samples })
    }
    summary.push('', 'Warehouse preview, cold loads', '', '| Profile | File | Bytes | Response end (ms) |', '|---|---|---:|---:|')
    const warehouse = []
    for (const profile of profiles) {
      const { samples } = results.find(r => r.url === '/' && r.profile === profile.name)
      const normal = { ...samples[0].warehouse, end: median(samples.map(s => s.warehouse.end)) }
      if (normal.end > limits.lcp) failures.push(profile.name + ' warehouse loaded at ' + normal.end + ' ms')
      const dense = (await measure(browser, origin, '/', profile, true)).warehouse
      for (const photo of [normal, dense]) {
        const name = profile.name + (photo === dense ? ' high DPR' : '')
        const line = '| ' + [name, path.basename(photo.path), photo.bytes, photo.end].join(' | ') + ' |'
        console.log(line)
        summary.push(line)
        warehouse.push({ profile: name, ...photo })
      }
    }
    const report = { warehouse, revision, chrome: browser.version(), limits, profiles, bytes: pageBytes['/'], pageBytes, results }
    fs.writeFileSync(path.join(folder, 'performance.json'), JSON.stringify(report,null,2))
    if (failures.length) throw Error(failures.join('\n'))
  } finally {
    await browser?.close()
    server.close()
    if (process.env.GITHUB_STEP_SUMMARY)
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary.join('\n') + '\n')
  }
}
main().catch(e => { console.error(e); process.exitCode = 1 })
