const shapes={
 '↓':'M12 4v16m-7-7 7 7 7-7',
 '→':'M4 12h16m-7-7 7 7-7 7','←':'M20 12H4m7-7-7 7 7 7',
 '✕':'M5 5l14 14M19 5 5 19','✓':'M4 12l5 5L20 6',
 '★':'M12 2l3 6.5 7 1-5 5 1 7-6-3.5L6 21.5l1-7-5-5 7-1Z'
}
const icon=c=>`<svg class="ui-icon" width="18" height="18" viewBox="0 0 24 24" fill="${c==='★'?'currentColor':'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${shapes[c]}"/></svg>`
function published(href,path){
 if(href==='index.html'&&path.startsWith('spravochnik/'))return href
 return href.slice(0,-'index.html'.length)||'./'
}
module.exports=(html,path,sku)=>{
 const type=sku?'product':!path?'home':/^(spravochnik|baza-znaniy)\//.test(path)?'guide':path==='dostavka.html'?'delivery':path==='adres-sklada.html'?'warehouse':path==='kontakty.html'?'contacts':'catalog'
 for(const tag of ['body','main']){
  if(html.split(new RegExp('<'+tag+'\\b','g')).length!==2)throw Error('Invalid '+tag+' in '+path)
 }
 html=html.replace(/<body\b/,`<body data-page="${type}"${sku?' data-sku="'+sku+'"':''}`)
  .replace(/<body[^>]*>/,'$&<a class="skip-main" href="#main-content">К содержимому</a>')
  .replace(/<main\b/,'<main id="main-content" tabindex="-1"')
  .replace(/ scroll-mt-(?:24|28)\b/g,'')
  .replace(/href="((?:\.\.\/)?(?:dvigateli\/|kpp\/)?)index\.html(?=["?#])/g,(_,p)=>'href="'+published(p+'index.html',path))
 if(path)html=html.replace('<div class="motor-carousel','<h2 class="sr-only">Результаты подбора</h2><div class="motor-carousel')
 // Convert only text nodes in visible markup, never attributes, scripts or structured data.
 return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<[^>]+>|[^<]+/gi,s=>{
  if(s[0]==='<'||!/[←→↓✓✕★]/.test(s))return s
  return s.replace(/★★★★★|[←→↓✓✕★]/g,c=>c.length===5?'<span role="img" aria-label="5 из 5">'+icon('★').repeat(5)+'</span>':icon(c))
 })
}
