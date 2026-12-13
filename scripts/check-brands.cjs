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
assert.deepEqual(links(read('index.html')),files.map(f=>'dvigateli/'+f))
const seen=new Set()
for(const file of files.slice(1)){
 const html=read('dvigateli/'+file),make=html.match(/data-make="([^"]+)"/)[1]
 assert(makes.has(make)&&!seen.has(make),make);seen.add(make)
 assert(nav(html).includes('href="'+file+'" aria-current="page"'))
 assert.deepEqual(new Set(links(html)),new Set(files))
 const els={}
 for(const [,id] of html.matchAll(/\bid="([^"]+)"/g))els[id]={value:'',dataset:{prefix:'',make},replaceChildren(){this.value=''},add(){},append(){},scrollIntoView(){},content:{cloneNode:()=>({querySelector:()=>({})})}}
 els.filterBrand.closest=()=>({})
 vm.runInNewContext(read('assets/js/dvs-search.js'),{document:{getElementById:id=>els[id]},window,URLSearchParams,location:{search:''},Option:function(){}})
 const count=els.catalogCount.textContent
 assert(+count>0,make)
 assert(window.lookupDvs().every(r=>r[0]===make))
 els.heroSearchInput.value='unknownzzz';window.jumpToCatalogSearch()
 assert.equal(els.catalogCount.textContent,'0')
 els.resetDvs.onclick();assert.equal(els.catalogCount.textContent,count)
}
console.log('Verified brand pages:',seen.size)
