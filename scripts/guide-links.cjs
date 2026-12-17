// The guide names families. A generation code is only displayed if it
// came from the catalog. Never infer an exact offer from the make alone.
const names = {Volkswagen:'VW','Škoda':'Skoda',Citroen:'Citroën'}
const makeOf = name => names[name] || name
const fold = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[-\s]+/g,' ').trim()
function withoutMake(make,label){
 const prefix=fold(make)
 if(fold(label).startsWith(prefix+' '))return label.slice(make.length).trim()
 return label
}
function modelKey(make,label){
 let m=fold(withoutMake(make,label))
 if(make==='Mercedes-Benz')m=m.replace(/^([a-z]) class$/, '$1 klasse')
 return make+'|'+m
}
function family(make,label) {
 // Strip only the trailing chassis code, not a model suffix like Sport.
 const name=withoutMake(make,label).replace(/ \([^)]*\)$/,'')
 const base=name.replace(/ (?:[A-Z]{0,4}\d+[A-Za-z0-9]*(?:[-/][A-Z0-9]+)?|[A-Z]{1,3}(?:-FL\d?)?|[IVX]+|VII-IX|---|Mk\d|V-EV)$/,'')
 return modelKey(make,base)
}
function inModel(make,label,model) {
 const target = modelKey(make,model)
 if(modelKey(make,label)===target || family(make,label)===target)return true
 const m=withoutMake(make,model)
 const value=withoutMake(make,label)
 return value===m+' '+m || value===m+' X X' || value===m+' (версии DE)' ||
   (make==='Daewoo'&&m==='Lacetti'&&value==='Lacetti Premiere J300') ||
   (m==='Polo' && /^Polo Sedan \(\d+\)$/.test(value))
}
function linkParams(make,model,gen,variant,id){
 const cleanModel=withoutMake(make,model)
 const cleanGen=withoutMake(make,gen||'')
 const name=fold(cleanGen).startsWith(fold(cleanModel)+' ')||fold(cleanGen)===fold(cleanModel)
     ? cleanGen : [cleanModel,cleanGen].filter(Boolean).join(' ')
 return new URLSearchParams({'engine-request':make+' '+name,generation:id,variant}).toString().replaceAll('&','&amp;')
}
module.exports={makeOf,inModel,linkParams,modelKey}
