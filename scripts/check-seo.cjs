const fs=require('fs'),assert=require('node:assert/strict')
process.chdir(__dirname+'/..')
const read=p=>fs.readFileSync(p,'utf8')
const sitemap=read('sitemap.xml')
const urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
assert.equal(urls.length,new Set(urls).size)
{
 const guide=read('llms.txt').replaceAll('\r\n','\n')
 assert(guide.startsWith('# Agregatka\n\n> '))
 const links=[...guide.matchAll(/^- \[.+\]\((https:\/\/[^\s)]+)\)$/gm)].map(m=>m[1])
 const root='https://agregatka77.ru/'
 const expected=['','dvigateli/','kpp/','spravochnik/index.html','dostavka.html','kontakty.html','adres-sklada.html','#diagnostics','sitemap.xml'].map(p=>root+p)
 assert(read('index.html').includes('id="diagnostics"'))
 for(const [,url,tags] of sitemap.matchAll(/<url><loc>([^<]+)<\/loc>(.*?)<\/url>/g)){
  if(url!==root&&(url.includes('/marka-')||url.includes('/baza-znaniy/')||tags.includes('<image:image>')))expected.push(url)
 }
 assert.deepEqual(links.sort(),expected.sort(),'llms.txt must list articles, canonical brands and products with photos once')
}
global.window={}
require('../assets/js/dvs-data.js')
const source=require('./catalog.json').products.filter(p=>p.type==='engine')
const catalog=new Map(require('./consolidate.cjs')(source).products.map(p=>['dvigateli/'+p.url,p]))
require('../assets/js/kpp-data.js')
for(const p of require('./catalog.json').products.filter(p=>p.type==='transmission'))catalog.set('kpp/'+p.url,p)
// Check the evidence register against the same consolidated articles as the site.
const identities=require('./product-identities.json')
const bySku=new Map([...catalog.values()].map(item=>[item.sku||(item.type==='transmission'?item.code:item.id),item]))
for(const [sku,entry] of Object.entries(identities)){
 const item=bySku.get(sku)
 assert(item&&entry.code===item.code,sku)
 assert(entry.note?.trim()&&entry.sources?.length,sku)
 for(const url of entry.sources)assert.equal(new URL(url).protocol,'https:',sku)
 for(const value of [entry.brand,entry.manufacturer].filter(v=>v!==undefined)){
  assert(typeof value==='string'&&value.trim()===value&&value.length>0,sku)
  assert(!value.includes('/')&&!value.startsWith('VAG ('),sku)
 }
 if(item.brandSource&&entry.brand)assert.equal(entry.brand,item.productBrand,sku)
 if(item.manufacturerSource&&entry.manufacturer)assert.equal(entry.manufacturer,item.manufacturer,sku)
}
const indexed=new Map([...window.dvsProducts.map(p=>['dvigateli/'+p.url,p]),...window.kppProducts.map(p=>['kpp/'+p.url,p])])
const titles=new Set(),descriptions=new Set(),productTexts=new Set()
const site='https://agregatka77.ru/'
const merchantId=site+'#organization'
function checkMerchant(path,html){
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph']
 const merchants=graph.filter(e=>e['@type']==='Organization')
 assert.equal(merchants.length,1,path)
 const [merchant]=merchants
 assert.equal(merchant['@id'],merchantId,path)
 assert.equal(merchant.name,'Agregatka',path)
 assert.equal(merchant.url,site,path)
 assert(html.includes('href="tel:'+merchant.telephone+'"'),path)
 assert.equal(merchant.location.length,3,path)
 for(const {address} of merchant.location){
  assert(html.includes(address.addressLocality)&&html.includes(address.streetAddress),path)
 }
 if(path==='index.html')assert.equal(graph.find(e=>e['@type']==='WebSite').publisher['@id'],merchantId)
 const service=merchant.hasShippingService
 assert.equal(service['@type'],'ShippingService')
 assert.equal(service['@id'],site+'dostavka.html#shipping',path)
 if(path==='dostavka.html')assert(html.includes('id="shipping"'),path)
 assert.equal(service.url,site+'dostavka.html')
 assert.equal(service.name,'Доставка по России',path)
 assert.deepEqual(service.shippingConditions.map(c=>c.shippingDestination.addressCountry),['RU'],path)
 assert(html.includes('Санкт-Петербург')&&html.includes('Екатеринбург'),path)
 for(const c of service.shippingConditions){
  assert.equal(c['@type'],'ShippingConditions')
  assert.equal(c.shippingDestination['@type'],'DefinedRegion')
  assert(!('shippingRate' in c||'transitTime' in c),path)
 }
 assert(!merchant.hasMerchantReturnPolicy,path)
 return merchant
}
assert.deepEqual(checkMerchant('index.html',read('index.html')),checkMerchant('dostavka.html',read('dostavka.html')))
{
 const path='kontakty.html',html=read(path)
 const {phone,phoneLabel,channels}=require('./contacts.cjs')
 assert(urls.includes(site+path))
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph']
 const company=graph.find(n=>n['@type']==='Organization')
 assert.equal(company['@id'],merchantId)
 assert.equal(company.telephone,phone)
 assert.deepEqual(company.sameAs,[channels.vk.url,channels.rutube.url])
 assert.deepEqual(company.location,checkMerchant('index.html',read('index.html')).location)
 assert(!company.hasShippingService)
 const page=graph.find(n=>n['@type']==='ContactPage')
 assert.equal(page.url,site+path)
 assert.equal(page.mainEntity['@id'],merchantId)
 assert(html.includes('aria-current="page" href="kontakty.html"'))
 const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1]
 assert(main.includes('href="tel:'+phone+'">'+phoneLabel+'</a>'))
 assert.equal(phoneLabel.replace(/\D/g,''),phone.slice(1))
 const hosts={max:['max.ru'],telegram:['t.me'],whatsapp:['wa.me'],vk:['vk.com','vk.ru'],rutube:['rutube.ru']}
 for(const [id,domains] of Object.entries(hosts)){
  const channel=channels[id]
  const url=new URL(channel.url)
  assert(url.protocol==='https:'&&domains.includes(url.hostname)&&url.pathname!=='/',id)
  const href='href="'+channel.url.replaceAll('&','&amp;')+'"'
  assert(main.includes(href)&&main.includes('icons/'+id+'.svg')&&main.includes(channel.name),id)
  if(['max','telegram','whatsapp'].includes(id))assert(read('index.html').includes(href),id)
 }
}
const {warranty}=require('./merchant.cjs')
assert.equal(warranty({type:'engine',docs:'Гарантия до 180 дней'}),undefined)
assert.equal(warranty({type:'engine',fuel:'Электричество',hasOffer:true}),undefined)
assert.equal(warranty({type:'transmission',warranty:'45 дней'}).durationOfWarranty.value,45)
function checkLayout(html,path){
 for(const pattern of [/<main\b/g,/id="main-content"/g,/class="skip-main" href="#main-content"/g,/property="og:image"/g]){
  assert.equal((html.match(pattern)||[]).length,1,path+' '+pattern)
 }
 let previous=0
 for(const [,n] of html.replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi,'').matchAll(/<h([1-6])\b/g)){
  assert(+n<=previous+1,'Heading order '+path)
  previous=+n
 }
 assert(!/[✓✕★←→]/.test(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'')),path)
 assert(!/<a\b[^>]*href="(?:\.\.\/(?:dvigateli\/|kpp\/)?|dvigateli\/|kpp\/)index\.html\b/.test(html),path)
 if(!path.startsWith('spravochnik/'))assert(!/<a\b[^>]*href="index\.html\b/.test(html),path)
}
for(const name of ['privacy-policy','personal-data-consent']){
 const file=name+'.html',html=read(file)
 assert(html.includes('rel="canonical" href="https://agregatka77.ru/'+file+'"'))
 assert(html.includes('referrer:document.referrer.split(/[?#]/)[0],url:location.origin+location.pathname'))
 assert(!/Top\.Mail\.Ru|vk-analytics|url:location.href/i.test(html),file)
 checkLayout(html,file)
}
const missing=read('404.html')
assert(missing.includes('noindex,follow')&&!urls.some(u=>u.endsWith('/404.html')))
for(const href of ['/','/dvigateli/#catalog','/kpp/#catalog','/spravochnik/index.html']){
 const path=new URL(href,site).pathname.slice(1)
 const file=!path||path.endsWith('/')?path+'index.html':path
 assert(missing.includes('href="'+href+'"')&&fs.existsSync(file),href)
}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
{
 const {directory,articles,featured,questions}=require('./knowledge.cjs')
 const home=read('index.html'),start=home.indexOf('id="knowledge"'),reviews=home.indexOf('id="reviews"')
 assert(!home.includes('Перед заказом двигателя'))
 const warehouse=home.indexOf('id="warehouse"')
 assert(start>=0&&start<warehouse&&warehouse<reviews)
 assert.equal(home.lastIndexOf('id="warehouse"'),warehouse)
 const info=home.slice(warehouse,reviews)
 const {phone,channels}=require('./contacts.cjs')
 const {location,path,branches}=require('./warehouse.cjs')
 const standalone=read(path)
 assert(urls.includes(site+path)&&info.includes('href="'+path+'"')&&read('kontakty.html').includes('href="'+path+'"'))
 assert(standalone.includes('<h1 id="warehouse-title">Адрес склада</h1>'))
 const panel=s=>s.split('<div class="warehouse-card">')[1].split('</section>')[0]
 assert.equal(panel(info),panel(standalone).replace('\n<h2>'+esc(location.name)+'</h2>',''))
 const main=standalone.split('<main ')[1].split('</main>')[0]
 assert(!info.includes('warehouse-branches'))
 assert.equal((main.match(/<iframe /g)||[]).length,1)
 assert.equal((main.match(/class="warehouse-hours"/g)||[]).length,1)
 const cards=main.split('<article class="warehouse-branch">').slice(1).map(s=>s.split('</article>')[0])
 const places=JSON.parse(standalone.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'].find(n=>n['@type']==='WebPage').mainEntity
 assert.equal(cards.length,2)
 assert.equal(places.length,3)
 for(const anchor of ['kalinovka',...branches.map(b=>b.anchor)]){
  assert.equal(standalone.split('id="'+anchor+'"').length,2,anchor)
  assert(read('dostavka.html').includes('href="adres-sklada.html#'+anchor+'"'),anchor)
 }
 for(const {name,city,address,street} of branches){
  const card=cards.find(s=>s.includes('<strong>'+city+'</strong>'))
  assert(card?.includes(esc(name))&&card.replace(/<[^>]+>/g,'').includes(esc(address)))
  const map=new URL(card.match(/href="([^"]+)"/)[1])
  assert.equal(map.origin+map.pathname,'https://yandex.ru/maps/')
  assert.equal(map.searchParams.get('text'),city+', '+address)
  assert(places.some(p=>p.address.addressLocality===city&&p.address.streetAddress===address))
  assert(home.includes(esc('г. '+city+', '+street+' ('+name+')')))
 }
 const menu=info.split('<details class="warehouse-write">')[1].split('</details>')[0]
 assert(menu.includes('<summary>Написать нам'))
 assert.deepEqual([...menu.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),[channels.whatsapp.url,channels.max.url,channels.telegram.url,'mailto:'+location.email])
 for(const href of ['kontakty.html','tel:'+phone,'mailto:'+location.email,channels.telegram.url])
  assert(info.includes('href="'+esc(href)+'"'),href)
 assert(info.includes(location.address)&&info.includes(location.region))
 for(const [days,from,to] of location.hours){
  const row=info.split('<dt>'+days+'</dt><dd>')[1]?.split('</dd>')[0]
  assert.equal(row?.replace(/<[^>]+>/g,''),from?from+'–'+to:'Выходной')
 }
 const frames=info.match(/<iframe [^>]+>/g)||[]
 assert.equal(frames.length,1)
 assert(frames[0].includes('loading="lazy"')&&frames[0].includes('title="Яндекс Карты'))
 const destination=new URL(frames[0].match(/src="([^"]+)"/)[1].replaceAll('&amp;','&'))
 assert.equal(destination.origin+destination.pathname,'https://yandex.ru/map-widget/v1/')
 const point=location.lon+','+location.lat
 assert.equal(destination.searchParams.get('ll'),point)
 assert.equal(destination.searchParams.get('pt'),point+',pm2rdm')
 const maps=[...info.matchAll(/href="(https:\/\/yandex[.]ru\/maps\/[^"]+)"/g)].map(m=>new URL(m[1].replaceAll('&amp;','&')))
 assert(maps.some(u=>u.searchParams.get('pt')===destination.searchParams.get('pt')))
 assert(maps.some(u=>u.searchParams.get('rtext')==='~'+location.lat+','+location.lon))
 assert.equal(home.lastIndexOf('id="reviews"'),reviews)
 assert(home.includes('href="#reviews"'))
 assert.match(home.slice(home.indexOf('</section>',reviews)),/^<\/section>\s*<\/main>\s*(?:<!--[\s\S]*?-->\s*)?<footer\b/)
 const preview=home.slice(start,warehouse),hub=read(directory+'index.html')
 assert(preview.includes('<h2 id="knowledge-title"><a href="'+directory+'">База знаний'))
 assert(!home.includes('id="questions"')&&!preview.includes('<details')&&!preview.includes('kb-help'))
 assert.equal(featured.length,4)
 assert.equal((preview.match(/<article class="kb-card">/g)||[]).length,4)
 assert.equal((preview.match(/<img /g)||[]).length,4)
 for(const a of featured){
  assert(preview.includes('<h3>'+esc(a.question)+'</h3>')&&a.question.endsWith('?'))
  assert(preview.split('href="'+a.path+'"').length===2&&preview.includes('src="'+a.photo+'"'),a.path)
 }
 assert.equal(new Set(articles.map(a=>a.path)).size,articles.length)
 assert(urls.includes(site+directory)&&hub.includes('id="questions"')&&hub.includes('href="#questions"'))
 const schema=html=>JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph']
 const list=schema(hub).find(x=>x['@type']==='CollectionPage')
 assert.equal(list.url,site+directory)
 assert.deepEqual(list.mainEntity.itemListElement.map(i=>i.url),articles.map(a=>site+a.path))
 for(const [question,answer,...links] of questions){
  assert(!home.includes('<summary>'+esc(question)+'</summary>'))
  const block=hub.split('<summary>'+esc(question)+'</summary>')[1]?.split('</details>')[0]
  assert(block?.includes('<p>'+esc(answer)+'</p>'),question)
  for(const [label,target] of links){
   const u=new URL(target,site+directory)
   assert(block.includes('href="'+esc(target)+'">'+esc(label))&&urls.includes(u.origin+u.pathname),target)
   if(u.hash)assert(read(u.pathname.slice(1)||'index.html').includes('id="'+u.hash.slice(1)+'"'),target)
  }
 }
 for(const a of articles){
  const html=read(a.path)
  assert(urls.includes(site+a.path)&&hub.includes('href="'+a.slug+'.html"')&&hub.includes('src="../'+a.photo+'"'),a.path)
  const graph=schema(html)
  assert.equal(graph.find(node=>node['@type']==='BreadcrumbList').itemListElement[1].item,site+directory)
  const entry=graph.find(n=>n['@type']==='Article')
  assert.equal(entry.headline,a.title)
  assert.equal(entry.url,site+a.path)
  assert.equal(entry.image,site+a.photo)
  assert.equal(entry.publisher['@id'],merchantId)
  const [example,anchor]=a.example[1].split('#')
  assert(urls.includes(site+example)&&html.includes('href="../'+a.example[1]+'"'),example)
  if(anchor)assert(read(example).includes('id="'+anchor+'"'),example)
  const item=catalog.get(example)
  assert(item&&fs.existsSync(a.photo),a.photo)
  if(item.thumbnail||item.photos.length)assert(read(example).includes('src="../'+a.photo+'"'),a.photo)
  else {
   // A knowledge article can keep its own illustrated example after the gallery is taken down.
   const {folder}=require('./photo-names.cjs').photoIdentity(item)
   assert(a.photo.startsWith('assets/'+folder+'/')&&require('./photo-captions.json')[a.photo],a.photo)
  }
  assert(html.includes('href="./">База знаний</a>')&&html.includes('href="./#questions"'),a.path)
 }
}
function checkCard(path,url,html,entity,trail){
 const item=catalog.get(path)
 assert(item && trail && entity,path)
 const priced=Number.isFinite(item.price)&&item.price>0
 assert.equal(entity['@type'],priced?'Product':'WebPage',path)
 assert.equal(trail['@type'],'BreadcrumbList',path)
 assert(trail.itemListElement.length>=2,path)
 trail.itemListElement.forEach((crumb,i)=>{
  assert(crumb['@type']==='ListItem'&&crumb.position===i+1&&crumb.name?.trim()&&urls.includes(crumb.item),path)
 })
 if(!priced){
  assert.equal(entity['@id'],url+'#webpage',path)
  assert.equal(entity.inLanguage,'ru-RU',path)
  assert.equal(trail['@id'],url+'#breadcrumb',path)
  assert.deepEqual(entity.breadcrumb,{'@id':trail['@id']},path)
  assert.doesNotMatch(JSON.stringify(entity),/"@type":"(?:Product|Offer|AggregateOffer)"/,path)
  for(const field of ['offers','price','sku','model','brand','manufacturer','shippingDetails','aggregateRating','review'])assert(!Object.hasOwn(entity,field),path)
 }
 const hint=html.match(/<div class="fit-foot"><p>([^<]+)<\/p>/)?.[1]
 const quote=html.match(/<section class="vin-box">.*?<p>([^<]+)<\/p>/)?.[1]
 assert(hint?.includes('VIN или номер кузова')&&quote?.includes('город доставки')&&!quote.includes('VIN'),path)
 if(item.fuel==='Электричество')assert(!hint.includes('навесное оборудование'),path)
 if(item.description){
  const text=item.description.trim().toLowerCase().replaceAll('ё','е').replace(/\s+/g,' ')
  assert(!productTexts.has(text),'Повтор описания товара '+path)
  productTexts.add(text)
  assert(!text.includes('для подбора укажите год выпуска, vin или номер кузова.'),path)
 }
 assert(!html.includes('<dt>Модели в предложении</dt>'),path)
 if(item.type==='engine'){
  const specs=html.match(/<h2>Характеристики и проверка<\/h2><dl>([\s\S]*?)<\/dl>/)?.[1]
  assert(specs,path)
  const docs=[...specs.matchAll(/<dt>Документы и гарантия<\/dt><dd>([^<]*)<\/dd>/g)].map(m=>m[1])
  if(item.fuel==='Электричество'||item.fuelCell){
   assert(!specs.includes('<dt>Комплектация</dt>'),path)
   const value=item.docs || (require('./consolidate.cjs').hasOffer(item) ? 'Уточните документы и срок гарантии до заказа' : '')
   assert.deepEqual(docs,value?[esc(value)]:[],path)
  }else{
   assert.deepEqual(docs,['ГТД, гарантия 30 дней'],path)
   const values=[...specs.matchAll(/<dt>Комплектация<\/dt><dd>([^<]*)<\/dd>/g)].map(m=>m[1])
   assert.deepEqual(values,[esc(item.completeness?.trim() || 'ДВС с навесным оборудованием / ДВС без навесного оборудования')],path)
  }
 }
 const search=indexed.get(path)
 const status=item.status
 assert.equal(search.id,item.id,path)
 assert.equal(search.status,status,path)
 assert.equal(search.price,item.price,path)
 const sku=item.sku||(item.type==='transmission'?item.code:item.id)
 assert.equal(search.sku,sku,path)
 const questions=html.match(/<section id="questions"[^>]*>([\s\S]*?)<\/section>/)?.[1]
 const hasPhoto=Boolean(item.photos?.length||item.thumbnail)
 const faq=require('./product-questions.json')[sku]
 assert.equal(Boolean(questions),Boolean(faq) || item.price>0 && hasPhoto,path)
 if(questions){
  const summaries=[...questions.matchAll(/<summary>(.*?)<\/summary>/g)].map(m=>m[1])
  assert(html.includes('assets/css/knowledge.min.css?v='),path)
  assert(questions.includes('href="../baza-znaniy/#questions"') && questions.includes('href="#fit-title"'),path)
  assert.equal((questions.match(/<details open>/g)||[]).length,1,path)
  assert(questions.includes(esc(item.code)),path)
  assert.equal(summaries.length,new Set(summaries).size,path)
  if(faq){
   assert.equal(faq.code,item.code,path)
   assert(faq.sources.length>=2 && faq.sources.every(s=>new URL(s.url).protocol==='https:' && s.name && s.note),path)
   assert(faq.group && questions.includes(esc(faq.group)),path)
   // Engines can include two extra technical questions before the four standard ones.
   if(item.type==='engine')assert([4,6].includes(faq.rows.length),path)
   else assert.equal(faq.rows.length,5,path)
   for(const [q,a] of faq.rows)assert(summaries.includes(esc(q)) && questions.includes('<p>'+esc(a)+'</p>'),path+' '+q)
   if(faq.related){
    assert(urls.includes(site+'dvigateli/'+faq.related.url) && questions.includes('href="'+faq.related.url+'"'),path)
   }
   const hasReadings=item.type==='engine'&&item.fuel!=='Электричество'&&!item.fuelCell&&item.compression?.length>1
   assert.equal(summaries.length,faq.rows.length+Number(Boolean(hasReadings)),path)
   assert.deepEqual(summaries.slice(0,faq.rows.length),faq.rows.map(([q])=>esc(q)),path)
  }
  if(item.headTest){
   assert(html.includes('<dt>Проверка ГБЦ</dt><dd>'+esc(item.headTest)+'</dd>'),path)
   assert(!questions.includes('микротрещин в ГБЦ нет'),path)
  }
  for(const [q] of require('./knowledge.cjs').questions)assert(!summaries.includes(esc(q)),path)
 }
 assert(html.includes('data-sku="'+sku+'"')&&html.includes('class="product-sku">Арт. '+sku+'</span>'),path)
 assert.equal(entity.url,url,path)
 assert.equal(entity.name,trail.itemListElement.at(-1).name,path)
 const combustion=item.type==='engine'&&item.fuel!=='Электричество'&&!item.fuelCell
 if(combustion)assert.equal(entity.name,item.displayName||'Двигатель '+item.brand+' '+item.code,path)
 assert.equal(html.match(/<h1>(.*?)<\/h1>/)?.[1].replaceAll('\u00a0',' '),esc(combustion?'ДВС '+item.code:entity.name),path)
 const nav=html.match(/<nav class="product-trail"[^>]*>(.*?)<\/nav>/)?.[1]
 assert(nav && trail.itemListElement.every(c=>nav.includes(esc(c.name))),path)
 const title=html.match(/<title>(.*?)<\/title>/)[1]
 const meta=html.match(/<meta name="description" content="([^"]+)"/)[1]
 if(item.type==='engine'&&!item.fuelCell){
  const kind=combustion?'двигатель':'электродвигатель'
  assert(title.startsWith('Купить контрактный '+kind+' ')&&title.endsWith(' | Agregatka'),path)
  assert(title.includes(esc(item.code))&&!/подбор/i.test(title),path)
  assert(meta.startsWith('Контрактный '+kind+' ')&&meta.includes(esc(item.code))&&meta.endsWith('Подбор по VIN.'),path)
  const km=item.mileage?.replace(/\s/g,'')||''
  const mileage=/^\d+км$/i.test(km)?'Пробег'+km.toLowerCase()+'.':null
  assert.deepEqual(meta.replace(/\s/g,'').match(/Пробег[^.]*\./g),mileage?[mileage]:null,path)
  const days=warranty(item)?.durationOfWarranty.value
  assert.equal(meta.match(/Гарантия (\d+) /)?.[1],days?String(days):undefined,path)
  assert.equal(meta.includes('ГТД.'),!!item.docs?.includes('ГТД'),path)
  assert(html.includes('<meta property="og:title" content="'+title+'">'),path)
  if(item.sku==='DVS-NISSAN-MR20DE'){
   assert.equal(title,'Купить контрактный двигатель Nissan MR20DE 2.0 л | Agregatka')
   assert(meta.startsWith('Контрактный двигатель Nissan MR20DE 2.0 л для Qashqai J10, X-Trail T31 и Serena C25. '),path)
  }
 }
 assert(!titles.has(title)&&!descriptions.has(meta),path)
 assert(item.price>0||!/цена/i.test(title),path)
 assert(!!entity.image?.length===!html.includes('assets/images/share-'),path)
 if(item.descriptionSource){
  assert(item.descriptionCheckedOn&&item.description&&html.includes(esc(item.description)),path)
 }
 titles.add(title)
 descriptions.add(meta)
 assert.equal(esc(entity.description),item.description?esc(item.description):meta,path)
 assert(html.includes('<meta property="og:type" content="product">')&&html.includes('<meta property="og:description" content="'+meta+'">'),path)
 const price=item.price>0?item.price.toLocaleString('ru')+' ₽':'Цена по запросу'
 assert(html.includes('<strong>'+price+'</strong>')&&html.includes('>'+esc(status)+'</span>'),path)
 assert.equal(Boolean(entity.offers),priced,path)
 if(priced){
  const summary=html.split('<div class="price-line">')[1].split('class="lb-vin"')[0]
  assert(summary.includes('дату начала гарантии'),path)
  if(entity.offers.warranty?.durationOfWarranty?.value===30){
   assert.equal((summary.match(/Гарантия 30 дней/g)||[]).length,1,path)
   assert.doesNotMatch(summary,/срок на проверку/i,path)
  }
  if(item.warehouse && !/уточн/i.test(item.warehouse))assert(summary.includes(esc(item.warehouse)),path)
  if(item.docs?.includes('ГТД'))assert(summary.includes('ГТД'),path)
  if(item.type==='engine'&&item.versions?.length&&item.mileage&&item.origin){
   const variant=summary.match(/<p class="lb-item-sub">([^<]+)<\/p>/)?.[1]
   assert(variant?.includes(esc(item.mileage)) && variant.includes(esc(item.origin)),path)
  }
  if(item.type==='transmission' && status==='В наличии' && search.hasOffer){
   assert(quote.includes('Стоимость доставки рассчитывает выбранная транспортная компания.'),path)
   assert(html.includes('href="../dostavka.html#cargo=transmission&amp;sku='+encodeURIComponent(sku)+'"'),path)
   assert(read('dostavka.html').includes('data-shipping-sku="'+sku+'" data-cargo="transmission"'),path)
  }
  assert.equal(entity.sku,sku,path)
  assert.equal(entity.model,item.code,path)
  assert.deepEqual(entity.category,{'@type':'CategoryCode',
   inCodeSet:'https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt',
   name:item.type==='transmission'?'Коробки передач':item.fuelCell?'Блоки топливных элементов':item.fuel==='Электричество'?'Электродвигатели':'Двигатели',
   codeValue:item.type==='transmission'?'2641':item.fuelCell?'8231':'8137'},path)
  assert.equal(entity.mpn,item.mpnSource?item.mpn:undefined,path)
  const evidence=identities[sku]
  const brand=item.brandSource&&item.productBrand||evidence?.brand
  const maker=item.manufacturerSource&&item.manufacturer||evidence?.manufacturer
  assert.deepEqual(entity.brand,brand?{'@type':'Brand',name:brand}:undefined,path)
  assert.deepEqual(entity.manufacturer,maker?{'@type':'Organization',name:maker}:undefined,path)
  assert.equal(entity.offers['@type'],'Offer',path)
  assert.equal(entity.offers.priceCurrency,'RUB',path)
  assert.equal(entity.offers.itemCondition,'https://schema.org/UsedCondition',path)
  assert.deepEqual(entity.offers.seller,{'@type':'Organization','@id':merchantId,name:'Agregatka',url:site},path)
  assert.deepEqual(entity.offers.shippingDetails,{
   '@type':'OfferShippingDetails',shippingDestination:{'@type':'DefinedRegion',addressCountry:'RU'},hasShippingService:{'@id':site+'dostavka.html#shipping'}
  },path)
  assert(!entity.offers.hasMerchantReturnPolicy,path)
  const term=html.match(/<dt>(?:Документы и гарантия|Гарантия)<\/dt><dd>(?:ГТД, гарантия )?(\d+) (?:день|дня|дней)<\/dd>/i)
  if(term)assert.deepEqual(entity.offers.warranty,{
   '@type':'WarrantyPromise',durationOfWarranty:{'@type':'QuantitativeValue',value:Number(term[1]),unitCode:'DAY'}
  },path)
  else assert.equal(entity.offers.warranty,undefined,path)
  assert.equal(entity.offers.price,item.price,path)
  assert.equal(entity.offers.url,url,path)
  assert.equal(entity.offers.availability,status==='В наличии'?'https://schema.org/InStock':item.preorderConfirmed&&status==='Под заказ'?'https://schema.org/PreOrder':undefined,path)
 }
 const subject=esc(item.type==='transmission'?[sku,[].concat(item.offerEngine||[]).join(', '),item.offerDrive].filter(Boolean).join(' '):item.code+' ('+sku+')')
 assert(html.includes('data-quote="'+subject+'"')&&html.split('data-item="'+subject+'"').length===3,path)
 for(const part of ['class="product-layout"','class="product-details"','id="fit-title"','<table class="fit-table" aria-labelledby="fit-title">','<tbody><tr><th scope="row">','<h2>Характеристики и проверка</h2>']){
  assert.equal(html.split(part).length,2,path+' '+part)
 }
 assert(!/class="fit-(row|models)\b/.test(html),path)
}
let products=0,unpriced=0,blocks=0
for(const url of urls){
 const p=new URL(url).pathname.slice(1)+(url.endsWith('/')?'index.html':'')
 const html=read(p)
 checkLayout(html,p)
 const contactLink='href="'+(p.includes('/')?'../':'')+'kontakty.html"'
 for(const section of ['header','footer']){
  const block=html.slice(html.indexOf('<'+section),html.indexOf('</'+section+'>'))
  assert.equal(block.split(contactLink).length,2,p+' '+section+' contact link')
 }
 assert.deepEqual([...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m=>m[1]),[url],p)
 for(const re of [/<title>[^<]+<\/title>/g,/<h1\b/g,/<meta name="description" content="[^"]+"/g])assert.equal((html.match(re)||[]).length,1,p)
 const nodes=[]
 for(const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){
  const data=JSON.parse(match[1])
  assert.equal(data['@context'],'https://schema.org',p)
  nodes.push(...data['@graph'])
  blocks++
 }
 for(const entry of nodes)if(entry['@type']==='BreadcrumbList')assert.equal(entry.itemListElement.at(-1).item,url,p)
 if(catalog.has(p)){
  assert.equal(nodes.length,2,p)
  const trail=nodes.find(e=>e['@type']==='BreadcrumbList')
  const entity=nodes.find(e=>e['@type']!=='BreadcrumbList')
  checkCard(p,url,html,entity,trail)
  if(entity['@type']==='Product')products++
  else unpriced++
  catalog.delete(p)
 }else assert(!nodes.some(e=>e['@type']==='Product'||e['@type']==='Offer'),p)
}
assert.equal(catalog.size,0,'Missing catalog pages')
assert.equal(products+unpriced,window.dvsProducts.length+window.kppProducts.length)
const photoRedirects=new Map()
const redirects=new Map()
for(const line of read('_redirects').trim().split('\n')){
 const [old,to,status]=line.split(' ')
 assert.equal(status,'301')
 assert.notEqual(old,to)
 assert(fs.existsSync(to.slice(1)+(to.endsWith('/')?'index.html':'')),to)
 if(old.startsWith('/assets/')){
  assert(!photoRedirects.has(old.slice(1)),old)
  assert(fs.readFileSync(old.slice(1)).equals(fs.readFileSync(to.slice(1))),old)
  photoRedirects.set(old.slice(1),to.slice(1))
  continue
 }
 const url='https://agregatka77.ru'+to
 assert(urls.includes(url)&&!urls.includes('https://agregatka77.ru'+old),old)
 if(old===to+'index.html')continue
 const stub=read(old.slice(1))
 assert(stub.includes('rel="canonical" href="'+url+'"')&&stub.includes('0;url='+to.split('/').pop()+'"'),old)
 redirects.set(old.split('/').pop(),to.split('/').pop())
}
assert.deepEqual(Object.fromEntries(photoRedirects),require('./legacy-photos.json'))
const expected=source.flatMap(p=>p.fitments).sort((a,b)=>a.index-b.index).map(r=>[r.brand,r.model,r.code,r.spec,redirects.get(r.url)||r.url])
assert.deepEqual(window.dvsRows.map(r=>[...r.slice(0,4),r[4].split('#')[0]]),expected)
assert(!source.some(p=>p.metaDescription),'Use generated engine descriptions and optional metaModels')
const original=require('./cards.cjs')(null,source).stock.map(p=>({...p,url:redirects.get(p.url)||p.url}))
const extra=require('./fitments.cjs')(source.flatMap(p=>p.fitments.map(r=>[r.brand,r.model,r.code,r.spec,r.url])),original)
for(const row of extra)assert(window.dvsFitments.some(r=>JSON.stringify(r)===JSON.stringify(row)),row.join(' '))

console.log({urls:urls.length,products,unpriced,blocks})
