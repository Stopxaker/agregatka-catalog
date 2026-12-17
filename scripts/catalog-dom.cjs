// Minimal controls for the catalog's VM checks. Browser checks cover layout and history.
module.exports=(els,window)=>{
 const node=()=>({dataset:{},classList:{add(){}},replaceChildren(){},append(){},setAttribute(){}})
 const document={importNode:(source,deep)=>source.cloneNode(deep),getElementById:id=>els[id],createElement:node,querySelector:node}
 for(const id of ['makeToggle','makeLinks','activeSelection','catalogTrail'])Object.assign(els[id],node())
 els.makeToggle.closest=node
 els.filterModel.closest=()=>({firstChild:{}})
 for(const id of ['filterModel','filterBrand','generation']){
  Object.assign(els[id],{replaceChildren(first){this.options=[first];this.value=''},add(opt){this.options.push(opt)}})
 }
 window.addEventListener=()=>{}
 return {document,window,URL,URLSearchParams,location:new URL('https://example.org/'),history:{replaceState(){},pushState(){}},Option:function(text,value){this.value=value}}
}
