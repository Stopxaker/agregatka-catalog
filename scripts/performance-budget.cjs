const { gzipSync, brotliCompressSync, constants } = require('node:zlib')

// Decimal bytes. Keep the two compression profiles reproducible across releases.
const limits = { bytes: { html: 220000, gzip: 41000, brotli: 30000 }, lcp: 2500 }
const gzip = body => gzipSync(body, { level: 6 })

function htmlBytes(html) {
  return {
    html: Buffer.byteLength(html),
    gzip: gzip(html).length,
    brotli: brotliCompressSync(html, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length
  }
}

function checkSizes(bytes) {
  for (const [name, max] of Object.entries(limits.bytes)) {
    const n = bytes[name]
    if (!Number.isSafeInteger(n) || n <= 0 || n > max)
      throw Error('index.html ' + name + ': ' + n + ' bytes, limit ' + max)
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

module.exports = { limits, gzip, htmlBytes, checkSizes, median, checkLoad }
