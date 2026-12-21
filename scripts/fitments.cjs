module.exports=(rows,stock)=>{
const makes=[...new Set(rows.map(r=>r[0]).concat(stock.flatMap(e=>e.makes)))].sort((a,b)=>b.length-a.length)
const variants={
 'Freelander 2':['Freelander L359'],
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
 if(!e.offerModels)return []
 let b=e.makes[0]
 return e.offerModels.split(/[,;]/).flatMap(raw=>{
 const m=raw.trim().replace(/^Volkswagen /,'VW ')
 b=makes.find(make=>m.startsWith(make+' '))||b
 const model=m.startsWith(b+' ')?m.slice(b.length+1):m
 return (variants[model]||[model]).map(name=>{
 const match=e.fitments.find(r=>r.brand===b&&r.model===name)
 const row=[b,name,e.code,e.id,e.url]
 // Keep power and injection type searchable for this exact offer and model.
 if(match)row.push(match.spec)
 // A donor's output may only apply to one of the makes sharing its engine code.
 else if(e.searchOfferSpecFor?.includes(b))row.push(e.volume)
 return row
 })
 })
})
// Expand only offers explicitly covering every listed application.
for(const e of stock.filter(e=>e.includeFitmentsInOffer)){
 for(const {brand,model,spec,referenceOnly} of e.fitments){
  if(referenceOnly)continue
  if(!fitments.some(f=>f[0]===brand&&f[1]===model&&f[4]===e.url))
   fitments.push([brand,model,e.code,e.id,e.url,spec])
 }
}
// These additional applications must exist in the source AND be approved for this listing.
for(const e of stock)for(const model of e.offerApplications||[]){
 const ref=e.fitments.find(r=>r.model===model&&r.brand===e.offerMake&&!r.referenceOnly&&r.source)
 if(!ref)throw Error('Unverified application '+e.id+' '+model)
 if(!fitments.some(f=>f[0]===ref.brand&&f[1]===model&&f[4]===e.url))
   fitments.push([ref.brand,model,e.code,e.id,e.url,ref.spec])
}
return fitments
}
