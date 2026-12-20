// Optional final step for a double-clickable archive, after the regular build.
// A normal build regenerates the canonical HTML, including the preload for HTTP.
const fs = require('node:fs')
const path = require('node:path')
process.chdir(path.join(__dirname, '..'))
const rows = {}
for (const name of fs.readdirSync('assets/vehicles').sort()) {
  if (/^\d+\.json$/.test(name)) {
    rows[name] = JSON.parse(fs.readFileSync('assets/vehicles/'+name, 'utf8'))
  }
}
if (!Object.keys(rows).length) throw Error('Run the site build first')
fs.writeFileSync('assets/vehicles/offline.js', 'window.localVehicleData='+JSON.stringify(rows)+';\n')
for(const dir of ['.', 'dvigateli','kpp','baza-znaniy','spravochnik']){
  for(const name of fs.readdirSync(dir).filter(name=>name.endsWith('.html'))){
    const file = path.join(dir,name)
    const source = fs.readFileSync(file,'utf8')
    // On file: the CORS font preload fails although @font-face itself works.
    const html = source.replace(/<link rel="preload" as="font" [^>]+>/g,'')
      .replace(/<noscript><img class="analytics-fallback"[^>]*><\/noscript>/g,'')
    if(html!==source)fs.writeFileSync(file,html)
  }
}
console.log('Local vehicle data:',Object.keys(rows).length,'files')

