const { gzipSync, brotliCompressSync, constants } = require('node:zlib')

// Decimal bytes. Keep the two compression profiles reproducible across releases.
const limits = {
  bytes: { html: 220000, gzip: 41000, brotli: 30000 },
  engineBytes: { html: 300000, gzip: 55000, brotli: 40000 },
  warehouse: { standard: 80000, dense: 155000, full: 200000, webp: 300000, share: 200000 },
  lcp: 2500
}
const pages = [
  { url: '/', file: 'index.html', budget: limits.bytes },
  { url: '/dvigateli/', file: 'dvigateli/index.html', budget: limits.engineBytes }
]
const gzip = body => gzipSync(body, { level: 6 })

function htmlBytes(html) {
  return {
    html: Buffer.byteLength(html),
    gzip: gzip(html).length,
    brotli: brotliCompressSync(html, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length
  }
}

function checkSizes(bytes, { file, budget }) {
  for (const [name, max] of Object.entries(budget)) {
    const n = bytes[name]
    if (!Number.isSafeInteger(n) || n <= 0 || n > max)
      throw Error(file + ' ' + name + ': ' + n + ' bytes, limit ' + max)
  }
}

function median(samples) {
  if (samples.length !== 3 || samples.some(n => !Number.isFinite(n) || n <= 0))
    throw Error('Expected three positive timing samples')
  return [...samples].sort((a,b) => a-b)[1]
}

function checkLoad(ms) {
  if (!Number.isFinite(ms) || ms <= 0 || ms > limits.lcp)
    throw Error('LCP: ' + ms + ' ms, limit ' + limits.lcp + ' ms')
}

module.exports = { limits, pages, gzip, htmlBytes, checkSizes, median, checkLoad }
