// Minimal controls for the catalog's VM checks. Browser checks cover layout and history.
const assert=require('node:assert/strict')
module.exports=(els,window)=>{
 els.heroSearchInput??=els.filterSearch
 const node=()=>{
  const attrs=new Map()
  return {dataset:{},style:{},children:[],classList:{add(){}},replaceChildren(...nodes){this.children=nodes},append(...nodes){this.children.push(...nodes)},
   setAttribute(k,v){attrs.set(k,String(v))},getAttribute(k){return attrs.get(k)??null},
   hasAttribute(k){return attrs.has(k)},removeAttribute(k){attrs.delete(k)},
   toggleAttribute(k,on){if(on)attrs.set(k,'');else attrs.delete(k)}}
 }
 if(els.toggleMakes)Object.assign(els.toggleMakes,node())
 const document={importNode:(source,deep)=>source.cloneNode(deep),getElementById:id=>els[id],createElement:node,querySelector:node}
 for(const id of ['catalog-results','vehicleResults']){
  Object.assign(els[id],{id,hidden:id==='vehicleResults',focus(){document.activeElement=this}})
 }
 for(const id of ['makeLinks','activeSelection','catalogTrail'])Object.assign(els[id],node())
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
 window.requestAnimationFrame=fn=>fn()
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
