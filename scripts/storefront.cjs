const brandFile=b=>'marka-'+b.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.html'
module.exports=({brands,groups,stock,site,esc,dir})=>{
 const brandLinks=[...brands.keys()].map(b=>`<a href="${brandFile(b)}">${esc(b)} <span>${brands.get(b).length}</span></a>`).join('')
 const cta=`<section class="vin-box"><div><h2>Не знаете маркировку двигателя?</h2><p>Укажите VIN или номер кузова. Сверим модификацию, комплектацию и наличие, уточним цену и доставку.</p></div><button onclick="openCallbackModal('Подбор двигателя по VIN')">Подобрать по VIN</button></section>`
 const faq=`<section class="buy-guide"><h2>Перед заказом двигателя</h2><details><summary>Как проверить совместимость?</summary>Сверьте модель и поколение, затем отправьте VIN или номер кузова. У моторов с одной маркировкой могут отличаться навесное оборудование, датчики и крепления.</details><details><summary>Что входит в стоимость?</summary>Комплектация зависит от конкретного двигателя. Спросите, входят ли впуск, выпуск, генератор и стартер. Стоимость доставки рассчитывается отдельно.</details><details><summary>Какой срок гарантии?</summary>Срок зависит от агрегата. Проверьте строку «Документы и гарантия» в карточке и согласуйте условия проверки, установки и возврата до оплаты.</details><details><summary>Что означает «Цена по запросу»?</summary>Для этой позиции цена не опубликована. Запросите расчёт по артикулу, чтобы получить актуальную стоимость и фотографии.</details>${cta}</section>`
 function decorate(html,path,title){
 const home=!path,root=home?'':'../'
 const file=path.split('/').pop(),g=groups.get(file),item=stock.find(e=>e.url===file)
 const schema=[]
 const brand=[...brands.keys()].find(b=>dir+brandFile(b)===path)
 const guide=path.startsWith('spravochnik/')
 if(home)schema.push({'@type':'WebSite',name:'Agregatka',url:site,inLanguage:'ru-RU'})
 if(brand||path===dir||guide){
 const section=guide?'spravochnik/index.html':dir
 const trail=[['Главная',''],[guide?'Справочник автомобилей':'Каталог двигателей',section]]
 if(path!==section)trail.push([brand||title,path])
 schema.push({'@type':'BreadcrumbList',itemListElement:trail.map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:site+url}))})
 const collection={'@type':'CollectionPage',name:title,url:site+path,inLanguage:'ru-RU'}
 if(!guide){
 const links=brand?brands.get(brand):[...brands.keys()].map(b=>[brandFile(b),b])
 collection.mainEntity={'@type':'ItemList',itemListElement:links.map(([f,name],i)=>({'@type':'ListItem',position:i+1,name,url:site+dir+f}))}
 }
 schema.push(collection)
 }
 if(item?.photos?.length){
 const image=site+require('./media.json')[item.photos[0]].webp
 html=html.replace('</head>','<meta property="og:image" content="'+esc(image)+'"><meta property="og:image:alt" content="'+esc(title)+'"></head>')
 }
 if(g||item){
 const ref=item?item.code+' · '+item.id:g[0][0]+' '+g[0][2]
 const help='<section class="vin-box"><div><h2>Что входит в стоимость?</h2><p>Укажите VIN или номер кузова и город доставки. Уточним наличие, комплектацию и цену двигателя '+esc(ref)+'.</p><a class="inline-block mt-3 underline" href="../dostavka.html">Рассчитать доставку</a></div><button type="button" data-quote="'+esc(ref)+'" onclick="openCallbackModal(this.dataset.quote)">Запросить расчёт</button></section>'
 html=html.replace('</main>',help+'</main>')
 }
 if(path===dir)html=html.replace('<h2 class="text-2xl font-bold my-6 scroll-mt-28" id="brands">',cta+'<h2 class="text-2xl font-bold my-6 scroll-mt-28" id="brands">')

 if(g||item){
 const crumbs=[['Главная',''],['Каталог двигателей',dir]]
 if(g)crumbs.push([g[0][0],dir+brandFile(g[0][0])])
 crumbs.push([title,path])
 schema.push({'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:site+url}))})
 }
 if(g){
 const [make,,code]=g[0]
 schema.push({'@type':'Product',name:'Двигатель '+make+' '+code,mpn:code,sku:'DVS-'+file.slice(0,-5).toUpperCase(),url:site+path,description:g.map(r=>r[1]).filter(Boolean).join(', ')})
 }
 if(item){
 const product={'@type':'Product',name:title,sku:item.id,mpn:item.code,description:item.volume+' · '+item.models,url:site+path}
 if(item.photos?.length)product.image=item.photos.map(f=>site+require('./media.json')[f].webp)
 if(item.price>0)product.offers={'@type':'Offer',price:item.price,priceCurrency:'RUB',url:site+path,itemCondition:'https://schema.org/UsedCondition',availability:'https://schema.org/'+(item.status==='В наличии'?'InStock':'PreOrder')}
 schema.push(product)
 }
 if(g)html=html.replace(' / '+esc(g[0][0]+' '+g[0][2])+'</nav>',' / <a class="text-blue-700" href="'+brandFile(g[0][0])+'">'+esc(g[0][0])+'</a> / '+esc(g[0][2])+'</nav>')
 if(home)html=html.replace('class="relative overflow-hidden pt-12','class="shop-hero relative overflow-hidden pt-12').replace('Каждый мотор проходит обязательную эндоскопию цилиндров и замер компрессии перед продажей. Полный пакет таможенных документов для постановки на учет в ГИБДД.','Проверяем цилиндры эндоскопом и замеряем компрессию. Подберём агрегат по VIN и уточним стоимость доставки.').replace('480+</div>',stock.filter(e=>e.status==='В наличии').length+'</div>').replace('ДВС в наличии на складах в Москве, Владивостоке и Минске','ДВС со статусом «В наличии» в каталоге').replace('<!-- Footer -->',faq+'<!-- Footer -->')
 if(path===dir)html=html.replace('<div class="my-6 flex justify-between','<details class="brand-list"><summary>Выбрать марку автомобиля</summary><div>'+brandLinks+'</div></details><div class="my-6 flex justify-between')
 if(schema.length)html=html.replace('</head>','<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':schema}).replaceAll('<','\\u003c')+'</script></head>')
 return html.replace("document.getElementById('callbackNote').value = subject || '';","document.getElementById('callbackNote').value = '';").replace('Например: нужен 2AZ-FE в сборе','Введите VIN или комментарий').replace('Код двигателя или автомобиль, например Ford Transit Custom','Марка, модель или код ДВС').replace('</body>','<script src="'+root+'assets/js/catalog-ui.js?v=7"></script></body>').replaceAll('type="search"','type="search" maxlength="90"').replace(/(<form id="(?:vinRequestForm|callbackRequestForm)"[^>]*class=")/g,'$1ym-hide-content ').replace(/(<input type="search"[^>]*class=")/g,'$1ym-disable-keys ')
 }
 function renderBrands(page){
 for(const [b,entries] of brands){
 const cards=entries.map(([f,c])=>`<a href="${f}"><b>${esc(c)}</b><span>${esc([...new Set(groups.get(f).map(r=>r[1]))].join(', '))}</span></a>`).join('')
 page(dir+brandFile(b),'Двигатели '+b+' — модели и коды ДВС','Подбор двигателя '+b+' по поколению автомобиля и маркировке. Проверка по VIN перед заказом.',`<main class="brand-page"><a href="index.html#catalog">← Каталог двигателей</a><h1>Двигатели ${esc(b)}</h1><p>Выберите маркировку, чтобы посмотреть поколения автомобилей и предложения по этому коду.</p><div class="brand-cards">${cards}</div>${cta}</main>`)
 }
 }
 return {decorate,renderBrands,brandFile}
}
