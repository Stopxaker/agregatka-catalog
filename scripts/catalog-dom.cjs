// Minimal controls for the catalog's VM checks. Browser checks cover layout and history.
const assert=require('node:assert/strict')
module.exports=(els,window)=>{
 els.heroSearchInput??=els.filterSearch
 const node=()=>({dataset:{},style:{},classList:{add(){}},replaceChildren(){},append(){},setAttribute(){},removeAttribute(){}})
 const document={importNode:(source,deep)=>source.cloneNode(deep),getElementById:id=>els[id],createElement:node,querySelector:node}
 for(const id of ['makeLinks','activeSelection','catalogTrail','prevMakes','nextMakes'])Object.assign(els[id],node())
 Object.assign(els.makeLinks,{
  contains(child){return this.children?.includes(child)||false},
  replaceChildren(...children){this.children=children}
 })
 els.dvsGrid.setAttribute=()=>{}
 els.filterModel.closest=()=>({firstChild:{}})
 for(const id of ['filterModel','filterBrand','generation']){
  Object.assign(els[id],{replaceChildren(first){this.options=[first];this.value=''},add(opt){this.options.push(opt)}})
 }
 window.addEventListener=()=>{}
 return {document,window,URL,URLSearchParams,location:new URL('https://example.org/'),history:{replaceState(){},pushState(){}},Option:function(text,value){this.value=value}}
}

// Walk the unfiltered catalog, including cards without a photograph or a stock offer.
module.exports.checkModelLabels=(els,expected)=>{
 let seen=0
 while(true){
  assert(els.dvsGrid.cards.length)
  for(const card of els.dvsGrid.cards){
   const models=card['.motor-models'].textContent
   assert(models&&!/подбор|\bVIN\b|уточняются|---/i.test(models),models)
   assert(++seen<=expected)
  }
  if(els.nextDvs.disabled)break
  els.nextDvs.onclick()
 }
 assert.equal(seen,expected)
}
