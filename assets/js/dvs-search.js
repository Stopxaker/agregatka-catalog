const aliases={'мерседес':'mercedes','мерседесбенц':'mercedesbenz','фольцваген':'vw','хёндай':'hyundai','хундай':'hyundai','ситроен':'citroen','субару':'subaru','хонда':'honda','шевроле':'chevrolet','лексус':'lexus','фольц':'vw','пежо':'peugeot','мицубиси':'mitsubishi','вольво':'volvo','лендровер':'landrover','сузуки':'suzuki','тигуан':'tiguan','камри':'camry','астра':'astra','зафира':'zafira','круз':'cruze','лансер':'lancer','королла':'corolla','поло':'polo','октавия':'octavia','гольф':'golf','газель':'gazel','солярис':'solaris','рио':'rio','фабия':'fabia','прадо':'prado','икстреил':'xtrail','рав4':'rav4','ниссан':'nissan','нисан':'nissan','кашкай':'qashqai','кашкаи':'qashqai','икстрейл':'xtrail','хтрейл':'xtrail','тойота':'toyota','тоёта':'toyota','форд':'ford','фокус':'focus','мазда':'mazda','опель':'opel','киа':'kia','хендай':'hyundai','фольксваген':'vw','volkswagen':'vw','шкода':'skoda','бмв':'bmw','ауди':'audi','рено':'renault','митсубиси':'mitsubishi'}

Object.assign(aliases,{infinity:'infiniti',инфинити:'infiniti',
 марч:'march',микра:'micra',куб:'cube',кубик:'cubic',латио:'latio',верса:'versa',вингроад:'wingroad',вингроуд:'wingroad',
 санни:'sunny',сани:'sunny',скаилайн:'skyline',скайлайн:'skyline',стейджа:'stagea',стейджиа:'stagea',стагеа:'stagea',максима:'maxima',фэйрледи:'fairlady',фейрледи:'fairlady',
 навара:'navara',фронтир:'frontier',фронтиер:'frontier',патрол:'patrol',патруль:'patrol',террано:'terrano',икстерра:'xterra',икстера:'xterra',сафари:'safari',терра:'terra',
 лиф:'leaf',таунстар:'townstar',караван:'caravan',кабстар:'cabstar',атлас:'atlas',примастар:'primastar',пресаж:'presage',бассара:'bassara',квест:'quest',
 пульсар:'pulsar',пулсар:'pulsar',классик:'classic',фамилия:'familia',фамилиа:'familia',исузу:'isuzu',датсун:'datsun',датсан:'datsun',дайгнити:'dignity',праудиа:'proudia',
 цефиро:'cefiro',сефиро:'cefiro',элгранд:'elgrand',эльгранд:'elgrand',фуга:'fuga',седрик:'cedric',глория:'gloria',леопард:'leopard',
 самсунг:'samsung',см5:'sm5',см7:'sm7',мицуока:'mitsuoka',митсуока:'mitsuoka',галю:'galue',галуэ:'galue',
 аксела:'axela',аксэла:'axela',акселла:'axela',аксэлла:'axela',демио:'demio',вериса:'verisa',
 серена:'serena',дуалис:'dualis',блюберд:'bluebird',блюбирд:'bluebird',блуберд:'bluebird',силфи:'sylphy',сильфи:'sylphy',лафеста:'lafesta',джой:'joy',ланди:'landy',лэнди:'landy',кашкай2:'qashqai2',нв200:'nv200',
 рог:'rogue',роуг:'rogue',кикс:'kicks',альтима:'altima',алтима:'altima',
 альфа:'alfa',ромео:'romeo',альфаромео:'alfaromeo',купра:'cupra',дачия:'dacia',фиат:'fiat',лянча:'lancia',ланча:'lancia',мини:'mini',порше:'porsche',сеат:'seat',смарт:'smart',инфинити:'infiniti',ягуар:'jaguar',хенде:'hyundai',хундай:'hyundai',киа:'kia',кия:'kia',шкода:'skoda',фолькс:'vw',фв:'vw',мерс:'mercedes',мицубиши:'mitsubishi',митсубиши:'mitsubishi',бенц:'benz',ленд:'land',ровер:'rover',
 трейл:'trail',икс:'x',хтреил:'xtrail',хтрейл:'xtrail',сентра:'sentra',жук:'juke',джук:'juke',тида:'tiida',тиида:'tiida',мурано:'murano',ноут:'note',альмера:'almera',алмера:'almera',тино:'tino',примера:'primera',примьера:'primera',теана:'teana',патфайндер:'pathfinder',авенсис:'avensis',аурис:'auris',рав:'rav',рав4:'rav4',пассат:'passat',туарег:'touareg',суперб:'superb',йети:'yeti',транзит:'transit',мондео:'mondeo',фиеста:'fiesta',куга:'kuga',инсигния:'insignia',корса:'corsa',авео:'aveo',аутлендер:'outlander',асх:'asx',соренто:'sorento',старекс:'starex',гранд:'grand',портер:'porter',бонго:'bongo',либеро:'libero',евро:'euro',евро3:'euro3',евро4:'euro4',евро5:'euro5',евро6:'euro6',porter2:'porterii',портер2:'porterii',bongo3:'bongoiii',бонго3:'bongoiii',спортейдж:'sportage',сид:'ceed',санта:'santa',фе:'fe',сантафе:'santafe',карнивал:'carnival',спектра:'spectra',каренс:'carens',карэнс:'carens',шума:'shuma',сефия:'sephia',сефиа:'sephia',ментор:'mentor',с6д:'s6d',с6d:'s6d',туссан:'tucson',логан:'logan',дастер:'duster',меган:'megane',сценик:'scenic',форестер:'forester',дискавери:'discovery',рендж:'range',спорт:'sport',цивик:'civic',аккорд:'accord'
})
// Old Aygo X references resolve to the single 1KR-FE page.
Object.assign(aliases,{
 '1krfe2':'1krfe','dvstoyota1krfe2':'dvstoyota1krfe',
 дайхатсу:'daihatsu',дайхацу:'daihatsu',даихатсу:'daihatsu',сайон:'scion',понтиак:'pontiac',лотус:'lotus',
 прогрес:'progres',прогресс:'progres',чайзер:'chaser',чайсер:'chaser',чейзер:'chaser',креста:'cresta',марк:'mark',марк2:'markii',mark2:'markii',блит:'blit',эстейт:'estate',
 айго:'aygo',аиго:'aygo',ярис:'yaris',витц:'vitz',виц:'vitz',белта:'belta',пассо:'passo',руми:'roomy',танк:'tank',бун:'boon',тор:'thor',джасти:'justy',сирион:'sirion',
 аква:'aqua',приус:'prius',приусс:'prius',филдер:'fielder',фильдер:'fielder',аксио:'axio',румион:'rumion',аллион:'allion',премио:'premio',ист:'ist',калдина:'caldina',виш:'wish',
 хайлендер:'highlander',хайландер:'highlander',харриер:'harrier',харьер:'harrier',клюгер:'kluger',крузер:'cruiser',круизер:'cruiser',крузэр:'cruiser',лендкрузер:'landcruiser',ландкрузер:'landcruiser',ланд:'land',хайлюкс:'hilux',хайлакс:'hilux',фортунер:'fortuner',секвойя:'sequoia',тундра:'tundra',такома:'tacoma',
 пробокс:'probox',саксид:'succeed',ноах:'noah',ноа:'noah',вокси:'voxy',сиента:'sienta',альфард:'alphard',алфард:'alphard',веллфайр:'vellfire',эстима:'estima',превия:'previa',версо:'verso',рактис:'ractis',хайс:'hiace',хайэйс:'hiace',спейд:'spade',порте:'porte',ипсум:'ipsum',солтерра:'solterra',супра:'supra',селика:'celica',кросс:'cross',краун:'crown',венза:'venza',матрикс:'matrix'
})
Object.assign(aliases,{
 дигнити:'dignity',праудия:'proudia',миев:'miev',аймиев:'imiev',паджеро:'pajero',пажеро:'pajero',паджэро:'pajero',пинин:'pinin',монтеро:'montero',делика:'delica',деликад5:'delicad5',д5:'d5',
 кольт:'colt',колт:'colt',ланцер:'lancer',лансэр:'lancer',каризма:'carisma',мираж:'mirage',миражг4:'mirageg4',
 эволюшн:'evolution',эволюшен:'evolution',эволюция:'evolution',эво:'evolution',раллиарт:'ralliart',
 легнум:'legnum',галант:'galant',фортис:'fortis',грандис:'grandis',шариот:'chariot',диамант:'diamante',диамантэ:'diamante',
 эклипс:'eclipse',эклипскросс:'eclipsecross',экспандер:'xpander',аутлэндер:'outlander',хл:'xl',аиртрек:'airtrek',аиртрэк:'airtrek',эйртрек:'airtrek',
 спейс:'space',спэйс:'space',стар:'star',спейсстар:'spacestar',спэйсстар:'spacestar',вагон:'wagon',раннер:'runner',тритон:'triton',
 л200:'l200',эл200:'l200',рвр:'rvr',протон:'proton',додж:'dodge',крайслер:'chrysler',фулбек:'fullback',карго:'cargo',мив:'miev',аймив:'imiev'
})
Object.assign(aliases,{
 галакси:'galaxy',гэлэкси:'galaxy',мустанг:'mustang',рейнджер:'ranger',рэйнджер:'ranger',рейнжер:'ranger',
 фьюжн:'fusion',фьюжен:'fusion',фьюжэн:'fusion',экоспорт:'ecosport',эксплорер:'explorer',эксплорэр:'explorer',эдж:'edge',
 смакс:'cmax',симакс:'cmax',эсмакс:'smax',бимакс:'bmax',бмакс:'bmax',коннект:'connect',турнео:'tourneo',пума:'puma',эверест:'everest',
 ка:'ka',капри:'capri',раптор:'raptor',панда:'panda',альхамбра:'alhambra',шаран:'sharan',экобуст:'ecoboost',экоблю:'ecoblue'
})
Object.assign(aliases,{
 альтеа:'altea',алтеа:'altea',леон:'leon',толедо:'toledo',комби:'combi',
 спортбэк:'sportback',спортбек:'sportback',кабриолет:'cabriolet'
})
Object.assign(aliases,{
 аристо:'aristo',цельсиор:'celsior',сельсиор:'celsior',маджеста:'majesta',мажеста:'majesta',соарер:'soarer',
 лс400:'ls400',гс400:'gs400',сц400:'sc400',ск400:'sc400','1уз':'1uz','1узфе':'1uzfe'
})
Object.assign(aliases,{чери:'chery',черри:'chery',тигго:'tiggo',тиго:'tiggo',лада:'lada',нива:'niva',приора:'priora',тесла:'tesla',модел:'model',модель:'model',зеекр:'zeekr',зикр:'zeekr',джили:'geely',сяоми:'xiaomi',хавал:'haval',хавейл:'haval',омода:'omoda',акура:'acura',поло:'polo',астра:'astra',шкода:'skoda'})
Object.assign(aliases,{хендэ:'hyundai',хенде:'hyundai',лэндровер:'landrover',ландровер:'landrover',ссангйонг:'ssangyong',сангйонг:'ssangyong'})
const letters={а:'a',б:'b',в:'b',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'h',о:'o',п:'p',р:'r',с:'c',т:'t',у:'y',ф:'f',х:'x',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'}
function key(s){
 const raw=s.toLowerCase().replace(/^(?:ka|ка)\+(?=\s|$)/,'kaplus').replace(/ё/g,'е').normalize('NFD').replace(/и\u0306/g,'й').replace(/\p{M}/gu,'').replace(/[^a-zа-я0-9]/g,'')
 return Object.hasOwn(aliases,raw)?aliases[raw]:raw.replace(/[а-я]/g,c=>letters[c]??c)
}
// A Cyrillic marking can be typed by sound (Н55Б30А) or shape (Н22А).
// Keep the usual spelling for makes and models. Alternatives only match codes.
function codeKeys(token){
 const t=token.toLowerCase(),keys=new Set([key(t)])
 if(/[а-я]/.test(t)&&!Object.hasOwn(aliases,t)){
  const phonetic={н:'n',в:'v',с:'s',х:'h',у:'u',й:'j',р:'r',ц:'c'}
  const latin=t.replace(/[а-я]/g,c=>phonetic[c]||letters[c]||c)
  keys.add(key(t.replaceAll('н','n')))
  keys.add(key(latin))
  keys.add(key(latin.replaceAll('v','b')))
  if(t.length>=3){
   // Common Russian spellings of VW and Nissan markings, e.g. СВВА, КР25ДЕ.
   keys.add(key(latin.replace(/^s/,'c').replace('v','w')))
   keys.add(key(latin.replace(/^([v]?)k(?:u)?(?=[grd])/,'$1q')))
   keys.add(key(latin.replace(/^kk/,'qq')))
   keys.add(key(latin.replace(/^sj/,'cj')))
   keys.add(key(latin.replace(/^zu/,'zy')))
  }
 }
 return [...keys].filter(Boolean)
}
function searchSpecs(q,brand){
 const years=new Set(),powers=new Set()
 let explicitYear=false
 // 508PS is also a Land Rover engine code. Require whitespace before PS.
 let text=q.toLowerCase().replace(/(^|\s)(\d{2,4})(?:\s*(?:л\.?\s*[сc]\.?|hp)|\s+ps)(?=\s|$)/gu,(_,space,n)=>{
  powers.add(+n)
  return space
 })
 text=text.replace(/(^|\s)((?:19|20)\d{2})(?:\s*(?:г\.?|года?|г\.?\s*в\.?))?(?=\s|$)/gu,(full,space,n)=>{
  if(n==='2008'&&(brand==='Peugeot'||/(?:peugeot|пежо)/i.test(q)||q.trim()===n))return full
  if(n==='2016'&&/(?:ka|ка)\+/i.test(q))return full
  if(full.trim()!==n)explicitYear=true
  years.add(+n)
  return space
 })
 return {text,year:[...years][0],explicitYear,hp:[...powers][0],invalid:years.size>1||powers.size>1}
}
const prefixes=new Map()
for(const [name,value] of Object.entries(aliases))for(let i=2;i<name.length;i++){
 const part=name.slice(0,i)
 if(!prefixes.has(part))prefixes.set(part,new Set())
 prefixes.get(part).add(value)
}
// Keep Audi S, RS and SUV model names distinct even when one is a suffix of another.
const audiSeries=/^(?:a[1-8]|s[1345678]|rs[34567]|r8|(?:s|rs)?q[2345678]|tt(?:s|rs)?)$/
// BMW X3, X3 M, iX3 and M3 are separate model families.
const bmwSeries=/^(?:[1-8]er|1erm|m[2-68]|x[1-7]|x[3456]m|xm|z[348]|z[34]m|i[3457]|ix[123]?)$/
// A sedan frame (JZX115) and its wagon counterpart (JZX115W) are distinct.
const toyotaSedan=/^j(?:zx|zs)\d{3}$/
// Ignore the standalone verb in search phrases, but never turn "купить" alone
// into the empty query that displays the whole catalog.
function withoutBuy(q=''){
 return q.replace(/(^|\s)купить(?=\s|$)/gi,'').trim()||q
}
function terms(q){
 return q.toLowerCase()
 .replace(/(\d[.,]\d{1,2})\s+[лl](?=\s|$)/gu,'$1')
 // The retired combined model is an alias for Axela, including old suggestions.
 .replace(/(^|\s)(?:mazda|мазда)[\s-]*(?=3(?:\s|\/|$)|axela|акс[еэ]лл?а)/gu,'$1mazda ')
 .replace(/(^|\s)3\s*\/?\s*(?:axela|акс[еэ]лл?а)(?=\s|$)/gu,'$1axela')
 // A legacy BMW listing encoded MINI twice. Keep old bookmarks searchable.
 .replace(/^bmw\s+mini\/mini\s+countryman\b/,'mini countryman')
 .replace(/(^|\s)бензинов(?:ый|ые|ого|ая|ое)(?=\s|$)/gu,'$1бензин')
 .replace(/(^|\s)дизельн(?:ый|ые|ого|ая|ое)(?=\s|$)/gu,'$1дизель')
 .replace(/(^|\s)(?:электрическ(?:ий|ие|ого|ая|ое)|электродвигатель|электродвигатели|электро|электромотор)(?=\s|$)/gu,'$1электричество')
 .replace(/(^|\s)([1-8])[- ]?(?:series|серия|серии)(?=\s|$)/gu,' $2er')
 .replace(/(^|\s)(?:х|икс|x)\s*([1-7])(?=\s|$)/gu,' x$2')
 .replace(/(^|\s)(x[3456]|z[34]|1er)\s+[mм](?=\s|$)/gu,' $2m')
 .replace(/(^|\s)(rs|рс|эрэс)\s*(?:q|ку)\s*([38])(?=\s|$)/gu,' rsq$3')
 .replace(/(^|\s)(?:sq|эску|эс\s*ку)\s*([578])(?=\s|$)/gu,' sq$2')
 .replace(/(^|\s)(?:rs|рс|эрэс)\s*([34567])(?=\s|$)/gu,' rs$2')
 .replace(/(^|\s)(?:ку|кью)\s*([2-8])(?=\s|$)/gu,' q$2')
 .replace(/(^|\s)(?:tt|тт)\s+(?:rs|рс)(?=\s|$)/gu,' ttrs')
 .replace(/(^|\s)(?:е|и|э)[ -]?трон(?=\s|$)/gu,' etron')
 .replace(/(^|\s)(?:полный\s+привод|4\s*[xх×]\s*4)(?=\s|$)/gu,' 4wd')
 .replace(/(^|\s)передний\s+привод(?=\s|$)/gu,' fwd')
 .replace(/(^|\s)задний\s+привод(?=\s|$)/gu,' rwd')
 .replace(/(евро|euro)\s+([3-6])(?=\s|$)/g,'$1$2').replace(/ё/g,'е').replace(/\b(?:engine)\b/g,' ').split(/\s+/).filter(t=>!['двс','двигатель','двигатели','мотор','моторы','контрактный'].includes(t)).map(t=>{
 // A displacement is a separate search term. Stripping the decimal point
 // would make "2.0" match the model code AJ20P3 on a 1.5-litre engine.
 const volume=t.match(/^(\d)[.,](\d{1,2})(?:л|l)?$/)
 if(volume)return [volume[1]+'.'+volume[2]]
 const k=key(t)
 const group=!k?[]:[k,...(!Object.hasOwn(aliases,t)&&prefixes.has(t)?prefixes.get(t):[])]
 if(/[а-я]/.test(t)&&!Object.hasOwn(aliases,t)){
  const other=codeKeys(t).filter(v=>v!==k)
  if(other.length)group.codes=other
 }
 return group
 }).filter(a=>a.length)
}
// A numeric model must match the vehicle family, never a character in
// a displacement, engine code or another model such as 323 or CX-30.
function mazdaQuery(words,make){
 if(make&&make!=='Mazda')return ''
 if(words.some(([w])=>w==='axela'))return 'Axela'
 const i=words.findIndex(([w],n)=>w==='3'&&(words[n-1]?.[0]==='mazda'||!n&&make==='Mazda'))
 return i>=0&&words[i+1]?.[0]!=='mps'?'3':''
}
function mazdaFamily(make,variant){
 if(make!=='Mazda')return ''
 const name=familyName(variant)
 return name==='3'||name==='Axela'?name:''
}
const gearTerms={'Вариатор':'CVT вариатор','АКПП':'АКПП автомат AT','МКПП':'МКПП механика MT','Робот':'РКПП робот AMT'}
// A generation belongs to the preceding model, never to a partial engine code
// or displacement. IX and X, for example, must not match each other.
const mitsubishiSeries={
 lancer:{6:['C6'],7:['CB'],8:['CK'],9:['IX','CS'],10:['X','Ralliart','Sportback']},
 evolution:{1:['I'],2:['II'],3:['III'],4:['IV'],5:['V'],6:['VI'],7:['VII'],8:['VIII'],9:['IX','Wagon'],10:['X']},
 pajero:{1:['L040'],2:['V30'],3:['V60'],4:['V80']},
 'pajero sport':{1:['K90'],2:['KH'],3:['KS']},
 outlander:{1:['I'],2:['XL'],3:['III'],4:['IV']},
 'space star':{1:['DG0'],2:['A03A','A05A']},
 l200:{1:['L020'],2:['K10'],3:['K70'],4:['IV','KB'],5:['V','KK']},
 colt:{2:['C1'],3:['C5'],4:['CA'],5:['CJ'],6:['Z30','CZC','Ralliart']}
}
const fordSeries={
 focus:{1:['DAW','ST DAW'],2:['DA3','ST DA3','CC'],3:['DYB','ST DYB','RS DYB'],4:['DEH','ST DEH']},
 fiesta:{5:['JH','ST JH'],6:['JA8','ST JA8'],7:['HJ','ST HJ']},
 mondeo:{2:['BAP'],3:['B4Y'],4:['BA7'],5:['CD391']},
 galaxy:{1:['WGR'],2:['WA6'],3:['III']},smax:{1:['WA6'],2:['II']},cmax:{1:['DM2'],2:['DXA']},
 kuga:{1:['I'],2:['II'],3:['III']},ka:{1:['RBT'],2:['RU8']},mustang:{5:['S197'],6:['S550']}
}
function fordGeneration(words){
 const roman=['','i','ii','iii','iv','v','vi','vii']
 for(let i=1;i<words.length;i++){
  const name=words[i-1][0],token=words[i][0].replace(/^mk/,'')
  const n=roman.indexOf(token)>0?roman.indexOf(token):token
  if(!Object.hasOwn(fordSeries,name)||!Object.hasOwn(fordSeries[name],n))continue
  const prefix=({cmax:'C-Max',smax:'S-Max'})[name]||name
  const models=fordSeries[name][n].map(suffix=>(prefix+' '+suffix).toLowerCase())
  models.push(prefix.toLowerCase()+' '+roman[Number(n)])
  if(name==='cmax'&&Number(n)===2)models.push('grand c-max dxa')
  return {index:i,models}
 }
}
function mitsubishiGeneration(words){
 const roman=['','i','ii','iii','iv','v','vi','vii','viii','ix','x']
 for(let i=1;i<words.length;i++){
  const token=words[i][0]
  const n=roman.indexOf(token)>0?roman.indexOf(token):token
  const pair=i>1?words[i-2][0]+' '+words[i-1][0]:''
  const name=Object.hasOwn(mitsubishiSeries,pair)?pair:words[i-1][0]
  if(!Object.hasOwn(mitsubishiSeries,name)||!Object.hasOwn(mitsubishiSeries[name],n))continue
  const family=name==='evolution'?'lancer evolution':name
  const models=mitsubishiSeries[name][n].map(gen=>family+' '+gen.toLowerCase())
  return {index:i,models}
 }
}
// Alternate numbers can depend on the fitment (e.g. 1CHW vs MHB on 6T40).
// Preserve composite numbers such as "AF17 TB" as well as their separate tokens.
function transmissionCodes(row,product){
 const aliases=row[3]||''
 const composite=(product?.aliases||[]).filter(n=>n.includes(' ')&&(' '+aliases+' ').includes(' '+n+' '))
 return [row[2],...aliases.split(' '),...composite].filter(Boolean)
}
function createSearch(rows, catalog=typeof window==='undefined'?{}:window){
 const specs=new Map()
 for(const [index,values] of (catalog.dvsSpecs||[]).entries()){
  if(!values)continue
  const offset=index-(catalog.dvsRows?.length||0)
  const row=offset<0?catalog.dvsRows[index]:catalog.dvsFitments[offset]
  specs.set(row,values)
 }
 // Exact titles can identify an individual gearbox or a multi-brand / Euro variant.
 // Free-text terms and filters must still match a single fitment.
 const gearIds=new Map()
 for(const p of catalog.kppProducts||[]){
  gearIds.set(p.id.toUpperCase(),p.url)
  if(p.sku)gearIds.set(p.sku.toUpperCase(),p.url)
 }
 const badge=/^арт(?:икул)?[.\s:№]+/i
 function articleFor(value){
  const text=value.trim().toUpperCase(),number=text.replace(badge,'')
  // An unlabelled gearbox code can still match multiple cross-references.
  return articles.get(number)||(text!==number||number.startsWith('KPP-')?gearIds.get(number):undefined)
 }
 const meta=new Map(),titles=new Map(),articles=new Map(),exclusions=new Set()
 for(const p of [...(catalog.dvsProducts||[]),...(catalog.kppProducts||[])]){
  meta.set(p.url,p)
  // A transmission SKU can also be the cross-reference of another gearbox.
  // Published numbers take precedence over a reactivated family member's internal id.
  if(p.kind && p.sku && p.sku!==p.code)articles.set(p.sku.toUpperCase(),p.url)
  if(!p.kind){
   if(p.id&&!articles.has(p.id.toUpperCase()))articles.set(p.id.toUpperCase(),p.url)
   if(p.sku)articles.set(p.sku.toUpperCase(),p.url)
  }
  for(const term of p.searchExclusions||[])exclusions.add(key(term))
  const title=p.searchTitle||p.displayName
  if(title&&(p.kind&&p.sku!==p.code||/ \/ |euro\s+\d\//i.test(title))){
   const id=key(title)
   if(!titles.has(id))titles.set(id,new Set())
   titles.get(id).add(p.url)
  }
 }

 // Index immutable catalog data incrementally. Never cache visitor input.
 const dictionary=new Map()
 const normalized=value=>{
  if(!dictionary.has(value))dictionary.set(value,key(value))
  return dictionary.get(value)
 }
 function compile(r){
  if(r[7]){
   const [brand,model,code,,,engine,drive,kind]=r
   const driveNames=drive==='4WD'?'4WD AWD 4x4 полный':r[9]==='FWD'?'2WD FWD передний':r[9]==='RWD'?'2WD RWD задний':'2WD'
   const names=transmissionCodes(r,meta.get(r[4])).map(normalized)
   const text=[brand,model,engine,driveNames,'КПП коробка передач',gearTerms[kind],names.some(n=>/^jf\d/.test(n))?'Jatco':''].map(normalized).concat(names).join(' ')
   return {r,code:names.join(' '),text,sku:'kpp'+key(code)}
  }
  // A shared page can have another make in its URL. Only match the URL as an article number.
  const slug=r[4]?.split('#')[0]
  const sku=slug?.endsWith('.html')?'dvs'+normalized(slug.slice(0,-5).replace(/^dvs-/,'')):''
  const {fuel,fuelCell,searchAliases=[],engineAliases=[],searchExclusions}=meta.get(slug)||{}
  const excluded=searchExclusions?.map(normalized)
  const text=[...r.slice(0,4),r[5]||'',...searchAliases,...engineAliases,fuelCell?'водород блок топливных элементов топливные элементы':fuel==='Электричество'?'электричество electric elektro':fuel==='Дизель'?'дизель diesel':fuel==='Бензин'?'бензин petrol':''].map(normalized).join(' ')+(sku?' dvs'+normalized(r[0]+r[2]):'')
  const volumes=[r[1],r[5]||r[3]||''].join(' ').replaceAll(',','.').match(/\b\d\.\d{1,2}(?!\d)/g)
  const series=r[0]==='Audi'?normalized(r[1].match(/^(?:RS Q[38]|TT RS|\S+)/)[0]):''
  const bmw=r[0]==='BMW'?normalized(r[1].replace(/ [EFGIU]\d{2}(?:\/[78])?$/,'')):''
  return {r,bmw,series,excluded,nonIce:fuel==='Электричество'||fuelCell,code:[r[2],...engineAliases].map(normalized).join(' '),text:volumes?text+' '+volumes.join(' '):text,sku}
 }
 const byBrand=new Map(),all=[]
 function prepare(deadline){
  while(all.length<rows.length){
   const a=compile(rows[all.length])
   all.push(a)
   if(!byBrand.has(a.r[0]))byBrand.set(a.r[0],[])
   byBrand.get(a.r[0]).push(a)
   if(deadline && all.length%100===0 && deadline.timeRemaining()<6){
    window.requestIdleCallback(prepare)
    return
   }
  }
 }
 if(typeof window!=='undefined'&&window.requestIdleCallback)window.requestIdleCallback(prepare)
 let last,found
 return (q='',brand='',model='',code='')=>{
 if(!q&&!brand&&!model&&!code)return rows
 q=withoutBuy(q)
 if(all.length<rows.length)prepare()
 const article=articleFor(q),byCode=articleFor(code)
 if((badge.test(q.trim())&&!article)||(badge.test(code.trim())&&!byCode))return []
 const {text,year,explicitYear,hp,invalid}=searchSpecs(q,brand)
 if(invalid)return []
 const words=terms(text),c=byCode?'':key(code),query=key(q)
 const alternatives=words.some(group=>group.codes)
 const special=year||hp||alternatives
 const trim=words.map(g=>g[0]).find(w=>/^(?:(?:[ms]|[xs]drive)?\d{2,3}l?i[s]?|(?:glc|c|e)\d{3}|activehybrid)$/.test(w))
 function matchesSpecs(a){
  // The catalog also has exact displacement aliases such as EcoBoost 1999.
  if(year&&!explicitYear&&!hp&&meta.get(a.r[4].split('#')[0])?.searchAliases?.includes(String(year)))return true
  const variants=specs.get(a.r)
  if(!variants)return false
  return variants.some(([from,to,power,version])=>
   (!year||year>=from&&year<=to)&&(!hp||hp===power)&&
   (!trim||!version||trim===version||trim.replace(/^[xs]drive/,'')===version))
 }
 // Full SKUs identify a single listing even when another SKU starts with the same characters.
 const exact=article?new Set([article]):titles.get(query)
 const mazda=!exact&&mazdaQuery(words,brand)
 const generation=!exact && (!brand||brand==='Mitsubishi') && mitsubishiGeneration(words)
 const ford=!exact && (!brand||brand==='Ford') && fordGeneration(words)
 const audi=!exact&&(!brand||brand==='Audi')&&words.some(group=>audiSeries.test(group[0]))
 const bmw=!exact&&(!brand||brand==='BMW')&&words.some(([t])=>bmwSeries.test(t))
 // A bare M5 can mean the model or the start of M54B30. Keep BMW M5
 // and searches within a selected make restricted to the vehicle family.
 const bareSeries=!brand&&!model&&!year&&!hp&&words.length===1&&(audi||bmw||query==='ka')
 const narrow=!special&&!trim&&!mazda&&!byCode&&!bmw&&!audi&&!exact&&!generation&&!ford&&last&&brand===last.brand&&model===last.model&&c.startsWith(last.c)&&last.words.every((group,i)=>words[i]?.every(w=>group.some(old=>w.startsWith(old))))
 const pool=narrow?found:brand?byBrand.get(brand)||[]:all
 found=pool.filter(a=>(!byCode||a.r[4].split('#')[0]===byCode)&&(!model||a.r[1]===model)&&a.code.includes(c)&&
   (!mazda||mazdaFamily(a.r[0],a.r[1])===mazda)&&
   (!(year||hp)||matchesSpecs(a))&&
   (!a.excluded || (!a.excluded.includes(c) && !words.some(group=>a.excluded.includes(group[0])))) &&
   (exact ? exact.has(a.r[4].split('#')[0]) : words.every((group,i)=>{
    if(bareSeries&&!a.r[7]&&a.code.includes(words[0][0]))return true
    if(bmw&&a.bmw&&bmwSeries.test(group[0]))return a.bmw===group[0]
    if(a.r[0]==='Toyota'&&toyotaSedan.test(group[0])&&/ J(?:ZX|ZS)\d{3}[GW]$/.test(a.r[1]))return false
    if(audi&&a.series&&audiSeries.test(group[0]))return a.series===group[0]
    if(ford&&ford.index===i&&a.r[0]==='Ford'&&!a.r[7]){
     const label=a.r[1].toLowerCase()
     return ford.models.some(m=>label===m||label.startsWith(m+' '))
    }
    if(generation&&generation.index===i&&a.r[0]==='Mitsubishi'&&!a.r[7]){
     const label=a.r[1].toLowerCase()
     return generation.models.some(m=>label===m||label.startsWith(m+' '))
    }
    if(group[0]==='ka'&&a.r[0]==='Ford')return a.r[1].startsWith('Ka ')
    if(group[0].includes('.'))return a.text.endsWith(' '+group[0])||a.text.includes(' '+group[0]+' ')
    if(group.codes?.some(w=>a.code.includes(w)))return true
    if(group[0]===trim&&specs.get(a.r)?.some(v=>v[3]===trim))return true
    return group.some(w=>a.text.includes(w)||a.sku.startsWith(w))
   })))
 // Adding a letter can turn an excluded code into a valid one (YD22DDT → YD22DDTi).
 last=special||trim||mazda||byCode||exact||generation||ford||audi||bmw||words.some(([t])=>t==='ka'||t.includes('.')||toyotaSedan.test(t))||exclusions.has(c)||words.some(group=>exclusions.has(group[0]))?null:{brand,model,c,words}
 // Keep the cache independent of the category word, which terms() strips.
 return (/(^|\s)двс(\s|$)/i.test(q)?found.filter(a=>!a.nonIce):found).map(a=>a.r)
 }
}
const labelMake=name=>name==='VW'?'Volkswagen':name
function transmissionTitle({kind,code},make,drive){
 return [kind,make,code,drive].filter(Boolean).join(' ')
}
function familyName(variant){
 const duplicate=variant.match(/^(\S+) \1$/)
 if(duplicate)return duplicate[1]
 if(/ (?:CC|GT|XT|TSI|XL)$/.test(variant))return variant
 return variant.replace(/ (?:[A-Z0-9]{1,6}(?:-FL\d?)?|J(?:ZX|ZS)\d{3}[GW]|Mk\d|W463a|E36\/7|B5-GP|VII-IX|NS-II|V-EV|G-Modell|---|[IVX]+ \([^)]+\))$/,'')
}
// Drop body/trim notes and chassis codes without changing the generation picker.
function cardModel(variant){
 const name=variant.replace(/ \([^)]+\)$/,'')
 if(/ (?:EX|VS)$/.test(name)||name==='Aero 8')return name
 if(name==='Golf VI R')return 'Golf R'
 return familyName(name).replace(/ (?:E36\/8|E140\/E150|[XY]EAM\d{2}X|2\.5)$/,'')
}
// The model list describes the entire product. Only the request and its links use the selected fitment.
function indexModels(entries,review=new Set()){
 const index=new Map()
 const gear=!!entries[0]?.[7]
 for(const [i,[make,variant,,,file]] of entries.entries()){
  const url=file.split('#')[0]
  if(!index.has(url))index.set(url,new Map())
  const makes=index.get(url)
  if(!makes.has(make))makes.set(make,new Set())
  const drive=gear&&entries[i][10]?' ('+entries[i][6]+')':''
  if(!review.has(i))makes.get(make).add(cardModel(variant)+drive)
 }
 const labels=new Map()
 for(const [url,makes] of index){
  const names=[...makes].filter(([,models])=>models.size).map(([make,models])=>
   (gear||makes.size>1?labelMake(make)+' ':'')+[...models].join(', ')
  )
  // Keep the make visible even when all candidate models still need verification.
  labels.set(url,names.length?names.join(' · '):[...makes.keys()].map(labelMake).join(' / ')+' · требуется проверка совместимости')
 }
 return labels
}
// Only format visible names. Search, request and structured data retain their source values.
const productTitle=name=>name.replace(/(\d) л(?=$|[\s,.)/])/g,'$1\u00a0л')
function engineTitle(item,code=item.code){
 if(item.fuelCell||item.fuel==='Электричество')return productTitle(item.displayName||'Электродвигатель '+code)
 return 'ДВС '+code
}
// Render the same links in the initial HTML and after the picker is bound.
function pickerOrder(names){
 const popular=['Nissan','Toyota','Ford','Opel','Kia','BMW'].filter(v=>names.includes(v))
 return [...popular,...names.filter(v=>!popular.includes(v)).sort((a,b)=>labelMake(a).localeCompare(labelMake(b),'en'))]
}
// Keep units with the number in narrow columns. The search index keeps the source notation.
function engineSpec(value) {
  return value.replace(/(\d+)[.,](\d+)\s*(?:L\b|л(?![а-я.]))/gi, '$1,$2\u00a0л')
    .replace(/(\d)\s*л\.\s*с\./gi, '$1\u00a0л.с.')
    .replace(/(\d)\s+кВт/g, '$1\u00a0кВт')
}
// Compare complete make + model/generation labels, never substrings or family names.
function sharedModels(items){
 return items[0].models.filter(model=>items.every(item=>item.models.includes(model)))
}
function sameSpec(key,items){
 if(['photo','price','sku'].includes(key))return false
 const normalize=value=>String(value??'').trim().replace(/\s+/g,' ')
 const values=items.map(item=>{
  const value=item[key]
  if(key==='models')return JSON.stringify(value.map(normalize).sort())
  if(key==='volume'&&value)return normalize(engineSpec(value)).replace(/(\d)[.,](\d)/g,'$1,$2').replace(/л\.\s*с\./gi,'л.с.')
  if(key==='drive'&&value)return JSON.stringify(value.split(',').map(normalize).sort())
  return normalize(value)||'По запросу'
 })
 return values.every(value=>value===values[0])
}
function markingRank(name,codes){
 const k=key(name)
 let rank=3
 for(const c of codes)rank=Math.min(rank,k===c?0:k.startsWith(c)?1:k.includes(c)?2:3)
 return rank
}
// Preserve the original relevance order within each group, before pagination.
function prioritizeOffers(items,mode,hasPhoto,query=''){
 const codes=codeKeys(withoutBuy(query).replace(/^(?:двс|двигатель|двигатели|моторы?|engine|кпп|акпп|мкпп|ркпп|вариатор|робот)\s+/i,''))
 const offers=[],available=[],rest=[],markings=[],ranks=new Map()
 for(const item of items){
  const ready=item.status==='В наличии'&&!item.reference
  const offer=ready&&item.price>0&&hasPhoto(item)
  // Rank exact markings, prefixes and other fragments ahead of chassis matches.
  // Keep the previous order for equal ranks, including multiple copies of a unit.
  if(codes.length){
   let rank=3
   const names=item.kind?new Set(item.compareRows.flatMap(row=>transmissionCodes(row,item))):
    [item.code||item[2],...item.engineAliases||[]]
   for(const name of names)if(name)rank=Math.min(rank,markingRank(name,codes))
   if(rank<3){
    ranks.set(item,rank)
    if(!offer)markings.push(item)
   }
  }
  if(offer)offers.push(item)
  else if(ready&&mode==='available')available.push(item)
  else rest.push(item)
 }
 const rank=item=>ranks.get(item)??3
 const compare=(a,b)=>rank(a)-rank(b)
 if(ranks.size)for(const group of [offers,available,rest,markings])group.sort(compare)
 return {offers,others:available.concat(rest),markings,reserve:rank(markings[0])<rank(offers[0])}
}
if(typeof module!=='undefined')module.exports=Object.assign(createSearch,{indexModels,productTitle,transmissionTitle,engineTitle,key,terms,withoutBuy,labelMake,familyName,mazdaFamily,mazdaQuery,pickerOrder,engineSpec,sharedModels,sameSpec,prioritizeOffers})
else {
const $=id=>document.getElementById(id),q=$('filterSearch'),hero=$('heroSearchInput')||q,brand=$('filterBrand'),model=$('filterModel')
const kind=$('gearType'),engine=$('gearEngine'),drive=$('gearDrive')
const gearRows=window.kppRows||[],rows=kind?gearRows:window.dvsRows
const stock=kind?[]:window.dvsStock
const products=new Map((window.dvsProducts||[]).map(p=>[p.url,p]))
const gearProducts=new Map((window.kppProducts||[]).map(p=>[p.url,p]))
const engineRadio=$('productEngine'),gearRadio=$('productGear')
const productKind={
 get value(){return kind||gearRadio.checked?'gear':'engine'},
 set value(v){gearRadio.checked=!!kind||v==='gear';engineRadio.checked=!gearRadio.checked}
}
const gearCodes=new Set([...gearProducts.values()].flatMap(p=>[p.code,p.id,...p.aliases||[]]).map(key))
const motorCodes=new Set([...(window.dvsRows||[]),...(window.dvsFitments||[])].map(r=>key(r[2])))
function detectProduct(text){
 if(kind)return 'gear'
 const query=withoutBuy(text)
 if(!query)return ''
 if(requestsTransmission(query))return 'gear'
 if(/(^|\s)(?:двс|двигатель|двигатели|моторы?|engine|dvs-\S+)(?=\s|$)/i.test(query))return 'engine'
 const tokens=[key(query),...query.split(/\s+/).flatMap(codeKeys)]
 // Short gearbox codes can also denote a chassis, e.g. Passat B6.
 if(gearCodes.has(tokens[0])||tokens.some(t=>t.length>=4&&gearCodes.has(t)))return 'gear'
 if(tokens.some(t=>motorCodes.has(t)))return 'engine'
 // A compatible engine (MR20DE) in a gearbox row is not a gearbox code.
 // Keep the selected catalog for fragments shared by both types of unit.
 for(const t of new Set(tokens)){
  if(t.length<2)continue
  if(productKind.value==='gear'){
   if(lookup(query,'','',t).length&&!gearLookup(query,'','',t).length)return 'engine'
  }else{
   const boxes=gearLookup(query,'','',t)
   if(!boxes.length)continue
   const motors=lookup(query)
   if(!motors.length)return 'gear'
   // A prefix like A4A can span two words in "A4 allroad". Prefer the
   // marking, but keep real model, chassis and engine codes such as RS5 or U25.
   if(t!==tokens[0]||/\s/.test(query)||!/[a-z]/.test(t)||lookup(query,'','',t).length)continue
   if(motors.some(r=>[r[0],r[1]].some(v=>v.split(/[\s/-]+/).some(w=>key(w).startsWith(t)))))continue
   if(t.length>=3||boxes.some(r=>transmissionCodes(r,gearProducts.get(r[4])).some(name=>key(name).startsWith(t))))return 'gear'
  }
 }
 return ''
}
const extra=kind?[]:window.dvsFitments,productRows=new Set(extra)
const currentMake=$('dvsGrid').dataset.make||''
const allRows=rows.concat(extra)
const filterRows=allRows.filter(r=>!currentMake||r[0]===currentMake)
const lookup=createSearch(filterRows)
const gearLookup=kind?lookup:createSearch(gearRows.filter(r=>!currentMake||r[0]===currentMake))
const generation=$('generation'),sort=$('sortDvs'),makeLinks=$('makeLinks')
const makesOf=rows=>[...new Set(rows.map(r=>r[0]))].sort((a,b)=>labelMake(a).localeCompare(labelMake(b),'en'))
const makeNames=makesOf(allRows),gearMakes=makesOf(gearRows)
const prefix=$('dvsGrid').dataset.prefix||''
const makeHref=name=>(productKind.value==='gear'?$('dvsGrid').dataset.kppPrefix:prefix)+'marka-'+name.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.html'
const originalTitle=document.title
const landing=folder=>(folder||'./')+(location.protocol==='file:'?'index.html':'')
const catalogHref=()=>landing(productKind.value==='gear'?$('dvsGrid').dataset.kppPrefix:prefix)+'#catalog'
const guidePage=prefix.startsWith('../')
const families=new Map()
const reviewIndexes=new Set(window.dvsReviewRows)
const reviewRows=new Set([...reviewIndexes].map(i=>allRows[i]))
const engineModels=kind?null:indexModels(allRows,reviewIndexes)
const gearModels=indexModels(gearRows)
for(const [make,variant] of filterRows.concat(kind?[]:gearRows.filter(r=>!currentMake||currentMake===r[0]))){
 if(!families.has(make))families.set(make,new Map())
 const models=families.get(make)
 const family=familyName(variant)
 if(!models.has(family))models.set(family,new Set())
 models.get(family).add(variant)
}
const vehicle=window.vehicleSearch?.createVehicleSearch({
 index:window.vehicleIndex, engines:allRows, gears:gearRows, families, currentMake,
 gearOnly:!!kind, key, terms, withoutBuy, labelMake, mazdaQuery
})
const displayVehicles=window.vehicleSearch?.bindVehicleResults({
 root:$('vehicleResults'),base:prefix&&!guidePage?'':'../',gearOnly:!!kind,
 onChoose(car){q.value=hero.value='';select(car.make,car.model)}
})
const allMakes=vehicle?[...families.keys()]:makeNames
const allModels=vehicle?[...vehicle.makesFor.keys()]:filterRows.map(r=>r[1])
function variants(make,name){return families.get(make)?.get(name)}
function matches(make,name,gen){
 return r=>{
  if(gen&&r[1]!==gen)return false
  if(!name)return true
  const linked=vehicle?.includes(r,name)
  if(linked!==undefined)return linked
  const set=variants(make||r[0],name)
  return set?set.has(r[1]):r[1]===name
 }
}
function rawMatches(text,make,name,c){
 text=withoutBuy(text)
 const combustionOnly=!kind&&/(^|\s)двс(\s|$)/i.test(text)
 const engineIntent=combustionOnly||/^(двигатели|двигатель|моторы?|engine)$/i.test(text)
 if(!kind&&productKind.value==='gear'&&engineIntent)return []
 if(text?.trim()&&!terms(text).length&&!c?.trim()){
  if(kind||!/(^|\s)(двс|двигатели|двигатель|моторы?|engine)(\s|$)/i.test(text))return []
  if(!combustionOnly)text=''
 }
 const match=matches(make,name,generation.value)
 if(productKind.value==='engine')return lookup(text,make,'',c).filter(match)
 const gears=gearLookup(text,make,'',c).filter(match)
 if(!kind)return gears
 return gears.filter(r=>(!kind.value||r[7]===kind.value)&&(!engine.value||r[5]===engine.value)&&(!drive.value||r[6]===drive.value))
}
window.lookupDvs=rawMatches
function cardsPerPage(){
 return window.innerWidth<930?2:12
}
let pageSize=cardsPerPage()
let list=[],page=0
const byModel=(a,b)=>a.localeCompare(b,'ru',{numeric:true})
function options(el,arr,title){
 el.replaceChildren(new Option(title,''))
 for(const n of [...new Set(arr)].sort(byModel))el.add(new Option(n,n))
}
let renderedMake
function models(){
 if(renderedMake===brand.value)return
 renderedMake=brand.value
 const group=families.get(brand.value)
 options(model,group?[...group.keys()]:allModels,'Все модели')
}
function brandsFor(name,make){
 if(!vehicle)return
 const available=vehicle.makesFor.get(name)
 options(brand,available?[...available]:allMakes,'Все марки')
 brand.value=make
}
function generations(){
 const set=variants(brand.value,model.value)
 const values=set?[...set].filter(v=>v!==model.value&&v!==model.value+' '+model.value&&!v.endsWith(' ---')):[]
 options(generation,values,'Все поколения')
 $('generationField').hidden=!values.length
}
function engineOptions(){
 if(!kind)return
 const old=engine.value
 const compatible=filterRows.filter(matches(brand.value,model.value,generation.value))
   .filter(r=>(!brand.value||r[0]===brand.value)&&(!kind.value||r[7]===kind.value)&&(!drive.value||r[6]===drive.value))
 const codes=compatible.map(r=>r[5])
 options(engine,codes,'Все двигатели')
 engine.value=codes.includes(old)?old:''
}
function link(text,href,action){
 const a=document.createElement('a')
 a.textContent=text
 return bindLink(a,href,action)
}
function bindLink(a,href,action){
 a.href=href
 if(action)a.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
  e.preventDefault()
  action()
 }
 return a
}
function select(make,name='',gen=''){
 if(currentMake&&make!==currentMake){
  location.assign(make?makeHref(make)+'#catalog':catalogHref())
  return
 }
 brandsFor(name,make)
 brand.value=make
 models()
 model.value=name
 generations()
 generation.value=gen
 engineOptions()
 renderPicker()
 search('push')
}
const backToMakes=$('backToMakes')
let renderedKind,pickerMake,activeChoice
const choices=new Map()
const toggleMakes=$('toggleMakes')
function expandMakes(expanded){
 toggleMakes.setAttribute('aria-expanded',String(expanded))
 toggleMakes.textContent=expanded?'Свернуть марки':'Все марки ('+(choices.size-1)+')'
}
if(toggleMakes)toggleMakes.onclick=()=>{
 const expand=toggleMakes.getAttribute('aria-expanded')!=='true'
 expandMakes(expand)
 if(expand)makeLinks.children[makeLinks.hasAttribute('data-search')?0:6]?.focus()
 else toggleMakes.scrollIntoView({block:'nearest',behavior:'instant'})
}
function updateMakeList(){
 if(!toggleMakes)return
 const typing=!!q.value.trim()
 if(makeLinks.hasAttribute('data-search')!==typing){
  makeLinks.toggleAttribute('data-search',typing)
  expandMakes(false)
 }
}
function chooseMake(make){
 select(make)
 // A choice near the end of a long list can leave the first models above the header.
 const picker=makeLinks.parentElement
 if(!make||!picker)return
 const top=picker.getBoundingClientRect().top
 if(top<(document.querySelector('header')?.getBoundingClientRect().bottom||0)||top>window.innerHeight/2)
  picker.scrollIntoView({block:'start',behavior:'instant'})
}
function quickModels(make,gear){
 // Use the same fitments as the results, independent of the query or
 // generation. A make found only in the guide still offers its model list.
 const rows=(gear?gearRows:filterRows).filter(row=>row[0]===make)
 const names=[...families.get(make).keys()].sort(byModel)
 return rows.length?names.filter(name=>rows.some(matches(make,name,''))):names
}
function modelHref(make,name,gear){
 const params=new URLSearchParams()
 if(!currentMake)params.set('make',make)
 if(name)params.set('model',name)
 if(gear&&!kind)params.set('product','gear')
 return location.pathname+(params.size?'?'+params:'')+'#catalog'
}
// Rebuild only when changing level, make or product. Selecting another
// model keeps the same controls and keyboard focus.
function renderChoices(make,name,gear,names,catalog){
 const changed=pickerMake!==make||renderedKind!==productKind.value
 const previous=pickerMake
 const hadFocus=changed&&(document.activeElement===backToMakes||makeLinks.contains(document.activeElement))
 if(changed){
  pickerMake=make
  renderedKind=productKind.value
  const heading=make?'Модели '+labelMake(make):'Марки автомобилей'
  $('makeHeading').hidden=!!make
  backToMakes.hidden=!make
  bindLink(backToMakes,catalog,()=>select(''))
  $('modelHeading').textContent=make?heading:''
  $('modelHeading').className=make?'hidden sm:flex':'hidden'
  document.querySelector('.make-picker').setAttribute('aria-label',heading)
  // Keep the most popular makes first and the dropdown alphabetical.
  const values=make?quickModels(make,gear):pickerOrder(names)
  choices.clear()
  for(const value of ['',...values]){
   const a=make
    ?link(value||'Все модели',modelHref(make,value,gear),()=>select(make,value))
    :link(value?labelMake(value):'Все марки',value?makeHref(value):catalog,()=>chooseMake(value))
   a.dataset[make?'model':'make']=value
   choices.set(value,a)
  }
  makeLinks.replaceChildren(...choices.values())
  if(toggleMakes){
   toggleMakes.hidden=!!make||choices.size<=6
   expandMakes(!make&&hadFocus&&choices.has(previous)&&values.indexOf(previous)>=5)
  }
  activeChoice=null
 }
 const next=choices.get(make?name:'')
 if(activeChoice!==next){
  activeChoice?.removeAttribute('aria-current')
  activeChoice=next
  next?.setAttribute('aria-current','true')
  const target=hadFocus&&!make?(choices.get(previous)||next):next
  if(hadFocus)target?.focus({preventScroll:!!make})
 }
}
function renderPicker(){
 const make=brand.value,name=model.value,gen=generation.value,gear=productKind.value==='gear'
 const catalog=catalogHref(),names=gear?gearMakes:makeNames
 renderChoices(make,name,gear,names,catalog)
 window.homeCatalog?.sync?.()
 const chips=$('activeSelection'),trail=$('catalogTrail')
 chips.replaceChildren()
 trail.replaceChildren()
 const chip=(text,type,action)=>{
  const b=document.createElement('button')
  b.type='button'
  b.dataset[type]=''
  b.textContent=text+'  ×'
  b.setAttribute('aria-label','Снять фильтр '+text)
  b.onclick=action
  chips.append(b)
 }
 if(!prefix||make||name){
  const label=gear?'Каталог КПП':'Каталог ДВС'
  trail.append(link('Главная',landing(prefix&&!guidePage?'':'../')),' / ',make||name?link(label,catalog,()=>select('')):label)
  if(make)trail.append(' / ',name?link(labelMake(make),names.includes(make)?makeHref(make):landing(prefix)+'?make='+encodeURIComponent(make)+(gear?'&product=gear':'')+'#catalog',()=>select(make)):labelMake(make))
  if(name)trail.append(' / ',gen||name)
 }
 if(make)chip('Марка: '+labelMake(make),'clearMake',()=>select(''))
 if(name)chip('Модель: '+name,'clearModel',()=>select(make))
 if(gen)chip('Поколение: '+gen.slice(name.length).trim(),'clearGeneration',()=>select(make,name))
 if(kind)for(const [el,label,id] of [[kind,'Тип КПП','clearKind'],[engine,'Двигатель','clearEngine'],[drive,'Привод','clearDrive']]){
  if(el.value)chip(label+': '+el.value,id,()=>{el.value='';el.onchange()})
 }
}
function appendCard(grid,card,r){
 const tile=card.firstElementChild
 if(tile){
  tile.dataset.sku=r.sku||r.id
  comparison?.pick(tile,r)
  // Keep the fitment warning visible when a possible match needs review.
  if(r.reviewSelection)tile.querySelector('.motor-info').open=true
 }
 const url=r.url||r[4]
 const models=(r.kind?gearModels:engineModels).get(url.split('#')[0])
 card.querySelector('.motor-models').textContent=r.reviewSelection
  ?r.reviewSelection+' · Проверьте совместимость по VIN или номеру кузова'
  :models||'Модели уточняются'
 grid.append(card)
}
// Instantiate templates in the live document so controls belong to the page
// from the start, including when a stock photo and summary are combined.
function cardContent(template){
 return document.importNode(template.content,true)
}
// Share the exact product and fitment destination between tiles and suggestions.
function productHref(href,r){
 const context=r.context
 if(!context?.selection||!(context.generation||r.familySelection))return href
 const url=new URL(href,location.href)
 url.searchParams.set('fit',context.selection)
 if(r.reviewSelection)url.hash='fit-title'
 if(r.kind&&context.variant)url.searchParams.set('version',context.variant)
 return url.href
}
function cardDetail(item){return window.homeCardData?.[item.id]}
function priceLabel(item){return item.price>0?item.price.toLocaleString('ru')+' ₽':'Цена по запросу'}
// The homepage uses compact metadata and the common card templates. Other
// catalog surfaces retain their existing scoped templates.
function showPhoto(card,photo,productPrefix){
 if(!photo)return
 const [webp,avif,width,height,alt,thumb]=photo
 const root=productPrefix&&!productPrefix.startsWith('../')?'':'../'
 const picture=document.createElement('picture')
 if(avif){
  const source=document.createElement('source')
  source.type='image/avif';source.srcset=root+avif
  picture.append(source)
 }
 const img=document.createElement('img')
 Object.assign(img,{width,height,loading:'lazy',alt,src:root+webp})
 if(thumb)img.setAttribute('data-thumb','')
 picture.append(img)
 card.querySelector('.motor-photo').replaceChildren(picture)
}
function offerHint(item){
 const template=$('item-'+item.id)
 if(!template&&cardDetail(item)?.photo){
  const d=cardDetail(item),[webp,,,,,thumb]=d.photo
  const p=item.kind?deck.dataset.kppPrefix:deck.dataset.prefix
  const root=p&&!p.startsWith('../')?'':'../'
  return {href:productHref(p+item.url,item),photo:root+(thumb?webp.replace('assets/','assets/thumbs/'):webp),
   title:item.kind?item.code+' '+d.drive:item.code,make:item.kind?d.make+' · '+item.kind:d.specs[0],
   mileage:item.mileage,price:priceLabel(item),status:item.status}
 }
 const card=template.content
 const image=card.querySelector('.motor-photo img')
 const src=image.getAttribute('src')
 const summary=card.querySelector('[data-summary]')?.dataset.summary
 const make=summary?JSON.parse(summary)[0]:card.querySelector('.make').textContent
 return {
  href:productHref(card.querySelector('h3 a').getAttribute('href'),item),
  photo:image.hasAttribute('data-thumb')?src.replace('assets/','assets/thumbs/'):src,
  title:item.kind?item.code+' '+card.querySelector('.gear-drive').textContent:item.code,
  make:item.kind?make+' · '+item.kind:make,
  mileage:item.mileage,price:card.querySelector('strong').textContent,status:item.status
 }
}
function bindRequest(card,r,subject){
 const button=card.querySelector('button')
 const context=r.context||{}
 button.onclick=()=>openCallbackModal(subject,context,'catalog')
 if(context.selection)for(const link of card.querySelectorAll?.('a[href]')||[]){
  link.href=productHref(link.href,r)
 }
}
function renderCards(grid,index,cards=list.slice(index*pageSize,(index+1)*pageSize)){
 for(const r of cards){
 if(r.kind){
  // A gearbox may have photos before stock is confirmed. Never reuse another variant's offer.
  const template=!r.reference&&$('item-'+r.id)
  const card=cardContent(template||$('kppCard'))
  const detail=!template&&!r.reference&&cardDetail(r)
  if(detail){
   const p=deck.dataset.kppPrefix,find=selector=>card.querySelector(selector),href=p+r.url
   find('h3 a').href=find('.motor-photo').href=find('.more').href=href
   find('h3 a').textContent=productTitle(r.displayName)
   find('.motor-id').textContent='Арт. '+r.sku
   find('.make').textContent=detail.make
   find('.gear-type').textContent=r.summarySpec
   find('.gear-drive').textContent=detail.drive
   find('.gear-origin').textContent=r.origin||'По запросу'
   find('.gear-mileage').textContent=r.mileage||'По запросу'
   find('.motor-state').textContent=r.status
   if(r.status==='В наличии')find('.motor-state').classList.add('ready')
   find('.motor-location').textContent=detail.warehouse||'Склад уточняется'
   find('strong').textContent=priceLabel(r)
   showPhoto(card,detail.photo,p)
  }
  if((!template&&!detail)||!r.hasOffer){
   const href=deck.dataset.kppPrefix+r.url+(r.reference?'#fit-title':'')
   const find=selector=>card.querySelector(selector)
   find('h3 a').href=find('.motor-photo').href=find('.more').href=href
   const make=[...r.makes].map(labelMake).join(' / ')
   find('h3 a').textContent=transmissionTitle(r,make,r.drives.size===1?[...r.drives][0]:'')
   find('.motor-id').textContent='Арт. '+r.sku
   find('.make').textContent=make
   find('.gear-type').textContent=r.summarySpec
   find('.gear-drive').textContent=[...r.drives].join(', ')
   find('.gear-origin').textContent=r.origin||'По запросу'
   find('strong').textContent=r.price>0?r.price.toLocaleString('ru')+' ₽':'Цена по запросу'
   find('button').dataset.item=[r.code,[...r.makes].join(', '),[...r.models].join(', '),[...r.engines].join(', '),[...r.drives].join(', ')].join(' · ')
  }
  bindRequest(card,r,'Запрос КПП '+r.code+(r.sku!==r.code?' ('+r.sku+')':''))
  appendCard(grid,card,r)
  continue
 }
 const sku=r.sku||r.id
 const template=$('item-'+r.id)
 let card=cardContent(template||$('dvsCard'))
 const summary=template&&card.querySelector('[data-summary]')?.dataset
 if(summary?.summary){
  const tile=cardContent($('dvsCard'))
  const [make,volume,origin,compression]=JSON.parse(summary.summary)
  const specs=[volume,r.mileage,origin,compression]
  const href=card.querySelector('.motor-photo').getAttribute('href')
  for(const key of ['.motor-state','.motor-photo','h3','.motor-location','strong']){
   tile.querySelector(key).replaceWith(card.querySelector(key))
  }
  tile.querySelector('.more').href=href
  tile.querySelector('.motor-id').textContent='Арт. '+sku
  tile.querySelector('.make').textContent=make||''
  tile.querySelectorAll('.motor-specs dd').forEach((el,i)=>el.textContent=specs[i]||'По запросу')
  const button=tile.querySelector('button')
  button.dataset.item=summary.item
  button.textContent=r.price>0?'Запросить двигатель':'Запросить цену'
  card=tile
 }
 const detail=!template&&cardDetail(r)
 const compact=r.tile||detail?.specs
 if(compact){
  const href=grid.dataset.prefix+r.url
  const pick=selector=>card.querySelector(selector)
  pick('h3 a').href=pick('.motor-photo').href=pick('.more').href=href
  pick('h3 a').textContent=engineTitle(r,r.code||r[2])
  pick('.motor-id').textContent='Арт. '+sku
  pick('.motor-state').textContent=r.status
  if(r.status==='В наличии')pick('.motor-state').classList.add('ready')
  const [make,volume,origin,compression,warehouse]=compact
  pick('.make').textContent=make
  pick('.motor-location').textContent=warehouse||'Склад уточняется'
  pick('strong').textContent=r.price>0?r.price.toLocaleString('ru')+' ₽':'Цена по запросу'
  for(const [name,value] of Object.entries({volume,mileage:r.mileage,origin,compression}))pick('.'+name).textContent=value||'По запросу'
  pick('button').textContent=r.price>0?'Запросить двигатель':'Запросить цену'
  showPhoto(card,detail?.photo,grid.dataset.prefix)
 }
 if(!template&&!compact){
 const href=grid.dataset.prefix+r.url,title=card.querySelector('h3 a')
 title.href=card.querySelector('.motor-photo').href=card.querySelector('.more').href=href
 card.querySelector('.motor-state').textContent=r.status
 card.querySelector('.motor-id').textContent='Арт. '+sku
 title.textContent=engineTitle(r,r[2])
 card.querySelector('.make').textContent=[...r.makes].map(labelMake).join(' / ')
 card.querySelector('.volume').textContent=r.summarySpec||[...r.specs].join(' · ')||'По запросу'
 }
 const volume=card.querySelector('.volume')
 if(volume?.textContent)volume.textContent=engineSpec(volume.textContent)
 // Apply the same rules to reference, compact and photo tiles.
 const engine=r
 if(engine.fuel==='Электричество'||engine.fuelCell){
  card.querySelector('.volume').previousElementSibling.textContent=engine.fuelCell?'Узел':'Тип двигателя'
  card.querySelector('.compression')?.parentElement.remove()
 }
 const family=r.fuelCell?'Запрос блока топливных элементов':r.fuel==='Электричество'?'Запрос электродвигателя':'Запрос ДВС'
 bindRequest(card,r,family+' '+(r.code||r[2])+' ('+sku+')')
 appendCard(grid,card,r)}
}
function draw(){
 clearSlide()
 deck.removeAttribute?.('data-initial')
 deck.replaceChildren()
 renderCards(deck,page)
 updateControls()
}
function updateControls(){
 comparison?.refresh()
 const grid=deck
 $('catalogCount').textContent=list.length.toLocaleString('ru')
 $('missAction').hidden=!!list.length
 if(!list.length)grid.textContent=vehicle&&!$('vehicleResults').hidden?'Для этой модели пока нет товаров в каталоге. Уточните модификацию для запроса по VIN.':q.value.trim()&&!terms(q.value).length?'Введите марку, модель или маркировку агрегата.':'Совпадений нет. Измените запрос или сбросьте фильтры.'
 $('prevDvs').disabled=!page;$('nextDvs').disabled=(page+1)*pageSize>=list.length
 $('dvsPage').textContent=list.length?(page+1)+' / '+Math.ceil(list.length/pageSize):''
}
function requestsTransmission(requested){
 return /(^|\s)(?:кпп|акпп|мкпп|ркпп|вариатор|робот|cvt|dsg|jf-?\d+[a-z]*)(?=\s|$)/i.test(requested)
}
const catalogLinks=document.querySelectorAll?.('.store-catalog > a')
function updateHeading(){
 const gear=productKind.value==='gear'
 if(!guidePage)catalogLinks?.forEach((link,i)=>{
  if(i===Number(gear))link.setAttribute('aria-current','true')
  else link.removeAttribute('aria-current')
 })
 const title=[labelMake(brand.value),generation.value||model.value].filter(Boolean).join(' ')
 const heading=document.querySelector('#catalog h1, #catalog h2')
 const category=gear?'КПП':'Двигатели'
 heading.textContent=title?category+' '+title:gear?'Каталог КПП':guidePage?'Поиск по автомобилю':'Каталог двигателей'
 deck.setAttribute('aria-label',gear?'Коробки передач':'Двигатели')
 $('resetDvs').hidden=!Object.entries(fields).some(([k,field])=>k!=='product'&&!(k==='make'&&currentMake)&&field.value)&&!(gear&&!kind)
 if(!prefix)document.title=title?heading.textContent+' | Agregatka':originalTitle
 const cross=$('openGearCatalog')
 if(cross){
  cross.hidden=!gear
  const params=new URLSearchParams()
  const sameMake=gearRows.filter(r=>r[0]===brand.value)
  const sameModel=sameMake.filter(matches(brand.value,model.value,generation.value))
  if(sameMake.length)params.set('make',brand.value)
  if(sameModel.length&&model.value)params.set('model',model.value)
  if(sameModel.length&&generation.value)params.set('gen',generation.value)
  const query=[!sameMake.length&&brand.value,!sameModel.length&&(generation.value||model.value),q.value].filter(Boolean).join(' ').trim()
  if(query&&!window.privateTerm?.(query))params.set('q',query)
  cross.href=landing(deck.dataset.kppPrefix)+(params.toString()?'?'+params:'')+'#catalog'
 }
}
function groupCards(rows,restoring=false){
 const results=new Map()
 const direct=new Set()
 const selected=new Map()
 for(const r of rows){
  const key=r[4].split('#')[0]
  if(!selected.has(key))selected.set(key,[])
  selected.get(key).push(r)
 }
 for(const r of rows){
 if(r[7]){
  const p=gearProducts.get(r[4])
  if(!results.has(p.url))results.set(p.url,{...p,hasOffer:false,models:new Set(),makes:new Set(),engines:new Set(),drives:new Set()})
  const hit=results.get(p.url)
  hit.hasOffer ||= r[8]
  hit.makes.add(r[0]);hit.models.add(r[1]);hit.engines.add(r[5]);hit.drives.add(r[6])
  continue
 }
 if(productRows.has(r)){direct.add(r[4]);continue}
 const file=r[4].split('#')[0]
 if(!results.has(file))results.set(file,Object.assign([...r],products.get(file),{makes:new Set(),specs:new Set()}))
 const hit=results.get(file)
 hit.makes.add(r[0]);if(r[3])hit.specs.add(r[3])
 }
 for(const [file,row] of results){
  if(row.kind&&!row.hasOffer&&gearProducts.get(file).hasOffer){
   Object.assign(row,{reference:true,status:'Уточнить наличие',price:null,mileage:'',origin:''})
  }
  if(!row.kind&&direct.has(file))results.delete(file)
 }
 const raw=withoutBuy(q.value).trim().toLowerCase()
 const generic=!terms(raw).length || /^(бензин|бензиновый|дизель|дизельный|электро|электричество|электрический|petrol|diesel|electric)$/.test(raw)
 return stock.filter(e=>direct.has(e.url)).map(e=>({...e})).concat([...results.values()]).map(item=>{
  const variants=selected.get(item.url||item[4])||[]
  const specific=variants.filter(r=>item.kind ? !item.hasOffer||r[8] : direct.has(item.url) ? productRows.has(r) : true)
  const make=brand.value||currentMake
  const filterActive=!!(model.value||generation.value||engine?.value||drive?.value||q.value.trim())
  // No raw visitor input is sent. Keep only the matching catalog values.
  const context={sku:item.sku||item.id}
  const labels=[...new Set(specific.map(r=>[labelMake(r[0]),r[1]].join(' ')))]
  const broad=!model.value&&!generation.value&&!engine?.value&&!drive?.value&&(
    generic ||
    [item.code,item.id,item.sku].some(code=>code?.toLowerCase()===raw))
  if(!restoring && filterActive && !broad && labels.length){
   const one=labels.length===1
   // A family link is safe only when every matched row belongs to that
   // family. Never pass the customer's text or guess a generation.
   const family=mazdaFamily(specific[0][0],specific[0][1])
   if(!one&&family&&specific.every(r=>mazdaFamily(r[0],r[1])===family))item.familySelection='Mazda '+family
   const target=one?labels[0]:item.familySelection||(model.value?[labelMake(make||''),model.value].filter(Boolean).join(' '):'')
   context.selection=target || (labels.length<=4?labels.join(' / '):'')
   if(!one&&context.selection&&!target)context.selection+=' (уточнить исполнение)'
   if(one)context.generation=specific[0][1].slice(0,64)
   if(family&&specific.every(r=>reviewRows.has(r)))item.reviewSelection=context.selection
   const versions=[...new Set(specific.map(r=>r[7]?[r[2],r[5],r[6]].join(' · '):r[2]))]
   context.variant=(versions.length<=3?versions.join(' / '):item.code||'').slice(0,240)
  }
  item.context=context
  item.compareRows=specific
  return item
 })
}
// For shared fragments offer a way into the other catalog without overriding
// the current vehicle search. Reuse the matching row to retain drive restrictions.
function gearboxHint(){
 if(productKind.value!=='engine')return ''
 const term=withoutBuy(q.value)
 if(!/^[a-zа-я0-9+-]+$/i.test(term)||term.length<2)return ''
 const codes=codeKeys(term).filter(c=>c.length>=2)
 if(!codes.length)return ''
 const match=matches(brand.value,model.value,generation.value)
 let best=Infinity,label=''
 for(const row of gearLookup(term,brand.value)){
  if(!match(row))continue
  const p=gearProducts.get(row[4])
  for(const name of transmissionCodes(row,p)){
   const rank=markingRank(name,codes)
   if(rank===3)continue
   const score=rank*4+Number(!row[8])*2+Number(name!==p.code)
   if(score>=best)continue
   best=score
   label='КПП '+(key(name).includes(key(p.code))?name:name+' '+p.code)
  }
 }
 return label
}
function search(historyMode='replace',start=0){
 const began=window.performance?.now?.()
 page=0
 const matched=rawMatches(q.value,brand.value,model.value)
 list=groupCards(matched)
 let vehicleHints=[]
 updateMakeList()
 if(vehicle){
  const restricted=!!(kind?.value||drive?.value||engine?.value)
  const shown=restricted?new Set(list.map(p=>p.url)):null
  const state={text:q.value.trim(),make:brand.value,name:model.value,gen:generation.value,
   total:list.length,restricted,rows:shown?matched.filter(r=>shown.has(r[4].split('#')[0])):matched}
  const cars=window.privateTerm?.(q.value)?[]:vehicle.find(state)
  // With a make selected the picker already offers the model shortcuts.
  // Keep the generation panel for a single result and suggestions for free search.
  displayVehicles(state.make&&cars.length>1?[]:cars,state)
  vehicleHints=cars.slice(0,2).map(c=>c.name)
 }
 updateHeading()
 const mode=sort.value
 const ranked=prioritizeOffers(list,mode,item=>cardDetail(item)?.photo||$('item-'+item.id)?.content.querySelector('.motor-photo img'),q.value)
 // Build only the visible hints, from this search's filtered variants.
 window.catalogHints=limit=>{
  // Keep a place for a matching marking even if six other offers match a model.
  const alternative=gearboxHint()
  const reserve=Number(ranked.reserve)+Number(!!alternative)
  const top=ranked.offers.slice(0,Math.max(0,limit-reserve))
  const slots=limit-top.length
  const labels=new Set()
  for(const item of ranked.markings){
   if(labels.size>=slots-Number(!!alternative))break
   const row=item.compareRows[0]
   if(!row)continue
   const [b,m,c]=row,label=b+' '+m+' '+c
   if(rawMatches(label,brand.value,model.value).includes(row))labels.add(label)
   else if(rawMatches(c,brand.value,model.value).includes(row))labels.add(c)
  }
  if(alternative&&labels.size<slots)labels.add(alternative)
  // A short gearbox name can also begin an engine marking (B6, DSG).
  // Keep the gearbox results, but offer an explicit route to those engines.
  if(!kind&&productKind.value==='gear'&&labels.size<slots){
   const part=key(withoutBuy(q.value))
   if(part.length>=2&&(gearCodes.has(part)||requestsTransmission(part))){
    const match=matches(brand.value,model.value,generation.value)
    for(const row of lookup(part,brand.value,'',part)){
     if(key(row[2]).startsWith(part)&&match(row)){
      labels.add('ДВС '+row[2])
      break
     }
    }
   }
  }
  for(const name of vehicleHints){
   if(labels.size>=slots)break
   // Some chassis names match a gearbox fragment but have no such gearbox.
   if(productKind.value==='gear'&&!rawMatches(name,brand.value,model.value).length)continue
   labels.add(name)
  }
  const shown=new Set(top.map(item=>item.url)),checked=new Set()
  for(const [b,m,c,,file] of matched){
   if(labels.size>=slots)break
   if(shown.has(file.split('#')[0]))continue
   const label=b+' '+m+' '+c
   if(checked.has(label))continue
   checked.add(label)
   if(rawMatches(label,brand.value,model.value).length)labels.add(label)
  }
  return {offers:top.map(offerHint),labels}
 }
 if(!mode||mode==='available'){
  list=ranked.offers.concat(ranked.others)
 }else{
  const value=e=>mode==='mileage'?Number(e.mileage?.replace(/\D/g,'')||0):e.price
  list.sort((a,b)=>{
   const x=value(a),y=value(b)
   if(!x||!y)return Number(!!y)-Number(!!x)
   return mode==='expensive'?y-x:x-y
  })
 }
 page=Math.min(start,Math.max(0,Math.ceil(list.length/pageSize)-1))
 draw()
 // Local, bounded timings only. Never include queries, URLs or form inputs.
 if(began!==undefined&&window.performance?.measure&&window.performance.clearMeasures){
  window.performance.clearMeasures('catalog-results')
  window.performance.measure('catalog-results',{start:began})
 }
 if(historyMode!=='restore')saveState(historyMode)
 const category=productKind.value==='gear'?'kpp':'dvs'
 const sensitive=!!window.privateTerm?.(q.value)
 const notice=$('privateSearch')
 if(notice)notice.hidden=!sensitive
 const pageName=kind?'kpp':prefix?'home':'dvs'
 window.lastCatalogResult={
  page:pageName,catalog:list.length?category:'none',intent:category,
  results:list.length,sensitive,restored:historyMode==='restore'
 }
 window.onCatalogResult?.(window.lastCatalogResult)
 if(historyMode!=='restore')window.homeCatalog?.onResults?.()
}
const fields={make:brand,model,gen:generation,q,sort}
if(!kind)fields.product=productKind
if(kind){
 Object.assign(fields,{type:kind,drive,engine})
 options(kind,filterRows.map(r=>r[7]),'Все типы')
 options(drive,filterRows.map(r=>r[6]),'Любой привод')
 kind.onchange=drive.onchange=engine.onchange=()=>{engineOptions();renderPicker();search('push')}
}
function saveState(mode){
 const url=new URL(location.href)
 for(const [k,el] of Object.entries(fields)){
  if(k==='product'&&el.value==='engine'&&detectProduct(q.value)!=='gear')url.searchParams.delete(k)
  else if(el.value&&!window.privateTerm?.(el.value)&&!(k==='make'&&currentMake))url.searchParams.set(k,el.value)
  else url.searchParams.delete(k)
 }
 if(page){
  url.searchParams.set('page',page+1)
  url.searchParams.set('size',pageSize)
 }else{
  url.searchParams.delete('page')
  url.searchParams.delete('size')
 }
 url.hash='catalog'
 if(mode==='replace'&&location.hash!=='#catalog')url.hash=location.hash
 if(url.href!==location.href)history[mode==='push'?'pushState':'replaceState'](null,'',url)
}
function restore(){
 const url=new URL(location.href),params=url.searchParams
 // Strip retired filters from bookmarks without losing the make, model or search.
 for(const field of ['min','max','ready','priced'])params.delete(field)
 if(params.has('code')||params.has('scope')){
  const legacy=(params.get('code')||'').trim(),text=(params.get('q')||'').trim()
  const combined=legacy&&!text.toLowerCase().includes(legacy.toLowerCase())?[text,legacy].filter(Boolean).join(' '):text
  params.delete('code')
  params.delete('scope')
  if(combined&&!window.privateTerm?.(combined))params.set('q',combined)
  else params.delete('q')
 }
 // Preserve explicit chassis, transmission and engine filters on old
 // mixed bookmarks. Ambiguous links without a more specific match use Axela.
 const make=currentMake||params.get('make')
 const mixed=/^3\s*\/?\s*axela$/i
 if((!make||make==='Mazda')&&mixed.test((params.get('model')||'').trim())){
  const gen=params.get('gen')||''
  const text=(params.get('q')||'').replace(/^(?:(?:mazda|мазда)\s*)?3\s*\/?\s*(?:axela|акс[еэ]лл?а)(?:\s+|$)/i,'').trim()
  if(text)params.set('q',text)
  else params.delete('q')
  const gear=kind||params.get('product')==='gear'||(!params.has('product')&&detectProduct(text)==='gear')
  const candidates=!gen&&!gear&&text?new Set(lookup(withoutBuy(text),'Mazda').map(r=>mazdaFamily(r[0],r[1]))):null
  const three=gen?/^3 /.test(gen):gear||candidates?.has('3')&&!candidates.has('Axela')
  if(!currentMake)params.set('make','Mazda')
  params.set('model',three?'3':'Axela')
 }
 if(url.href!==location.href)history.replaceState(null,'',url)
 brandsFor('',currentMake)
 for(const [k,el] of Object.entries(fields)){
  if(k==='model')models()
  if(k==='gen')generations()
  if(k==='engine')engineOptions()
  const value=params.get(k)||''
  el.value=k==='make'&&currentMake?currentMake:k==='model'&&vehicle?vehicle.resolve(brand.value,value):value
  if(el.selectedIndex===-1)el.value=''
 }
 if(kind)productKind.value='gear'
 else if(!['gear','engine'].includes(params.get('product')))productKind.value=detectProduct(q.value)
 brandsFor(model.value,brand.value)
 hero.value=q.value
 renderPicker()
 const requested=Math.max(0,parseInt(params.get('page'),10)-1||0)
 const size=Number(params.get('size'))
 search('restore',Math.floor(requested*([1,2,12].includes(size)?size:pageSize)/pageSize))
}
function reset(){
 for(const el of Object.values(fields))el.value=''
 hero.value=''
 select(currentMake)
}
// A submitted search should reach the offers even if there are also model hints.
// Keep the vehicle guide reachable when it is the only result.
function showSearchResults(focus){
 const vehicles=$('vehicleResults')
 const target=!list.length&&displayVehicles&&!vehicles.hidden?vehicles:$('catalog-results')
 if(location.hash==='#catalog'&&target.id==='catalog-results'){
  const url=new URL(location.href)
  url.hash=target.id
  history.replaceState(history.state,'',url)
 }
 const align=()=>target.scrollIntoView({block:'start',behavior:'instant'})
 if(!focus)return align()
 target.tabIndex=-1
 target.focus({preventScroll:true})
 // Let the browser finish moving focus out of the search input first.
 window.requestAnimationFrame(align)
 // On some mobile browsers closing the keyboard changes the layout height.
 // Recheck the sticky header during that transition only.
 if(window.visualViewport){
  const resize=()=>{
   if(document.activeElement===target)window.requestAnimationFrame(align)
  }
  window.addEventListener('resize',resize)
  window.setTimeout(()=>window.removeEventListener('resize',resize),800)
 }
}
window.showCatalogResults=()=>showSearchResults(true)
function searchInput(mode){
 const detected=detectProduct(q.value)
 if(detected&&productKind.value!==detected){
  productKind.value=detected
  renderPicker()
 }
 search(mode)
}
// The header search and the vehicle picker share the catalog's actual fitments.
function openHomeCatalog(make,name='',gear=productKind.value==='gear'){
 for(const field of Object.values(fields))field.value=''
 productKind.value=gear?'gear':'engine'
 hero.value=labelMake(make)
 select(make,name)
 if(name)return window.showCatalogResults()
 if(make)backToMakes.focus?.({preventScroll:true})
 const target=makeLinks.parentElement||makeLinks
 target.scrollIntoView({block:'start'})
}
if(hero!==q)window.homeCatalog={
 get gear(){return productKind.value==='gear'},
 get makes(){return this.gear?gearMakes:makeNames},
 get make(){return brand.value},
 get model(){return model.value},
 // Never infer a part number from the first of several different matches.
 get marking(){
  const term=key(withoutBuy(q.value)),code=list[0]?.code||list[0]?.[2]
  if(!term||!code||window.privateTerm?.(q.value)||!key(code).includes(term))return ''
  return list.every(item=>(item.code||item[2])===code)?code:''
 },
 models(make){return quickModels(make,this.gear)},
 href(make,name){return modelHref(make,name,this.gear)},
 open:openHomeCatalog
}
window.jumpToCatalogSearch=()=>{
 const term=hero.value
 if(hero!==q && term.trim()){
  const exact=key(term)
  const make=window.homeCatalog.makes.find(m=>key(m)===exact||key(labelMake(m))===exact||
    (m==='Mercedes-Benz'&&exact==='mercedes'))
  // A new top-level search starts in the complete inventory.
  const product=(!make&&detectProduct(term))||productKind.value
  for(const field of Object.values(fields))field.value=''
  productKind.value=product
  hero.value=make?labelMake(make):term
  q.value=make?'':term
  select(make||'')
 }else{
  q.value=term
  searchInput('push')
 }
 window.showCatalogResults()
}
brand.onchange=()=>select(brand.value,vehicle?.makesFor.get(model.value)?.has(brand.value)?model.value:'')
model.onchange=()=>{
 const valid=vehicle?.makesFor.get(model.value)
 const make=brand.value||(valid?.size===1?[...valid][0]:'')
 select(make,model.value)
}
engineRadio.onchange=gearRadio.onchange=()=>{
 if(window.homeCatalog){
  const catalog=window.homeCatalog
  const {make,model}=catalog.pending?.()||catalog
  const keep=catalog.makes.includes(make)
  q.value=hero.value=''
  select(keep?make:'',keep&&model&&catalog.models(make).includes(model)?model:'')
  return
 }
 if(!kind){
  renderPicker()
  search('push')
  return
 }
 if(gearRadio.checked)return
 // The dedicated gearbox page only downloads transmission data.
 const target=new URL('../dvigateli/',location.href)
 for(const [key,field] of Object.entries(fields)){
  if(!['type','drive','engine'].includes(key)&&field.value&&!window.privateTerm?.(field.value))target.searchParams.set(key,field.value)
 }
 target.searchParams.set('product','engine')
 target.hash='catalog'
 location.assign(target)
}
$('catalogRequest').onclick=()=>window.openCallbackModal(productKind.value==='gear'?'Подбор КПП по VIN':'Подбор двигателя по VIN')
generation.onchange=()=>select(brand.value,model.value,generation.value)
sort.onchange=()=>search('push')
q.oninput=()=>{hero.value=q.value;searchInput()}
if(hero!==q)hero.oninput=()=>{q.value=hero.value;searchInput()}
$('resetDvs').onclick=reset
for(const button of document.querySelectorAll?.('.lb-examples button')||[]){
 button.onclick=()=>{
  hero.value=button.textContent
  window.jumpToCatalogSearch()
 }
}
const deck=$('dvsGrid')
const carousel=deck.parentElement||deck
// Compare snapshots of the offers as shown, not the visitor's raw search.
// Each product kind has its own three slots, independent of filters or pagination.
function setupComparison(){
 const tools=$('compareTools')
 if(!tools||!window.HTMLDialogElement?.prototype.showModal)return
 const wrap=document.createElement('div')
 carousel.before(wrap)
 wrap.append(carousel,document.importNode(tools.content,true))
 const bar=wrap.querySelector('.compare-bar'),dialog=$('compareDialog'),open=$('compareOpen'),clear=$('compareClear')
 const table=dialog.querySelector('table'),scroller=dialog.querySelector('.compare-scroll')
 const differences=$('compareDiff')
 function addMore(td,label,values){
  const more=element(td,'details')
  element(more,'summary',label)
  element(more,'p',values.join(', '))
 }
 function showModels(active){
  const cells=table.querySelectorAll('.compare-models td')
  const items=[...bucket().values()]
  const common=active?sharedModels(items):[]
  const shared=new Set(common)
  cells.forEach((td,i)=>{
   const models=items[i].models
   if(!models.length){td.textContent=unknown;return}
   const shown=models.filter(name=>!shared.has(name))
   td.textContent=shown.length?shown.slice(0,2).join(', '):'Только общие модели'
   if(shown.length>2)addMore(td,'Ещё '+(shown.length-2),shown.slice(2))
   if(common.length)addMore(td,'Общие ('+common.length+')',common)
  })
 }
 function showDifferences(active){
  differences.setAttribute('aria-pressed',String(active))
  for(const row of table.querySelectorAll('.compare-same'))row.hidden=active
  showModels(active)
  scroller.scrollTop=0
 }
 differences.onclick=()=>showDifferences(differences.getAttribute('aria-pressed')!=='true')
 const buckets={engine:new Map(),gear:new Map()}
 const extras={}
 const bucket=()=>buckets[productKind.value]
 // Persist only catalog IDs and row numbers for the exact fitment selection.
 // A different index version must never reinterpret a row as a different offer.
 const loaded=new Set()
 const selectionKey=()=> 'agregatka.compare.'+productKind.value+'.'+currentMake
 const rowIndex=()=>productKind.value==='gear'?gearRows:allRows
 const keyOf=r=>r.id+(r.reference?'#variant':'')
 function version(){
  const file=productKind.value==='gear'?'kpp-data.js':'dvs-data.js'
  return document.querySelector('script[src*="/'+file+'?v="]')?.src.split('?v=')[1]
 }
 function saveSelection(){
  try{
   if(!bucket().size)return sessionStorage.removeItem(selectionKey())
   const ids=[...bucket()].map(([id,item])=>[id,item.rows])
   sessionStorage.setItem(selectionKey(),JSON.stringify({version:version(),ids}))
  }catch{ /* Storage disabled. The in-memory selection still works. */ }
 }
 function restoreSelection(){
  if(loaded.has(productKind.value))return
  loaded.add(productKind.value)
  let data
  try{data=JSON.parse(sessionStorage.getItem(selectionKey()))}catch{return}
  if(!data)return
  const rows=rowIndex(),selected=bucket()
  if(data.version&&data.version===version()&&Array.isArray(data.ids)){
   for(const entry of data.ids.slice(0,3)){
    if(!Array.isArray(entry))continue
    const [id,indices]=entry
    if(typeof id!=='string'||!Array.isArray(indices)||!indices.length||indices.length>rows.length)continue
    const matches=indices.map(i=>Number.isInteger(i)?rows[i]:null)
    if(matches.some(row=>!row||currentMake&&row[0]!==currentMake))continue
    const [item,other]=groupCards(matches,true)
    if(!item||other||keyOf(item)!==id)continue
    // Reuse the catalog renderer for current price, photo, mileage and stock.
    const host=deck.cloneNode(false)
    renderCards(host,0,[item])
    const tile=host.firstElementChild
    if(tile)selected.set(id,snapshot(item,tile))
   }
  }
  saveSelection()
 }
 const unknown='По запросу'
 const element=(parent,tag,text)=>{
  const el=document.createElement(tag)
  if(text)el.textContent=text
  parent.append(el)
  return el
 }
 function snapshot(r,card){
  const type=productKind.value
  const {warranty,extra,labels,drives}=extras[type]??=JSON.parse($('compare-'+type).content.textContent)
  const fields=extra[r.id]
  const read=selector=>card.querySelector(selector)?.textContent.trim()
  const applications=r.compareRows.filter(row=>!reviewRows.has(row))
  const models=[...new Set(applications.map(row=>labelMake(row[0])+' '+row[1].replace(/ ---$/,'')))]
  const warehouse=read('.motor-location')
  const knownDrives=applications.flatMap(row=>drives[r.id]?.[row[0]+'|'+row[1]]||[])
  return {
   rows:r.compareRows.map(row=>rowIndex().indexOf(row)),
   code:r.code||r[2],url:card.querySelector('.more').href,sku:r.sku||r.id,
   name:read('h3'),photo:card.querySelector('.motor-photo img')?.src,
   models,drive:read('.gear-drive')||[...new Set(knownDrives)].join(', '),
   price:read('strong'),status:read('.motor-state'),
   volume:read('.volume')||read('.gear-type'),mileage:r.mileage,
   origin:read('.origin')||read('.gear-origin'),compression:read('.compression'),
   kit:!r.reference&&fields&&labels[fields[0]],
   warehouse:/уточня/i.test(warehouse)?'':warehouse,
   warranty:r.reference?'':fields?labels[fields[1]]:warranty
  }
 }
 function paint(button){
  const selected=bucket(),active=selected.has(button.dataset.compareKey)
  button.setAttribute('aria-pressed',String(active))
  button.disabled=selected.size===3&&!active
  button.textContent=active?'В сравнении':'Сравнить'
 }
 function refresh(){
  restoreSelection()
  const selected=bucket(),n=selected.size
  bar.hidden=n===0
  const summary=bar.querySelector('.compare-selection')
  summary.replaceChildren()
  for(const item of selected.values()){
   const title=productKind.value==='gear'&&item.drive ? item.code+' '+item.drive : item.code||item.name
   const label=element(summary,'span',title)
   if(item.mileage)element(label,'small',' · '+item.mileage)
  }
  if(n===1)element(summary,'small','Выберите ещё товар')
  open.hidden=n<2
  open.textContent='Сравнить ('+n+')'
  deck.querySelectorAll('.compare-pick').forEach(paint)
 }
 function pick(tile,r){
  const button=document.createElement('button')
  button.type='button'
  button.className='compare-pick'
  const id=keyOf(r)
  button.dataset.compareKey=id
  button.setAttribute('aria-label','Сравнить '+tile.querySelector('h3').textContent+' · '+(r.sku||r.id))
  button.onclick=()=>{
   const selected=bucket()
   if(selected.has(id))selected.delete(id)
   else if(selected.size<3)selected.set(id,snapshot(r,tile))
   saveSelection()
   refresh()
  }
  tile.querySelector('.motor-footer').append(button)
  paint(button)
 }
 function render(){
  const selected=bucket(),gear=productKind.value==='gear'
  $('compareTitle').textContent=gear?'Сравнение КПП':'Сравнение двигателей'
  table.replaceChildren()
  table.style.setProperty('--count',selected.size)
  const head=element(element(table,'thead'),'tr')
  element(head,'th','Характеристики').scope='col'
  const items=[...selected.values()]
  for(const [id,p] of selected){
   const th=element(head,'th')
   th.scope='col'
   const others=items.filter(other=>other!==p&&other.name===p.name)
   const distinctMileage=p.mileage&&others.every(other=>other.mileage!==p.mileage)
   const detail=distinctMileage?p.mileage.replace(/\s+/g,'\u00a0'):p.sku
   const title=others.length?p.name+' · '+detail:p.name
   const link=element(th,'a',title)
   link.href=p.url
   const remove=element(th,'button','Убрать')
   remove.type='button'
   remove.className='compare-remove'
   remove.setAttribute('aria-label','Убрать из сравнения '+title)
   remove.onclick=()=>{
    selected.delete(id)
    saveSelection()
    refresh()
    if(selected.size<2){
     dialog.close()
     clear.focus({preventScroll:true})
    }else{
     render()
     table.querySelector('.compare-remove').focus({preventScroll:true})
    }
   }
  }
  const body=element(table,'tbody')
  const rows=[
   ['Цена','price'],['Модель и поколение','models'],['Привод','drive'],
   [gear?'Тип КПП':'Объём / тип','volume'],['Пробег','mileage'],['Комплектация','kit'],
   ['Наличие','status'],['Склад','warehouse'],['Гарантия','warranty'],
   ['Страна вывоза','origin'],['Компрессия','compression'],['Артикул','sku']
  ]
  if(items.some(p=>p.photo))rows.unshift(['Фото','photo'])
  for(const [name,key] of rows){
   if(key==='compression'&&!items.some(p=>p[key]))continue
   const tr=element(body,'tr')
   tr.className='compare-'+key+(sameSpec(key,items)?' compare-same':'')
   element(tr,'th',name).scope='row'
   for(const p of selected.values()){
    const td=element(tr,'td')
    if(key==='models')continue
    if(key==='photo'&&p.photo){
     const img=element(td,'img')
     img.alt=p.name
     img.src=p.photo
    }else td.textContent=p[key]&&key!=='models'?p[key]:unknown
   }
  }
  showDifferences(dialog.open&&differences.getAttribute('aria-pressed')==='true')
 }
 clear.onclick=()=>{
  bucket().clear()
  saveSelection()
  refresh()
  deck.querySelector('.compare-pick')?.focus()
 }
 open.onclick=()=>{
  if(bucket().size<2)return
  render()
  dialog.showModal()
 }
 dialog.querySelector('.compare-close').onclick=()=>dialog.close()
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
 window.addEventListener('pageshow',e=>{
  if(!e.persisted)return
  loaded.clear()
  buckets.engine.clear()
  buckets.gear.clear()
  refresh()
  if(dialog.open){
   if(bucket().size<2)dialog.close()
   else render()
  }
 })
 return {pick,refresh}
}
const comparison=setupComparison()

let neighbor=null,offset=0,animations=[]
const canFlip=d=>page+d>=0&&(page+d)*pageSize<list.length
const motion=()=>deck.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches
const translate=x=>'translate3d('+x+'px,0,0)'
function clearSlide(){
 for(const animation of animations)animation.cancel()
 animations=[]
 neighbor?.remove()
 neighbor=null
 if(offset)deck.style.transform=''
 offset=0
}
function preview(d){
 if(neighbor?.direction===d)return
 neighbor?.remove()
 neighbor=null
 if(!canFlip(d))return
 neighbor=deck.cloneNode(false)
 neighbor.removeAttribute('id')
 neighbor.className='grid motor-slide'
 neighbor.direction=d
 neighbor.inert=true
 neighbor.setAttribute('aria-hidden','true')
 renderCards(neighbor,page+d)
 carousel.append(neighbor)
}
function settle(d){
 const distance=carousel.clientWidth
 const shift=d*distance
 const duration=d?Math.max(160,220*(1-Math.abs(offset)/distance)):180
 function slide(el,from,to){
  animations.push(el.animate([{transform:translate(from)},{transform:translate(to)}],
   {duration,easing:'cubic-bezier(.22,.68,.26,1)',fill:'both'}))
 }
 deck.style.transform=''
 slide(deck,offset+shift,0)
 if(neighbor){
  // On a completed swipe the neighbor now holds the outgoing cards.
  const side=neighbor.direction*distance
  if(d)slide(neighbor,offset,-shift)
  else slide(neighbor,offset+side,side)
 }
 offset=0
 const active=animations[0]
 active.onfinish=()=>{if(animations[0]===active)clearSlide()}
}
function flip(d,animate=true){
 if(animations.length)clearSlide()
 if(!canFlip(d))return
 if(animate&&motion()){
  preview(d)
  const outgoing=Array.from(deck.childNodes)
  deck.replaceChildren(...neighbor.childNodes)
  neighbor.replaceChildren(...outgoing)
  page+=d
  updateControls()
  settle(d)
 }else{
  page+=d
  draw()
 }
 saveState('push')
 if(pageSize===12)deck.scrollIntoView?.({block:'start',behavior:'instant'})
}
// Keyboard and assistive activation have detail 0. Keep them instant.
$('prevDvs').onclick=event=>flip(-1,!!event?.detail)
$('nextDvs').onclick=event=>flip(1,!!event?.detail)
window.addEventListener('resize',()=>{
 const size=cardsPerPage()
 if(size===pageSize)return
 page=Math.floor(page*pageSize/size)
 pageSize=size
 draw()
 saveState('replace')
})
if(carousel.addEventListener){
 let start,blockClick=false
 function stop(){
  start=null
  deck.classList.remove('dragging')
  if(offset)settle(0)
 }
 carousel.addEventListener('dragstart',e=>e.preventDefault())
 carousel.addEventListener('pointerdown',e=>{
  if(!e.isPrimary){stop();return}
  if(e.button!==0)return
  blockClick=false
  if(list.length<=pageSize)return
  start={x:e.clientX,y:e.clientY,id:e.pointerId}
 })
 carousel.addEventListener('pointermove',e=>{
  if(!start||e.pointerId!==start.id)return
  const dx=e.clientX-start.x,dy=e.clientY-start.y
  if(!blockClick){
   if(Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx))return stop()
   if(Math.abs(dx)<9||Math.abs(dx)<1.2*Math.abs(dy))return
   clearSlide()
   carousel.setPointerCapture(e.pointerId)
   blockClick=true
   deck.classList.add('dragging')
  }
  if(!motion())return
  const d=dx<0?1:-1
  preview(d)
  const distance=carousel.clientWidth
  offset=-d*Math.min(distance,Math.abs(dx)*(neighbor?1:.12))
  deck.style.transform=translate(offset)
  if(neighbor)neighbor.style.transform=translate(offset+d*distance)
 })
 carousel.addEventListener('pointerup',e=>{
  if(!start||start.id!==e.pointerId)return
  const dx=e.clientX-start.x
  const d=dx<0?1:-1
  if(!blockClick||!canFlip(d)||Math.abs(dx)<Math.min(60,Math.max(32,deck.clientWidth*.14)))return stop()
  start=null
  deck.classList.remove('dragging')
  flip(d)
 })
 carousel.addEventListener('pointercancel',stop)
 // Touch capture moves from the original link to the carousel during a swipe.
 carousel.addEventListener('lostpointercapture',e=>{
  if(e.target===carousel&&e.pointerId===start?.id)stop()
 })
 carousel.addEventListener('pointerleave',e=>{if(!blockClick&&e.pointerType==='mouse')stop()})
 carousel.addEventListener('click',e=>{
  if(blockClick&&e.detail){e.preventDefault();e.stopImmediatePropagation();blockClick=false}
 },true)
}
options(brand,allMakes,'Все марки')
if(currentMake){
 brand.disabled=true
 hero.placeholder='Модель или маркировка агрегата '+labelMake(currentMake)
}
// Earlier free-text search links pointed to the filters, above the results.
const initialParams=new URL(location.href).searchParams
const searchLink=location.hash==='#catalog'&&initialParams.has('q')&&!initialParams.has('code')&&!initialParams.has('scope')
restore()
window.addEventListener('popstate',restore)
window.addEventListener('pageshow',e=>{if(e.persisted)restore()})
if(q.value&&(!location.hash||(searchLink&&!model.value&&!generation.value&&brand.value===currentMake)))showSearchResults(false)
}
