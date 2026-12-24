// Keep published URLs independent of the current stock and the editable model list.
const locked = require('./generation-paths.json')
const reviewed = require('./generations.json')
const hub = 'dvigateli/po-modelyam.html'

module.exports = ({site, rendered, sitemap, read}) => {
  if (locked.length < 88 || new Set(locked).size !== locked.length)
    throw Error('Incomplete or duplicate generation URL list')
  const expected = new Set([hub, ...locked, ...reviewed.map(p => 'dvigateli/' + p.slug + '.html')])
  const counts = new Map()
  for (const [,url] of sitemap.matchAll(/<loc>(.*?)<\/loc>/g))
    counts.set(url, (counts.get(url) || 0) + 1)

  // An old file can survive a local rebuild. Check this run's writes as well.
  const index = read(hub)
  for (const path of expected) {
    if (rendered.filter(file => file === path).length !== 1)
      throw Error('Missing or repeated generation page ' + path)
    if (counts.get(site + path) !== 1)
      throw Error('Missing or repeated generation sitemap URL ' + path)
    if (path !== hub && !index.includes('href="' + path.slice('dvigateli/'.length) + '"'))
      throw Error('Missing generation index link ' + path)
    const html = path === hub ? index : read(path)
    if (!html.includes('<link rel="canonical" href="' + site + path + '">') ||
        !/<h1\b[^>]*>[^<]+<\/h1>/.test(html) ||
        /<meta\b[^>]*(?:\bnoindex\b|http-equiv=["']refresh["'])/i.test(html))
      throw Error('Invalid generation page ' + path)
  }
}
