const { imageUrls } = require('./photos.cjs')
const { seller, organization, warranty } = require('./merchant.cjs')
const brandFile=b=>'marka-'+b.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.html'
module.exports=({brands,groups,searchRows,fitments,byUrl,site,esc,dir,gear=false})=>{
 const noun=gear?'КПП':'двигателя'

 const cta=`<section class="vin-box"><div><h2>Не знаете маркировку ${noun}?</h2><p>Укажите VIN или номер кузова. Сверим модификацию, комплектацию и наличие, уточним цену и доставку.</p></div><button onclick="openCallbackModal('Подбор ${noun} по VIN')">Подобрать по VIN</button></section>`
 const faq=`<section class="buy-guide"><h2>Перед заказом двигателя</h2><details><summary>Как проверить совместимость?</summary>Сверьте модель и поколение, затем отправьте VIN или номер кузова. У моторов с одной маркировкой могут отличаться навесное оборудование, датчики и крепления.</details><details><summary>Что входит в стоимость?</summary>Комплектация зависит от конкретного двигателя. Спросите, входят ли впуск, выпуск, генератор и стартер. Стоимость доставки рассчитывается отдельно.</details><details><summary>Какой срок гарантии?</summary>Срок зависит от агрегата. Проверьте строку «Документы и гарантия» в карточке и согласуйте условия проверки, установки и возврата до оплаты.</details><details><summary>Что означает «Цена по запросу»?</summary>Для этой позиции цена не опубликована. Запросите расчёт по артикулу, чтобы получить актуальную стоимость и фотографии.</details>${cta}</section>`
 function decorate(html,path,title,productPage){
 const home=!path
 const item=productPage?.item
 const schema=[]
 const brand=[...brands.keys()].find(b=>dir+brandFile(b)===path)
 const guide=path.startsWith('spravochnik/')
 if(home)schema.push({'@type':'WebSite',name:'Agregatka',url:site,inLanguage:'ru-RU',publisher:{'@id':seller(site)['@id']}})
 if(home||path==='dostavka.html')schema.push(organization(site))
 if(brand||path===dir||guide){
 const section=guide?'spravochnik/index.html':dir
 const trail=[['Главная',''],[guide?'Справочник автомобилей':gear?'Каталог КПП':'Каталог двигателей',section]]
 if(path!==section)trail.push([brand||title,path])
 schema.push({'@type':'BreadcrumbList',itemListElement:trail.map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:site+url}))})
 const collection={'@type':'CollectionPage',name:title,url:site+path,inLanguage:'ru-RU'}
 if(!guide){
 const links=brand?brands.get(brand):[...brands.keys()].map(b=>[brandFile(b),b])
 collection.mainEntity={'@type':'ItemList',itemListElement:links.map(([f,name],i)=>({'@type':'ListItem',position:i+1,name,url:site+dir+f}))}
 }
 schema.push(collection)
 }
 const images = item ? imageUrls(item,site) : []
 if(images.length){
 const image=images[0],cover=item.gallery[0]
 html=html.replace('</head>','<meta property="og:image" content="'+esc(image)+'"><meta property="og:image:alt" content="'+esc(cover.alt)+'"><meta property="og:image:width" content="'+cover.width+'"><meta property="og:image:height" content="'+cover.height+'"></head>')
 }
 if(path===dir)html=html.replace('{{catalogCTA}}',()=>cta)

 if(item){
   const {name, crumbs, description} = productPage
   schema.push({'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:site+url}))})
   const product={'@type':'Product',name,sku:item.sku||item.id,model:item.code,description:item.description||description,url:site+path}
   if(gear){
     product.category='Коробки передач'
     product.additionalProperty=[['Тип КПП',item.summarySpec],['Привод',item.offerDrive||item.drives],['Двигатель',item.offerEngine||item.enginesLabel]].map(([name,value])=>({'@type':'PropertyValue',name,value}))
   }
   if(item.manufacturerSource&&item.manufacturer){
    product.manufacturer={'@type':'Organization',name:item.manufacturer}
    if(item.brandSource&&item.productBrand)product.brand={'@type':'Brand',name:item.productBrand}
   }
   if(!gear){
    product.category=item.fuelCell?'Блоки топливных элементов':item.fuel==='Электричество'?'Электродвигатели':'Двигатели'
    product.additionalProperty=[['Маркировка',item.code],['Тип питания',item.fuel],['Исполнение',item.volume]].filter(([,v])=>v).map(([name,value])=>({'@type':'PropertyValue',name,value}))
   }
   if(item.mpnSource&&item.mpn)product.mpn=item.mpn
   if(images.length)product.image=images
   if(item.price>0)product.offers={
     '@type':'Offer',price:item.price,priceCurrency:'RUB',url:site+path,itemCondition:'https://schema.org/UsedCondition',
     seller:seller(site),warranty:warranty(item)
   }
   if(product.offers&&item.status==='В наличии')product.offers.availability='https://schema.org/InStock'
   if(product.offers&&item.status==='Под заказ'&&item.preorderConfirmed===true)product.offers.availability='https://schema.org/PreOrder'
   schema.push(product)
 }
 html=html.replace('{{faq}}','')
 if(home)html=html.replace('</main>',faq+'</main>')
 if(path==='dostavka.html')schema.push({'@type':'BreadcrumbList',itemListElement:[['Главная',''],[title,path]].map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:site+url}))})
 if(!html.includes('property="og:image"')){
  const section=gear?'kpp':path.startsWith(dir)?'dvs':'home'
  const alt={home:'Agregatka — двигатели и КПП',dvs:'Agregatka — каталог двигателей',kpp:'Agregatka — каталог КПП'}[section]
  html=html.replace('</head>',`<meta property="og:image" content="${site}assets/images/share-${section}.jpg"><meta property="og:image:alt" content="${alt}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"></head>`)
 }

 if(schema.length)html=html.replace('</head>','<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':schema}).replaceAll('<','\\u003c')+'</script></head>')
 return html
 }
 const directTargets=new Set(gear?[]:[...searchRows,...fitments].filter(r=>!r[4].includes('#')).map(r=>r[0]+'|'+r[4]))
 function brandHref(make,file){
  if(!gear)return file+(byUrl.get(file).hasOffer&&!directTargets.has(make+'|'+file)?'#fit-title':'')
  const reference=gear && byUrl.get(file).hasOffer && !groups.get(file).some(r=>r[0]===make&&r[8])
  return file+(reference?'#fit-title':'')
 }
 function renderBrands(page,catalog){
 const direct=Map.groupBy(fitments,r=>r[4])
 for(const [b,entries] of brands){
 const cards=entries.map(([f,c])=>{
  const rows=[...(groups.get(f)||[]),...(direct.get(f)||[])]
  const models=new Set(rows.filter(r=>r[0]===b).map(r=>r[1]).filter(Boolean))
  const label=[...models].join(', ')||byUrl.get(f)?.sku||byUrl.get(f)?.id||c
  return `<a href="${brandHref(b,f)}"><b>${esc(c)}</b><span>${esc(label)}</span></a>`
 }).join('')
 page(dir+brandFile(b),gear?'КПП '+b+' — подбор по модели и двигателю':'Двигатели '+b+' — модели и маркировки ДВС','Подбор '+noun+' '+b+(gear?' по двигателю, приводу и поколению автомобиля.':' по поколению автомобиля и маркировке.')+' Проверка по VIN перед заказом.',`<main>${catalog(false,b)}<section class="brand-page"><h2 class="text-xl font-bold">Маркировки и артикулы ${esc(b)}</h2><div class="brand-cards">${cards}</div>${cta}</section></main>`,{search:true})
 }
 }
 return {decorate,renderBrands,brandFile,brandHref}
}
