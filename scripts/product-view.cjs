const media=require('./media.json')
exports.status=(e,esc)=>`<span class="${e.status==='В наличии'?'product-stock-ready':''}">${esc(e.status)}</span>`
exports.gallery=(e,esc)=>{
 const photos=(e.photos.length?e.photos:e.thumbnail?[e.thumbnail]:[]).map((f,i)=>{
 const a=media[f]||media["small:"+f]
 return `<a href="../${a.webp}"><img width="${a.width}" height="${a.height}" loading="${i?'lazy':'eager'}" class="w-full rounded-xl" src="../${a.webp}" alt="${esc(e.code)} · фото ${i+1}"></a>`
 }).join('')
 return photos?'<div class="product-gallery">'+photos+'</div>':''
}
