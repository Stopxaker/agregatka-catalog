const fs=require('fs'),assert=require('assert'),vm=require('vm')
process.chdir(__dirname+'/..')
const read=p=>fs.readFileSync(p,'utf8')
global.window={}
require('../assets/js/dvs-data.js')
const rows=window.dvsRows,cat=read('dvigateli/index.html'),map=read('sitemap.xml'),titles=new Set()
const groups=Object.groupBy(rows,r=>r[4])
for(const [file,g] of Object.entries(groups)){
 const html=read('dvigateli/'+file),url='https://agregatka77.ru/dvigateli/'+file
 assert(cat.includes('href="'+file+'"')&&map.includes('<loc>'+url+'</loc>')&&html.includes('rel="canonical" href="'+url+'"'),file)
 assert.equal(html.match(/<h1\b/g).length,1)
 assert.equal(html.match(/<tr\b/g).length,g.length+1)
 for(const r of g)for(const v of r.slice(0,4))assert(html.includes(v.replaceAll('&','&amp;').replaceAll('"','&quot;')),file)
 titles.add(html.match(/<title>(.*?)<\/title>/)[1])
}
assert.equal(titles.size,Object.keys(groups).length)
for(const html of [cat,read('index.html')]){
 const els={}
 for(const [,id] of html.matchAll(/\bid="([^"]+)"/g))els[id]={value:'',dataset:{prefix:html===cat?'':'dvigateli/'},replaceChildren(){this.value='';this.cards=[]},add(){},append(c){this.cards.push(c)},scrollIntoView(){}}
 for(const el of Object.values(els))el.content={cloneNode(){return {querySelector(k){return this[k]??={}}}}}
 for(const e of window.dvsStock){assert(html.includes('id="item-'+e.id+'"'));assert(html.includes('href="'+els.dvsGrid.dataset.prefix+e.url+'"'));for(const f of e.files)assert(read('dvigateli/'+f).includes('href="'+e.url+'"'))}
 const handlers={}
 Object.assign(els.dvsGrid,{clientWidth:340,style:{},classList:{add(){},remove(){}},addEventListener(k,f){handlers[k]=f},setPointerCapture(){}})
 const ctx=require('./catalog-dom.cjs')(els,window)
 vm.runInNewContext(read('assets/js/dvs-search.js'),ctx)
 const count=n=>assert.equal(els.catalogCount.textContent,n.toLocaleString('ru'))
 count(titles.size+window.dvsStock.filter(e=>!e.files.length).length-window.dvsStock.reduce((n,e)=>n+Math.max(0,e.files.length-1),0));els.nextDvs.onclick();assert(els.dvsPage.textContent.startsWith('2 /'));els.prevDvs.onclick()
 const drag=(x,y)=>{
 const e={button:0,isPrimary:true,pointerId:1,clientX:150,clientY:100}
 handlers.pointerdown(e)
 e.clientX+=x;e.clientY+=y
 handlers.pointermove(e);handlers.pointerup(e)
 }
 drag(95,0);drag(-25,0);drag(-65,150)
 assert(els.dvsPage.textContent.startsWith('1 /'))
 drag(-95,4);assert(els.dvsPage.textContent.startsWith('2 /'))
 let blocked=false
 handlers.click({detail:1,preventDefault(){blocked=true},stopImmediatePropagation(){}})
 assert(blocked)
 drag(95,3);assert(els.dvsPage.textContent.startsWith('1 /'))
 for(const id of ['DV-4B11','DV-4B12']){
 const product=window.dvsStock.find(e=>e.id===id)
 for(const r of rows.filter(r=>product.files.includes(r[4]))){
 els.resetDvs.onclick()
 els.filterBrand.value=r[0];els.filterBrand.onchange()
 els.filterCode.value=r[2];els.filterCode.oninput()
 els.filterSearch.value=r[1];els.filterSearch.oninput()
 count(1)
 assert(!els.dvsGrid.cards[0]['h3 a'],'Expected photographed product for '+r.slice(0,3))
 }
 }
 els.resetDvs.onclick()
 els.priceMin.value='74000';els.priceMin.oninput();count(12)
 els.priceMax.value='100000';els.priceMax.oninput();count(4)
 els.priceMin.value='101000';els.priceMin.oninput();count(0)
 els.resetDvs.onclick()
 for(const [scope,n] of [['goods',34],['request',2098],['priced',12],['stock',window.dvsProducts.filter(e=>e.status==='В наличии').length]]){
 els.scope.value=scope;els.scope.onchange();count(n)
 }
 els.resetDvs.onclick()
 for(const e of window.dvsStock){els.heroSearchInput.value=e.id;window.jumpToCatalogSearch();count(1)}
 els.heroSearchInput.value='DVS-NISSAN-MR20DD';window.jumpToCatalogSearch();count(1)
 els.scope.value='request';els.scope.onchange();count(1)
 els.heroSearchInput.value='Chevrolet Astra';window.jumpToCatalogSearch();count(0)
 els.heroSearchInput.value='nissan xtrail mr-20dd';window.jumpToCatalogSearch();count(1)
 assert.equal(els.dvsGrid.cards[0]['h3 a'].href,els.dvsGrid.dataset.prefix+'nissan-mr20dd.html')
 els.resetDvs.onclick();els.filterBrand.value='Nissan';els.filterBrand.onchange();els.filterCode.value='mr20de';els.filterCode.oninput();count(1);assert(!els.dvsGrid.cards[0]['h3 a'])
 els.filterModel.value='X-Trail';els.filterModel.onchange();count(1)
 assert(els.generation.options.some(o=>o.value==='X-Trail T31'))
 els.generation.value='X-Trail T31';els.generation.onchange();count(1)
 els.filterSearch.value='zzzz9999';els.filterSearch.oninput();count(0);els.resetDvs.onclick();count(titles.size+window.dvsStock.filter(e=>!e.files.length).length-window.dvsStock.reduce((n,e)=>n+Math.max(0,e.files.length-1),0))
}
console.log('OK',rows.length,titles.size,'home + catalog')
