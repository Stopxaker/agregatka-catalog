const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
process.chdir(__dirname+'/..')
const read=p=>fs.readFileSync(p,'utf8'),window={}
vm.runInNewContext(read('assets/js/dvs-data.js'),{window})
const rows=window.dvsRows.concat(window.dvsFitments)
const makes=new Set(rows.map(r=>r[0]))
const nav=s=>s.match(/<div id="makeLinks">(.+?)<\/div>/)[1]
const links=s=>[...nav(s).matchAll(/href="([^"]+)"/g)].map(m=>m[1])
const files=links(read('dvigateli/index.html'))
assert.equal(files.length,makes.size+1)
assert.deepEqual(links(read('index.html')),files.map(f=>'dvigateli/'+f.replace(/^\.\//,'')))
// The initial mobile navigation must fit before the catalog data script arrives.
const gears={}
vm.runInNewContext(read('assets/js/kpp-data.js'),{window:gears})
for(const [dir,label,products] of [['dvigateli','ДВС',window.dvsProducts],['kpp','КПП',gears.kppProducts]]){
 const html=read(dir+'/index.html').split('<script src="../assets/js/')[0]
 assert(html.includes('<a href="../">Главная</a> / Каталог '+label+'</nav>'),dir)
 assert(html.includes('<span id="catalogCount">'+(products.length+(dir==='dvigateli'?gears.kppProducts.length:0)).toLocaleString('ru')+'</span>'),dir)
 const setup=html.match(/<\/nav><script>([\s\S]*?)<\/script>/)?.[1]
 assert(setup,dir)
 const classes=new Set(),button={hidden:true,setAttribute(key,value){this[key]=value}}
 const entries=links(html)
 const picker={
  classList:{add:name=>classes.add(name),remove:name=>classes.delete(name)},
  querySelector(selector){
   if(selector==='button')return button
   assert.equal(selector,'[aria-current="page"]')
   return {remove:()=>assert.equal(entries.shift(),'./#catalog')}
  }
 }
 vm.runInNewContext(setup,{document:{currentScript:{previousElementSibling:picker}}})
 assert(classes.has('compact-makes')&&!button.hidden&&entries.length>8,dir)
 button.onclick()
 assert(!classes.has('compact-makes')&&button['aria-expanded']==='true',dir)
}
const seen=new Set()
for(const file of files.slice(1)){
 const html=read('dvigateli/'+file),make=html.match(/data-make="([^"]+)"/)[1]
 assert(makes.has(make)&&!seen.has(make),make);seen.add(make)
 const cards=new Map([...html.split('<div class="brand-cards">')[1].split('</div>')[0].matchAll(/<a href="([^"]+)"><b>[^<]+<\/b><span>([^<]+)<\/span><\/a>/g)].map(m=>[m[1],m[2]]))
 for(const [brand,model,,,href] of rows){
  if(brand!==make)continue
  const file=href.split('#')[0]
  const direct=rows.some(r=>r[0]===make&&r[4]===file)
  const label=cards.get(direct?file:file+'#fit-title')
  assert(label&&label.includes(model.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')),make+' '+model+' '+href)
 }
 assert(nav(html).includes('href="'+file+'" aria-current="page"'))
 assert.deepEqual(new Set(links(html)),new Set(files))
 const els={}
 for(const [,id] of html.matchAll(/\bid="([^"]+)"/g))els[id]={value:'',dataset:{prefix:'',make},replaceChildren(){this.value=''},add(){},append(){},scrollIntoView(){},content:{querySelector:()=>null,cloneNode:()=>({querySelector:()=>({dataset:{},style:{},classList:{add(){}},previousElementSibling:{},parentElement:{remove(){}}})})}}
 els.filterBrand.closest=()=>({})
 vm.runInNewContext(read('assets/js/dvs-search.js'),require('./catalog-dom.cjs')(els,window))
 const count=els.catalogCount.textContent
 assert(+count>0,make)
 assert(window.lookupDvs().every(r=>r[0]===make))
 els.heroSearchInput.value='unknownzzz';window.jumpToCatalogSearch()
 assert.equal(els.catalogCount.textContent,'0')
 els.resetDvs.onclick();assert.equal(els.catalogCount.textContent,count)
}
console.log('Verified brand pages:',seen.size)

// The guide has separate Nissan Bluebird and Bluebird Sylphy families.
function guideEngines(file,model){
 const html=read('spravochnik/'+file+'.html')
 const section=html.split('>'+model+'</summary>')[1]
 assert(section,'Missing guide model '+model)
 return section.split('<details')[0]
}
for(const [file,models] of [[13,['A3']],[136,['Altea','Altea XL','Leon','Toledo']],[138,['SKODA Superb','SKODA Superb Combi / Scout']]]){
 for(const model of models)assert(guideEngines(file,model).includes('../dvigateli/audi-caxc.html'),model)
}
for(const model of ['Qashqai','Qashqai+2','X-Trail','Bluebird Sylphy','Dualis','Serena','Lafesta','Sylphy','Sentra','Teana','NV200']){
 assert(guideEngines(105,model).includes('../dvigateli/nissan-mr20de.html'),model)
}
assert(!guideEngines(105,'Bluebird').includes('../dvigateli/nissan-mr20de.html'))
assert(guideEngines(143,'Landy').includes('../dvigateli/nissan-mr20de.html'))
for(const model of ['Qashqai','X-Trail','Serena','Sentra','Teana','Altima','Kicks','Rogue','Rogue Sport']){
 assert(guideEngines(105,model).includes('../dvigateli/nissan-mr20dd.html'),model)
}
assert(guideEngines(143,'Landy').includes('../dvigateli/nissan-mr20dd.html'))
assert(!guideEngines(105,'Rogue Sport').includes('../dvigateli/nissan-qr25de.html'))

for(const [file,model,expected] of [
 [81,'Freelander',['land-rover-204pt.html']],[81,'Range Rover Evoque',['land-rover-204pt.html','land-rover-pt204.html']],
 [81,'Range Rover Velar',['land-rover-pt204.html']],[71,'XJ',['land-rover-204pt.html']],
 [71,'XE',['land-rover-204pt.html','land-rover-pt204.html']],[71,'XF Sportbrake',['land-rover-pt204.html']]
]){
 const section=guideEngines(file,model)
 for(const target of ['land-rover-204pt.html','land-rover-pt204.html']){
  const count=section.replaceAll('#fit-title','').split('href="../dvigateli/'+target+'"').length-1
  assert.equal(count,Number(expected.includes(target)),model+' '+target)
 }
}

const infiniti=rows.filter(r=>r[0]==='Infiniti')
const search=require('../assets/js/dvs-search.js')(rows)
assert.deepEqual(new Set(infiniti.map(r=>r[2])),new Set(['VQ35DE','VQ35HR','VQ37VHR','K9K','V9X','HR16DE','MR16DDT']))
const section=read('dvigateli/marka-infiniti.html')
for(const [make,model,code,,target] of infiniti){
 const file=target.split('#')[0]
 assert(section.includes('href="'+target+'"')&&section.includes(model),model)
 assert(rows.some(r=>r[0]==='Nissan'&&r[2]===code&&r[4].split('#')[0]===file),code)
 assert(read('dvigateli/'+file).includes(model),model)
 assert(read('spravochnik/68.html').includes('../dvigateli/'+file),file)
 for(const q of ['Infiniti','Infinity','Инфинити'])assert(search(q,make,model,code).some(r=>r[4]===target),model)
}
