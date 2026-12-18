// The guide names families. A generation code is only displayed if it
// came from the catalog. Never infer an exact offer from the make alone.
const names = {Volkswagen:'VW','Škoda':'Skoda',SEAT:'Seat',Citroen:'Citroën',Samsung:'Renault Samsung'}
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
 if(make==='Renault Samsung')m=m.replace(/^sm ([357])$/, 'sm$1')
 return make+'|'+m
}
function family(make,label) {
 // Strip only the trailing chassis code, not a model suffix like Sport.
 const name=withoutMake(make,label).replace(/ \([^)]*\)$/,'')
 const base=name.replace(/ (?:[A-Z]{0,4}\d+[A-Za-z0-9]*(?:[-/][A-Z0-9]+)?|[A-Z]{1,3}(?:-FL\d?)?|[IVX]+|VII-IX|---|Mk\d|V-EV)$/,'')
 return modelKey(make,base)
}
function inModel(make,label,model,spec='') {
 if(make==='BMW'){
   // The guide lists several body styles as independent models.
   const bodies={
     '1 Series M':['1er M E82'],
     '2 Series Active Tourer':['2er F45','2er U06'],'2 Series Gran':['2er F44'],'2 Series Gran Tourer':['2er F46'],
     '3 Series Gran Turismo':['3er F34'],'4 Series Gran':['4er F36','4er G26'],
     '5 Series Gran Turismo':['5er F07'],'6 Series Gran':['6er F06'],'6 Series Gran Turismo':['6er G32'],
     '8 Series Gran':['8er G16'],'M2 CS':['M2 F87','M2 G87'],'M3 CS':['M3 F80','M3 G80'],
     'M4 CS':['M4 F82','M4 G82'],'M4 GTS':['M4 F82'],'M6 Cabrio':['M6 E64','M6 F12'],
     'M6 Gran':['M6 F06'],'M8 Gran':['M8 F93'],'iX M':['iX I20']
   }
   if(model==='3 Series Compact')return /^3er E(?:36|46)$/.test(label)&&/\b(?:Compact|3\d\d(?:ti|td|tds))\b/i.test(spec)
   if(model==='M2 CS'&&label==='M2 F87')return /\bCS\b/.test(spec)
   if(Object.hasOwn(bodies,model))return bodies[model].includes(label)
   if(/^[1-8] Series$/.test(model))return family(make,label)===modelKey(make,model[0]+'er')
   if(model==='Z3'||model==='Z4')return label.startsWith(model+' ')
 }
 if(make==='VW'){
   if(model==='Golf R' && label==='Golf VIII')return /\bGolf R\b/i.test(spec)
   if(model==='Golf GTI / GTD / GTE' && label==='Golf VIII')return /\b(?:GTI|GTD|GTE)\b/i.test(spec)
 }
 if(make==='Seat' && model==='Leon Cupra R' && label==='Leon 1M')return /\bCupra R\b/i.test(spec)
 // Only link the grouped wagon page when the engine data explicitly identifies the Combi body.
 if(make==='Skoda' && withoutMake(make,model)==='Superb Combi / Scout' && label==='Superb 3T')return /\bCombi 3T5\b/i.test(spec)
 if(make==='Skoda' && withoutMake(make,model)==='Octavia RS' && label==='Octavia NX')return /\bRS\b/i.test(spec)
 if(make==='Audi'){
   if(model==='A6 Avant' && label==='A6 C7' && /седан 4G25CA/i.test(spec))return false
   // Match the guide's separate body styles to the engine family, respecting the S and RS ranges.
   const families={
     'RS 3':['RS3'],'RS 4 Avant':['RS4'],'RS 5':['RS5'],'RS6 Avant':['RS6'],
     'A4 Avant':['A4'],'A6 Avant':['A6'],'S4 Avant':['S4'],'S6 Avant':['S6'],
     'A4':['A4 Cabriolet'],'A5':['A5 Sportback','A5 Cabriolet'],'S5':['S5 Sportback','S5 Cabriolet'],
     'Q4':['Q4 Sportback e-tron'],'Q6':['Q6 e-tron'],'Q3':['Q3 Sportback'],
     'Q5':['Q5 Sportback'],'SQ5':['SQ5 Sportback'],'RS Q3':['RS Q3 Sportback'],
     'e-tron':['e-tron Sportback','e-tron S','e-tron S Sportback'],'e-tron GT':['RS e-tron GT'],
     '100/ 200':['100'],'100/ 200 Avant':['100']
   }
   if(model==='RS 4')return label==='RS4 B7'
   if(model==='S8 Plus')return label==='S8 D4'
   if(model==='A6 Allroad SUV')return ['A6 allroad C5','A6 allroad C6'].includes(label)
   if(model==='A6 allroad')return ['A6 allroad C7','A6 allroad C8'].includes(label)
   if(Object.hasOwn(families,model)&&families[model].some(m=>family(make,label)===modelKey(make,m)))return true
 }
 if(make==='Ford'){
   if(label==='Capri EV')return model==='Capri SUV'
   if(model==='Contour/Mondeo')return label==='Mondeo BAP'
   if(model==='Fusion European')return label==='Fusion JU2'
   if(model==='Raptor Ranger')return label==='Ranger Raptor III'
   if(model==='C-Max'&&['C-Max Hybrid','C-Max Energi'].includes(label))return true
   if(model==='Puma'&&label==='Puma Gen-E')return true
 }
 if(make==='Mitsubishi'){
   const families={
     'ASX / RVR / Outlander Sport':['ASX','RVR','Outlander Sport'],
     'Outlander / Airtrek':['Outlander','Airtrek'],
     'Pajero Pinin / Shogun Pinin / Montero iO':['Pajero Pinin','Pajero iO','Shogun Pinin','Montero iO'],
     'L 200':['L200'],'3000 GT':['3000GT']
   }
   if(Object.hasOwn(families,model)&&families[model].some(m=>family(make,label)===modelKey(make,m)||modelKey(make,label)===modelKey(make,m)))return true
   if(model==='Lancer Combi' && label==='Lancer IX (CS3A/CS3W)')return true
 }
 if(make==='Toyota'){
   const families={
     'Land Cruiser / Prado':['Land Cruiser','Land Cruiser Prado'],
     'Highlander / Kluger':['Highlander','Kluger V'],
     'Previa / Estima':['Previa','Estima'],
     'Prius v/Prius+':['Prius v','Prius Plus'],
     'GR 86':['GR86'],'GT 86':['GT86'],'GR Supra':['Supra']
   }
   if(Object.hasOwn(families,model)&&families[model].some(m=>family(make,label)===modelKey(make,m)))return true
   if(model==='Land Cruiser V8 and predecessors'&&/^Land Cruiser J(?:100|200)$/.test(label))return true
 }
 // Only expand the guide's explicit groups. Do not equate unrelated model suffixes.
 if((make==='Mazda' && ['2 / Demio','3 / Axela'].includes(model)) ||
    (make==='Nissan' && ['Almera / Pulsar','Navara / Frontier','Tiida / Versa'].includes(model))){
   return model.split(' / ').some(name=>inModel(make,label,name))
 }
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
