const { imageUrls } = require('./photos.cjs')
const { seller, organization, productIdentity, shippingDetails, warranty } = require('./merchant.cjs')
const knowledge = require('./knowledge.cjs')
const brandFile=b=>'marka-'+b.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.html'
module.exports=({brands,groups,searchRows,fitments,byUrl,site,esc,dir,gear=false})=>{
 const noun=gear?'КПП':'двигателя'

 const cta=`<section class="vin-box"><div><h2>Не знаете маркировку ${noun}?</h2><p>Укажите VIN или номер кузова. Сверим модификацию, комплектацию и наличие, уточним цену и доставку.</p></div><button onclick="openCallbackModal('Подбор ${noun} по VIN')">Подобрать по VIN</button></section>`
 function cardSchema({item,name,crumbs,description},url,images){
   const trail={'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:site+path}))}
   // Stock status and pictures are independent of a published numeric price.
   if(!Number.isFinite(item.price)||item.price<=0){
     trail['@id']=url+'#breadcrumb'
     const page={'@type':'WebPage','@id':url+'#webpage',url,name,
       description:item.description||description,inLanguage:'ru-RU',breadcrumb:{'@id':trail['@id']}}
     if(images.length)page.image=images
     return [trail,page]
   }
   const product={'@type':'Product',name,sku:item.sku||item.id,model:item.code,description:item.description||description,url}
   product.category={'@type':'CategoryCode',inCodeSet:'https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt',
     name:gear?'Коробки передач':item.fuelCell?'Блоки топливных элементов':item.fuel==='Электричество'?'Электродвигатели':'Двигатели',
     codeValue:gear?'2641':item.fuelCell?'8231':'8137'}
   if(gear){
     product.additionalProperty=[['Тип КПП',item.summarySpec],['Привод',item.offerDrive||item.drives],['Двигатель',item.offerEngine||item.enginesLabel]].map(([name,value])=>({'@type':'PropertyValue',name,value}))
   }
   const {brand,manufacturer}=productIdentity(item)
   if(manufacturer)product.manufacturer={'@type':'Organization',name:manufacturer}
   if(brand)product.brand={'@type':'Brand',name:brand}
   if(!gear){
    product.additionalProperty=[['Маркировка',item.code],['Тип питания',item.fuel],['Исполнение',item.volume]].filter(([,v])=>v).map(([name,value])=>({'@type':'PropertyValue',name,value}))
   }
   if(item.mpnSource&&item.mpn)product.mpn=item.mpn
   if(images.length)product.image=images
   product.offers={
     '@type':'Offer',price:item.price,priceCurrency:'RUB',url,itemCondition:'https://schema.org/UsedCondition',
     seller:seller(site),warranty:warranty(item),shippingDetails:shippingDetails(site)
   }
   if(item.status==='В наличии')product.offers.availability='https://schema.org/InStock'
   if(item.status==='Под заказ'&&item.preorderConfirmed===true)product.offers.availability='https://schema.org/PreOrder'
   return [trail,product]
 }
 function decorate(html,path,title,productPage,article,generation){
 const home=!path
 const item=productPage?.item
 const schema=[]
 const brand=[...brands.keys()].find(b=>dir+brandFile(b)===path)
 const guide=path.startsWith('spravochnik/')
 if(home){
  const photo=require('./warehouse-photo.cjs')
  const publisher={'@id':seller(site)['@id']}
  const website=site+'#website',image=site+'#warehouse-photo'
  schema.push(
   {'@type':'WebSite','@id':website,name:'Agregatka',url:site,inLanguage:'ru-RU',publisher},
   {'@type':'WebPage','@id':site+'#webpage',url:site,name:html.match(/<title>(.*?)<\/title>/)[1],
    inLanguage:'ru-RU',isPartOf:{'@id':website},publisher,primaryImageOfPage:{'@id':image}},
   {'@type':'ImageObject','@id':image,url:site+photo.webp,contentUrl:site+photo.webp,
    caption:photo.alt,width:photo.width,height:photo.height,encodingFormat:'image/webp'}
  )
  const share='<meta property="og:image" content="'+site+photo.share+'"><meta property="og:image:type" content="image/jpeg">'+
   '<meta property="og:image:alt" content="'+esc(photo.alt)+'"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
  html=html.replace('</head>',share+'</head>')
 }
 if(home||path==='dostavka.html')schema.push(organization(site))
 if(path==='adres-sklada.html'){
  const {location:w,branches}=require('./warehouse.cjs')
  const places=branches.map(({name,city,address})=>({
   '@type':'Place',name:name+' Agregatka',
   address:{'@type':'PostalAddress',addressCountry:'RU',addressLocality:city,streetAddress:address}
  }))
  places.push({
   '@type':'Place',name:w.name+' Agregatka',telephone:require('./contacts.cjs').phone,
   address:{'@type':'PostalAddress',addressCountry:'RU',addressRegion:w.region,streetAddress:w.address},
   geo:{'@type':'GeoCoordinates',latitude:Number(w.lat),longitude:Number(w.lon)}
  })
  schema.push({'@type':'WebPage',name:title,url:site+path,inLanguage:'ru-RU',mainEntity:places})
 }
 if(path==='kontakty.html'){
  const {telephone,location}=organization(site)
  const {channels}=require('./contacts.cjs')
  schema.push({...seller(site),telephone,location,sameAs:[channels.vk.url,channels.rutube.url]})
  const company={'@id':seller(site)['@id']}
  schema.push({'@type':'ContactPage',name:title,url:site+path,inLanguage:'ru-RU',mainEntity:company,publisher:company})
 }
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
 if(generation){
  const {name,trail,links,cover}=generation
  const breadcrumb=site+path+'#breadcrumb'
  schema.push({'@type':'BreadcrumbList','@id':breadcrumb,itemListElement:trail.map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:site+url}))})
  schema.push({'@type':'CollectionPage','@id':site+path+'#webpage',name,url:site+path,inLanguage:'ru-RU',publisher:seller(site),
   breadcrumb:{'@id':breadcrumb},
   mainEntity:{'@type':'ItemList',numberOfItems:links.length,itemListElement:links.map(([name,url],i)=>({
    '@type':'ListItem',position:i+1,name,url:url?site+url:undefined
   }))}})
  if(cover){
   const {webp,width,height}=cover.original
   html=html.replace('</head>',`<meta property="og:image" content="${site+webp}"><meta property="og:image:alt" content="${esc(cover.alt)}"><meta property="og:image:width" content="${width}"><meta property="og:image:height" content="${height}"></head>`)
  }
 }
 const images = item ? imageUrls(item,site) : []
 if(images.length){
 const image=images[0],cover=item.gallery[0]
 html=html.replace('</head>','<meta property="og:image" content="'+esc(image)+'"><meta property="og:image:alt" content="'+esc(cover.alt)+'"><meta property="og:image:width" content="'+cover.width+'"><meta property="og:image:height" content="'+cover.height+'"></head>')
 }
 if(path===dir)html=html.replace('{{catalogCTA}}',()=>cta)

 if(item)schema.push(...cardSchema(productPage,site+path,images))
 if(path===knowledge.directory){
  schema.push({'@type':'CollectionPage',name:title,url:site+path,inLanguage:'ru-RU',publisher:seller(site),
   mainEntity:{'@type':'ItemList',itemListElement:knowledge.articles.map((a,i)=>({
    '@type':'ListItem',position:i+1,name:a.title,url:site+a.path
   }))}})
 }
 if(article){
  schema.push({'@type':'Article',headline:title,description:article.description,url:site+path,
   inLanguage:'ru-RU',image:site+article.photo,mainEntityOfPage:site+path,
   author:seller(site),publisher:seller(site)})
  schema.push({'@type':'BreadcrumbList',itemListElement:[['Главная',''],['База знаний',knowledge.directory],[title,path]]
   .map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:site+url}))})
  const {width,height}=article.image
  html=html.replace('</head>',`<meta property="og:image" content="${site+article.photo}"><meta property="og:image:alt" content="${esc(article.alt)}"><meta property="og:image:width" content="${width}"><meta property="og:image:height" content="${height}"></head>`)
 }
 if(path==='dostavka.html'||path==='kontakty.html'||path==='adres-sklada.html'||path===knowledge.directory)schema.push({'@type':'BreadcrumbList',itemListElement:[['Главная',''],[title,path]].map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:site+url}))})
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
