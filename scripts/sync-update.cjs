const fs=require('fs'),p='assets/js/dvs-search.js'
fs.writeFileSync(p,fs.readFileSync(p,'utf8').replace(/const extra=.*\nconst filterRows=.*/,`const extra=stock.flatMap(e=>{
 let b=e.makes[0]
 return e.models.split(/[,;]/).map(raw=>{
 const m=raw.trim().replace(/^Volkswagen /,'VW ')
 b=e.makes.find(make=>m.startsWith(make+' '))||(m==='Carnival'?'Kia':b)
 return [b,m.replace(new RegExp('^'+b+' '),''),e.code,e.id,e.url]
 })
})
const filterRows=rows.concat(extra)`))
const t='scripts/check-dvs.cjs'
fs.writeFileSync(t,fs.readFileSync(t,'utf8').replace(' els.heroSearchInput.value=',` for(const e of window.dvsStock){els.heroSearchInput.value=e.id;window.jumpToCatalogSearch();count(1)}
 els.heroSearchInput.value='Chevrolet Astra';window.jumpToCatalogSearch();count(0)
 els.heroSearchInput.value=`))
for(const e of require('vm').runInNewContext(fs.readFileSync('assets/js/inventory.js','utf8')+';enginesData').filter(e=>e.type!=='transmission')){
for(const f of [e.thumbnail,...(e.photos||[])].filter(Boolean))if(!fs.existsSync(f))console.log('missing',f)
}

