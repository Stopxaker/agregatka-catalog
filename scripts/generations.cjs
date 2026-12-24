// The editorial list defines exact chassis keys, ordering and descriptions.
// The catalog determines which offers are actually available for those keys.
const reviewed = require('./generations.json')
const {engineSpec} = require('../assets/js/dvs-search.js')
const {warrantyText} = require('./merchant.cjs')
const hub = 'po-modelyam.html'
const dir = 'dvigateli/'
const brandName = b => b==='VW'?'Volkswagen':b
const group = p => brandName(p.brand)+' '+p.model
const label = p => group(p)+' '+p.generation
const file = p => p.slug+'.html'
const aliases = {
  Rapid:'Рапид', 'Polo Sedan':'Поло Седан', 'Polo Liftback':'Поло Лифтбек', Auris:'Аурис', 'eK Wagon':'еК Вагон', Micra:'Микра', Note:'Ноут', Primera:'Примера', Navara:'Навара', Pathfinder:'Патфайндер',
  VW:'Volkswagen Фольксваген Фольцваген Ваг', Honda:'Хонда', Ford:'Форд', Suzuki:'Сузуки', Audi:'Ауди', Skoda:'Шкода', BMW:'БМВ', 'Mercedes-Benz':'Мерседес Бенц Мерседес-Бенц', 'Land Rover':'Ленд Ровер Лэнд Ровер', Chevrolet:'Шевроле', 'Alfa Romeo':'Альфа Ромео', Volvo:'Вольво', Subaru:'Субару', SsangYong:'СсангЙонг Санг Енг', Opel:'Опель',
  Focus:'Фокус', Astra:'Астра', Cruze:'Круз', Polo:'Поло', Jetta:'Джетта', Tiguan:'Тигуан 5N', Passat:'Пассат', Golf:'Гольф', Octavia:'Октавия A7', Forester:'Форестер', Discovery:'Дискавери', 'Freelander 2':'Фрилендер 2', 'Range Rover Sport':'Рендж Ровер Спорт', Rexton:'Рекстон', Accord:'Аккорд', 'CR-V':'СРВ ЦРВ', Tiida:'Тиида Тида', Carisma:'Каризма', Accent:'Акцент', Spectra:'Спектра', Cerato:'Церато Серато', 'Grand Starex':'Гранд Старекс', Yaris:'Ярис', Soarer:'Соарер', Progres:'Прогрес', 'Corolla Fielder':'Королла Филдер', Supra:'Супра', Noah:'Ноах Ноа', SX4:'СХ4',
  Nissan:'Ниссан', Toyota:'Тойота', Mitsubishi:'Мицубиси Митсубиси', Mazda:'Мазда', Kia:'Киа Кия', Hyundai:'Хёндай Хендай Хендэ Хундай',
  'X-Trail':'Х-Трейл Икс Трейл Икстрейл Хтрейл', Qashqai:'Кашкай Кашкаи', Juke:'Жук Джук', Almera:'Альмера', Murano:'Мурано',
  Teana:'Теана', Camry:'Камри', Corolla:'Королла Корола', RAV4:'Рав4', ASX:'АСХ', Lancer:'Лансер', Outlander:'Аутлендер',
  Tucson:'Туссан Туксон', Solaris:'Солярис', 'Santa Fe':'Санта Фе', Rio:'Рио', Sportage:'Спортейдж Спортедж', Sorento:'Соренто', Axela:'Аксела'
}

const liters = n => n.replace('.',',')+' л'
const money = n => n.toLocaleString('ru-RU')+' ₽'
const hasPrice = item => Number.isFinite(item.price) && item.price > 0
const featured = item => item.hasOffer && hasPrice(item) && item.gallery[0]?.webp

function catalogVariants(p, engineRows, byUrl) {
  const entries=new Map(p.engines.map(e=>[e[0],{spec:e,items:new Set()}]))
  for(const [brand,model,code,spec,url,offerSpec] of engineRows){
    if(brand!==p.brand||!p.rows.includes(model)||url.includes('#'))continue
    const item=byUrl.get(url)
    if(!item)continue
    if(item.code!==code)throw Error('Unrelated fitment '+p.slug+' '+code)
    if(!entries.has(code)){
      // Only expand the reviewed list for confirmed offers. A search match alone is insufficient.
      if(!item.stockItem && !featured(item))continue
      const description=offerSpec||(spec===item.id?'':spec)||item.volume
      const volume=[description,item.volume].join(' ').match(/\b(\d[,.]\d{1,2})\s*(?:л|L|\s|$)/i)
      if(!volume||!item.fuel)throw Error('Review volume and fuel for '+p.slug+' '+code)
      entries.set(code,{spec:[code,volume[1].replace(',','.'),item.fuel,engineSpec(description)],items:new Set()})
    }
    entries.get(code).items.add(item)
  }
  return [...entries.values()]
}

module.exports = function generations({esc,byUrl,engineRows,brandFile,redirects}){
  // Use the exact same offers for both directions, including distinct units of one code.
  const byOffer=new Map()
  const pages=reviewed.map(p=>{
    const variants=catalogVariants(p,engineRows,byUrl)
    const engines=variants.map(e=>e.spec)
    const offers=variants.flatMap(e=>[...e.items])
    for(const item of offers){
      if(!byOffer.has(item.url))byOffer.set(item.url,[])
      byOffer.get(item.url).push({href:file(p),label:label(p),brand:p.brand,rows:p.rows,offers})
    }
    return {...p,engines,offers,variants}
  })
  const unassigned=[...byUrl.values()].filter(item=>featured(item)&&!byOffer.has(item.url))
  const groups=Map.groupBy(pages,p=>p.brand)
  const paths = [hub,...pages.map(file)]
  if(new Set(paths).size!==paths.length)throw Error('Duplicate generation slug')
  for(const path of paths){
    if(!/^[a-z0-9-]+\.html$/.test(path) || path.startsWith('marka-') || path==='index.html' || byUrl.has(path) || redirects.has(path))
      throw Error('Reserved engine path '+path)
  }
  const mainTrail = [['Главная',''],['Двигатели',dir],['По моделям',dir+hub]]
  const breadcrumb = trail => '<nav class="gen-crumbs" aria-label="Хлебные крошки">'+trail.map(([name,path],i)=>
    i===trail.length-1 ? '<span aria-current="page">'+esc(name)+'</span>' :
    '<a href="'+(path.startsWith(dir)?path.slice(dir.length)||'./':'../')+'">'+esc(name)+'</a>').join('')+'</nav>'
  const vin = name => '<button class="gen-vin" type="button" data-vehicle="'+esc(name)+'" data-vk-click-goal="vin_pick_click">Подобрать двигатель по VIN →</button>'
  const link = (p,full=false) => '<a href="'+file(p)+'">'+esc(full?label(p):p.model+' '+p.generation)+'</a>'
  function nav(brand,current) {
    const models=groups.get(brand)?.filter(p=>p!==current).sort((a,b)=>a.slug.localeCompare(b.slug,'en',{numeric:true}))
    if(!models?.length)return ''
    return '<nav class="gen-related" aria-label="Двигатели по поколениям"><strong>По моделям '+esc(brandName(brand))+'</strong>'+models.map(p=>link(p)).join('')+'<a class="gen-all" href="'+hub+'">Все модели →</a></nav>'
  }
  function index(page){
    const makeSections=[...groups].sort(([a],[b])=>a.localeCompare(b,'en')).map(([brand,models])=>{
      const choices=[...models].sort((a,b)=>a.model.localeCompare(b.model,'en')||a.slug.localeCompare(b.slug,'en',{numeric:true}))
      return '<section class="gen-make"><h2>'+esc(brandName(brand))+'</h2>'+choices.map(p=>{
        const search=[label(p),p.slug.replaceAll('-',' '),...p.rows,aliases[brand],aliases[p.model],...p.engines.map(e=>e[0])].join(' ')
        return '<a data-terms="'+esc(search)+'" href="'+file(p)+'"><b>'+esc(p.model+' '+p.generation)+'</b><span>'+[...new Set(p.engines.map(e=>e[1]))].sort().map(liters).join(' · ')+'</span>→</a>'
      }).join('')+'</section>'
    }).join('')
    const other=unassigned.length ? `<section class="gen-make gen-unassigned">
      <h2>Подбор по маркировке</h2><p>Модель и поколение автомобиля уточним по VIN.</p>
      ${unassigned.map(item=>`<a href="${item.url}" data-terms="${esc(item.code)}"><img src="../${item.gallery[0].webp}" width="88" height="66" loading="lazy" alt=""><b>ДВС ${esc(item.code)}</b><span>${money(item.price)}</span>→</a>`).join('')}
    </section>`:''
    const name='Контрактные двигатели по модели и поколению автомобиля'
    const body=`<main class="gen-page gen-hub">${breadcrumb(mainTrail)}
      <h1>Двигатели по моделям автомобилей</h1>
      <p class="gen-intro">Выберите поколение автомобиля или введите индекс кузова. Сравните маркировки двигателей, объём и тип топлива.</p>
      <label class="gen-search" hidden>Марка, модель, поколение или маркировка
        <input type="search" class="ym-disable-keys" autocomplete="off" placeholder="Например, Х-Трейл Т31 или MR20DE" maxlength="80">
      </label>
      <p class="gen-count" role="status" hidden></p>
      <div class="gen-makes">${makeSections}</div>${other}
      <div class="gen-outro"><p><b>Не нашли автомобиль?</b> В общем каталоге есть и другие модели.</p><a href="./#catalog">Открыть каталог ДВС →</a></div>
    </main>`
    page(dir+hub,name,'Выберите марку, модель и поколение автомобиля. Сравните маркировки ДВС, объём и тип топлива. Проверьте совместимость по VIN.',body,
      {generation:{name,trail:mainTrail,links:pages.map(p=>[label(p),dir+file(p)])}})
  }
  function row({item,code,kind,tip},car) {
    const href=item?.url
    const img=item?.gallery[0]
    const photo=img?`<picture>${img.avif?'<source type="image/avif" srcset="../'+img.avif+'">':''}<img src="../${img.webp}" alt="${esc(img.alt)}" width="${img.width}" height="${img.height}" decoding="async"></picture>`:'<small>Фото по запросу</small>'
    const status=item?.status||'Уточнить наличие'
    const label=`<span class="gen-photo">${photo}</span><span>ДВС ${esc(code)}</span>`
    const product=href?`<a href="${href}" class="gen-product">${label}</a>`:`<span class="gen-product">${label}</span>`
    const action=href?`<a href="${href}" aria-label="Подробнее о ДВС ${esc(code)}">Подробнее →</a>`:
      `<button type="button" data-vehicle="${esc(car)}" aria-label="Подобрать ${esc(code)} по VIN">Подбор по VIN</button>`
    return `<tr data-engine="${esc(code)}" data-kind="${esc(kind)}">
      <th scope="row">${product}</th>
      <td class="gen-type">${esc(kind)}</td>
      <td class="gen-ver">${esc(tip)}</td>
      <td class="gen-stock"><span class="${status==='В наличии'?'gen-ready':'gen-check'}">${esc(status)}</span></td>
      <td class="gen-price">${item && hasPrice(item)?money(item.price):'По запросу'}</td>
      <td class="gen-open">${action}</td>
    </tr>`
  }
  function render(page){
    index(page)
    for(const p of pages){
      const car=label(p), path=dir+file(p), name='Контрактные двигатели '+car
      const trail=[...mainTrail],brandPath=brandFile(p.brand)
      if(brandPath)trail.push([brandName(p.brand),dir+brandPath])
      trail.push([p.model+' '+p.generation,path])
      const models=pages.filter(o=>group(o)===group(p)).sort((a,b)=>a.slug.localeCompare(b.slug,'en',{numeric:true}))
      if(!p.engines.length||!p.sources.length||new Set(p.engines.map(e=>e[0])).size!==p.engines.length)
        throw Error('Empty or repeated engines '+car)
      // Preserve specs even when there is no SKU to link to. Never fabricate a product or a URL.
      const variants=p.variants.flatMap(({spec:[code,volume,fuel,detail],items})=>{
        const kind=liters(volume)+' · '+fuel
        if(!items.size)return [{code,kind,tip:detail}]
        return [...items].map(item=>{
          if(item.fuel && item.fuel!==fuel)throw Error('Fuel mismatch '+car+' '+code)
          const tip=items.size>1?[detail,item.mileage,item.origin,'Арт. '+item.sku].filter(Boolean).join(' · '):detail
          return {item,code,kind,tip}
        })
      })
      const kinds=[...new Set(variants.map(v=>v.kind))]
      const volumes=[...new Set(p.engines.map(e=>e[1]))].sort().join(', ')
      const spec=volumes.length<=10?' '+volumes:''
      const prices=p.offers.filter(hasPrice)
      const title=prices.length?'Купить контрактный двигатель '+car+spec+' — '+(prices.length===1?'цена':'цены'):
        'Контрактные двигатели '+car+spec+' — подбор по VIN'
      const codes=p.engines.map(e=>e[0]).join(', ')
      const details=prices.length===variants.length && p.offers.every(item=>item.gallery.length)
        ? 'Фото, цены, наличие и проверка совместимости по VIN.'
        : 'Характеристики, различия версий и проверка совместимости по VIN.'
      const desc='Контрактные двигатели '+car+' в каталоге Agregatka. '+codes+'. '+details
      const filters=kinds.length>1?`<div class="gen-filters" role="group" aria-label="Объём и топливо" hidden>
        <button type="button" data-filter="" aria-pressed="true">Все варианты</button>
        ${kinds.map(t=>'<button type="button" data-filter="'+esc(t)+'" aria-pressed="false">'+esc(t)+'</button>').join('')}
        </div><span class="sr-only" role="status"></span>`:''
      const terms=[...new Set(p.offers.map(warrantyText))]
      const docs=terms.length===1 && terms[0] && variants.length===p.offers.length?esc(terms[0])+'. ':
        'Запросите перечень документов и срок гарантии для выбранного двигателя. '
      const relatives=models.length>1?'<nav class="gen-siblings" aria-label="Поколение '+esc(group(p))+'"><span>Поколение</span>'+models.map(o=>o.slug===p.slug?'<b aria-current="page">'+esc(o.generation)+'</b>':'<a href="'+file(o)+'">'+esc(o.generation)+'</a>').join('')+'</nav>':''
      const body=`<main class="gen-page">
      ${breadcrumb(trail)}
      <div class="gen-heading"><h1>${esc(name)}</h1>${relatives}</div>
      <p class="gen-intro">${esc(p.intro)}</p>
      <section class="gen-comparison" aria-labelledby="engines-title">
        <div class="gen-top"><h2 id="engines-title">${!prices.length?'Маркировки и характеристики':variants.length===1?'Двигатель и цена':'Двигатели и цены'}</h2>${filters}</div>
        <table class="gen-table" aria-labelledby="engines-title">
        <thead><tr><th scope="col">Двигатель</th><th scope="col">Объём и топливо</th><th scope="col">Особенности версии</th><th scope="col">Наличие</th><th scope="col">Цена</th><th scope="col"><span class="sr-only">Карточка</span></th></tr></thead>
        <tbody>${variants.map(v=>row(v,car)).join('\n')}</tbody></table>
        <div class="gen-request"><div><h2>Не знаете маркировку?</h2><p>Пришлите VIN или номер кузова. Сверим двигатель, коробку и привод для ${esc(car)}.</p></div>${vin(car)}</div>
      </section>
      <div class="gen-lower">
        <section class="gen-details"><h2>Что проверить перед заказом</h2>
          <p>${esc(p.tip)}</p>
          <a href="../baza-znaniy/sovmestimost-dvigatelya.html">Как проверить совместимость →</a>
          <h3>Комплектация</h3><p>Сравните список навесного оборудования с тем, что хотите заменить. До оплаты запросите фотографии и уточните, какие детали останутся на моторе.</p>
          <a href="../baza-znaniy/komplektaciya-dvs.html">Что входит в комплект →</a>
        </section>
        <section class="gen-faq"><h2>Частые вопросы</h2>
          <details open><summary>${esc(p.question)}</summary><p>${esc(p.answer)}</p></details>
          <details><summary>Как узнать маркировку двигателя?</summary><p>Посмотрите модель двигателя в ПТС, если она указана. Сверьте её с надписью на блоке. Если мотор уже меняли, пришлите фото маркировки вместе с VIN или номером кузова.</p></details>
          <details><summary>Какие документы и гарантия у двигателя?</summary><p>${docs}Перед заказом уточните, с какой даты идёт срок и какие условия установки нужно соблюдать.</p></details>
          <details><summary>Как узнать стоимость доставки?</summary><p>Выберите город, комплектацию и перевозчика. Двигатель отправляем в жёсткой обрешётке и страхуем на полную стоимость.</p><a href="../dostavka.html">Рассчитать доставку →</a></details>
        </section>
      </div>
      ${nav(p.brand,p)}
      </main>`
      const cover=p.offers.find(item=>item.gallery.length)?.gallery[0]
      const links=variants.map(({code,item})=>['ДВС '+code,item && dir+item.url])
      page(path,title,desc,body,{generation:{name,trail,cover,links}})
    }
  }
  return {render,nav,hub,pages,byOffer,paths:paths.map(f=>dir+f)}
}
