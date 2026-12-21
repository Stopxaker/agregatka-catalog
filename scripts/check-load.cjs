// Run against the exact release package, independently of Pages, analytics and the lead service.
const fs = require('node:fs')
const path = require('node:path')
const http = require('node:http')
const { once } = require('node:events')
const { chromium } = require('playwright-core')
const { limits, gzip, htmlBytes, checkSizes, median, checkLoad } = require('./performance-budget.cjs')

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

async function measure(browser, origin, url, profile) {
  const { width, height, mbps, latency } = profile
  const mobile = profile.name === 'mobile'
  const context = await browser.newContext({
    viewport: { width, height }, isMobile: mobile, hasTouch: mobile,
    deviceScaleFactor: mobile ? 2 : 1, locale: 'ru-RU', serviceWorkers: 'block'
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
  const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  const bytes = htmlBytes(home)
  checkSizes(bytes)
  const product = home.match(/class="motor-photo" href="(dvigateli\/[a-z0-9-]+\.html)"/)?.[1]
  if (!product) throw Error('Missing engine card with photo')
  const routes = ['/', '/dvigateli/', '/kpp/', '/' + product]
  const results = [], failures = []
  const summary = [
    '## Performance check', '',
    'Home HTML (bytes) — ' + Object.entries(bytes).map(([k,n]) => k + ' ' + n + ' / ' + limits.bytes[k]).join(' · '),
    '', 'Cold loads in Chrome, median of three, milliseconds. LCP limit ' + limits.lcp + ' ms.', '',
    '| Page | Profile | FCP | LCP | Load | Status |', '|---|---|---:|---:|---:|---|'
  ]
  const server = await serve(root, hashes)
  const origin = 'http://127.0.0.1:' + server.address().port
  let browser
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true })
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
    const report = { revision, chrome: browser.version(), limits, profiles, bytes, results }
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
