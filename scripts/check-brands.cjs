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
// Keep visual and keyboard order consistent throughout the shared catalog.
for(const path of ['index.html','dvigateli/index.html','kpp/index.html','spravochnik/index.html']){
 const html=read(path)
 assert(!/id="(filterCode|scope|vehicleFilters|priceFields|priceMin|priceMax|readyOnly|pricedOnly|moreFilters|moreMakes|prevMakes|nextMakes)"/.test(html),path)
 const picker=html.slice(html.indexOf('<div class="vehicle-picker">'),html.indexOf('<div id="makeLinks">'))
 const controls=[...picker.matchAll(/id="(filterSearch|filterBrand|filterModel|productKind)"/g)]
 if(path==='index.html'){
  assert.deepEqual(controls,[])
  assert(!picker.includes('catalog-search'))
  const home=html.slice(html.indexOf('class="home-picker"'),html.indexOf('id="catalog"'))
  assert.deepEqual([...home.matchAll(/id="(productKind|homeMake|homeModel|homeVehicleLink)"/g)].map(m=>m[1]),['productKind','homeMake','homeModel','homeVehicleLink'])
  const icons=block=>[...block.matchAll(/<svg .*?<\/svg>/g)].map(m=>m[0])
  const headerIcons=icons(html.split('class="store-catalog">')[1].split('</div>')[0])
  assert.equal(headerIcons.length,2)
  for(const prefix of ['product','catalog']){
   for(const id of ['Kind','Engine','Gear'])assert.equal(html.split('id="'+prefix+id+'"').length,2,prefix+id)
   const block=html.split('id="'+prefix+'Kind"')[1].split('</fieldset>')[0]
   assert.deepEqual(icons(block),headerIcons)
   assert.deepEqual([...block.matchAll(/type="radio" name="(\w+)" value="(\w+)"( checked)? aria-controls="dvsGrid"/g)].map(m=>[m[1],m[2],!!m[3]]),[[prefix+'Kind','engine',true],[prefix+'Kind','gear',false]])
  }
  assert.equal(html.split('id="heroSearchInput"').length,2)
 }else assert.deepEqual(controls.map(m=>m[1]),['filterSearch','filterBrand','filterModel','productKind'],path)
 assert(!/aria-controls="makeLinks"|class="make-arrows"|class="lb-filter-buttons"/.test(picker),path)
}
// All make links must be available before the scripts run, including mobile.
const gears={}
vm.runInNewContext(read('assets/js/kpp-data.js'),{window:gears})
for(const [dir,label,products,selected] of [['dvigateli','ДВС',window.dvsProducts,'engine'],['kpp','КПП',gears.kppProducts,'gear']]){
 const html=read(dir+'/index.html').split('<script src="../assets/js/')[0]
 assert(html.includes('<a href="../">Главная</a> / Каталог '+label+'</nav>'),dir)
 assert(html.includes('<span id="catalogCount">'+products.length.toLocaleString('ru')+'</span>'),dir)
 assert(!/makeToggle|brandShortcuts|compact-makes|<select id="productKind"/.test(html))
 const options=[...html.matchAll(/type="radio" name="productKind" value="([^"]+)"( checked)?/g)]
 assert.deepEqual(options.map(x=>x[1]),['engine','gear'])
 assert.deepEqual(options.filter(x=>x[2]).map(x=>x[1]),[selected])
 const expected=Map.groupBy(dir==='kpp'?gears.kppRows:rows,r=>r[0]==='VW'?'Volkswagen':r[0])
 assert.equal(links(html).length,1+expected.size)
 const rendered=[...nav(html).matchAll(/<a [^>]+>([^<]+)<\/a>/g)].slice(1).map(m=>m[1])
 assert.deepEqual(rendered,require('../assets/js/dvs-search.js').pickerOrder([...expected.keys()]),dir+' initial picker order')
 for(const [i,file] of links(html).slice(1).entries()){
  const trail='<a href="../">Главная</a> / <a href="./#catalog">Каталог '+label+'</a> / '+rendered[i]+'</nav>'
  assert(read(dir+'/'+file).includes(trail),dir+'/'+file+' initial breadcrumb')
 }
 assert(html.includes('id="compareDiff" type="button" aria-pressed="false" aria-controls="compareTable"'),dir)
 // The expanded directory is already in the HTML, including links for shared products.
 const directory=html.split('id="brands">')[1].split('</section>')[0]
 assert.equal(directory.includes('<div class="brand-directory" data-hover>'),dir==='dvigateli',dir)
 const groups=[...directory.matchAll(/<details name="brand-directory">\s*<summary><span>([^<]+)<\/span> <span class="brand-count">(\d+)<\/span><\/summary>([\s\S]*?)<\/details>/g)]
 assert.deepEqual(groups.map(m=>m[1]),[...expected.keys()].sort((a,b)=>a.localeCompare(b,'en')),dir)
 for(const [,brand,count,content] of groups){
  const files=[...content.matchAll(/<a href="([^"#]+)(?:#fit-title)?">/g)].map(m=>m[1])
  assert.equal(files.length,Number(count),brand)
  assert.equal(new Set(files).size,files.length,brand)
  assert.deepEqual(new Set(files),new Set(expected.get(brand).map(r=>r[4].split('#')[0])),brand)
 }
}
// Exercise the interactive picker with the same model links as the browser.
Object.assign(window,gears)
vm.runInNewContext(read('assets/js/vehicle-data.js'),{window})
window.vehicleSearch={
 createVehicleSearch:require('../assets/js/vehicle-search.js'),
 bindVehicleResults:()=> (cars,state)=>{
  if(state.make)assert(cars.length<=1,'Duplicate model suggestions for '+state.make)
 }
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
 const [all,...models]=els.makeLinks.children
 assert.equal(all.dataset.model,'')
 assert.equal(els.backToMakes.hidden,false)
 assert(models.length>0&&models.every(a=>a.dataset.model&&!('make' in a.dataset)),make)
 assert.equal(new Set(models.map(a=>a.dataset.model)).size,models.length,make)
 // Every selectable family with engine fitments must appear, including the last row.
 const expectedModels=els.filterModel.options.map(o=>o.value).filter(name=>name&&window.lookupDvs('',make,name).length)
 assert.deepEqual(new Set(models.map(a=>a.dataset.model)),new Set(expectedModels),make)
 const click=link=>link.onclick({preventDefault(){}})
 click(models[0])
 assert.equal(els.filterModel.value,models[0].dataset.model)
 assert.equal(els.filterBrand.value,make)
 assert.equal(els.makeLinks.children.length,models.length+1,make)
 click(models.at(-1))
 assert.equal(els.filterModel.value,models.at(-1).dataset.model)
 click(all)
 assert.equal(els.filterModel.value,'')
 assert.equal(els.catalogCount.textContent,count)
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
