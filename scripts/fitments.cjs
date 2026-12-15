module.exports=(rows,stock)=>{
const makes=[...new Set(rows.map(r=>r[0]).concat(stock.flatMap(e=>e.makes)))].sort((a,b)=>b.length-a.length)
const variants={
 'Discovery 3 / 4':['Discovery 3','Discovery 4'],
 'E-Class W212/W213':['E-Class W212','E-Class W213'],
 '320i/328i F30':['320i F30','328i F30'],
 'RAV4 XA20/XA30':['RAV4 XA20','RAV4 XA30'],
 'Camry XV30/XV40':['Camry XV30','Camry XV40'],
 'Passat B6 и B7':['Passat B6','Passat B7'],
 'Passat B7 и Passat CC':['Passat B7','Passat CC'],
 'X-Trail T30 и T31':['X-Trail T30','X-Trail T31'],
 '3 BK и BL':['3 BK','3 BL']
}
const fitments=stock.flatMap(e=>{
 let b=e.makes[0]
 return e.models.split(/[,;]/).flatMap(raw=>{
 const m=raw.trim().replace(/^Volkswagen /,'VW ')
 b=makes.find(make=>m.startsWith(make+' '))||(m==='Carnival'?'Kia':b)
 const model=m.startsWith(b+' ')?m.slice(b.length+1):m
 return (variants[model]||[model]).map(name=>{
 const match=e.fitments.find(r=>r.brand===b&&r.model===name)
 const row=[b,name,e.code,e.id,e.url]
 // Keep power and injection type searchable for this exact offer and model.
 if(match)row.push(match.spec)
 return row
 })
 })
})
// Attach the existing reference fitments to the photographed products.
for(const e of stock.filter(e=>['DV-4B11','DV-4B12'].includes(e.id))){
 for(const r of rows.filter(r=>e.files.includes(r[4]))){
  if(!fitments.some(f=>f[0]===r[0]&&f[1]===r[1]&&f[4]===e.url))
   fitments.push([r[0],r[1],e.code,e.id,e.url])
 }
}
return fitments
}
