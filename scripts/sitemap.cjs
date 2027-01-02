const { imageUrls } = require('./photos.cjs')

module.exports = ({ site, urls, pagesByPath, esc, homeImage }) => {
  const entries = urls.map(path => {
    const item = pagesByPath.get(path)
    const images = path === '' && homeImage ? [site + homeImage] : item ? imageUrls(item, site) : []
    if (images.length > 1000) throw Error('Too many images for ' + path)
    const tags = images.map(url =>
      `<image:image><image:loc>${esc(url)}</image:loc></image:image>`
    ).join('')
    return `<url><loc>${esc(site + path)}</loc>${tags}</url>`
  })
  return '<?xml version="1.0" encoding="UTF-8"?>' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' +
    entries.join('\n') + '</urlset>'
}
