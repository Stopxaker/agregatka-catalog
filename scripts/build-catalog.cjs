// Run with node scripts/build-catalog.cjs after editing inventory or vehicle data.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
process.chdir(path.join(__dirname, '..'));
const read = file => fs.readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file).replace(/^\uFEFF/, ''));
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const products = vm.runInNewContext(read('assets/js/inventory.js') + '; enginesData').filter(e => e.type !== 'transmission');
const brands = json('assets/vehicles/index.json');
const analytics = read('privacy-policy.html').split('<!-- Yandex.Metrika counter -->')[1].split('</head>')[0];
const home = read('index.html');
const homeHeader = home.split('<!-- Top Bar / Header -->')[1].split('</header>')[0] + '</header>';
const homeFooter = home.split('<!-- Footer -->')[1].split('</footer>')[0] + '</footer>';
const price = e => typeof e.price === 'number' ? e.price.toLocaleString('ru-RU') + ' ₽' : 'Цена по запросу';
const productFile = e => e.id.toLowerCase() + '.html';
const words = text => ' ' + text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim() + ' ';
function productsForModel(make, model) {
    const makeName = words(make);
    const modelName = words(model);
    if (!modelName.trim()) return [];
    return products.filter(e => {
        const brandsAndModels = words(e.brand + ' ' + e.models);
        return brandsAndModels.includes(makeName) && words(e.models).includes(modelName);
    });
}
function page(file, title, body) {
    const root = '../'.repeat(file.split('/').length - 1);
    fs.mkdirSync(path.dirname(file), {recursive:true});
    const header = homeHeader
        .replaceAll('src="assets/', `src="${root}assets/`)
        .replace('href="#"', `href="${root}index.html"`)
        .replace('href="#catalog"', `href="${root}dvigateli/index.html#catalog"`)
        .replace('href="#diagnostics"', `href="${root}index.html#diagnostics"`)
        .replace('href="#reviews"', `href="${root}index.html#reviews"`)
        .replace('href="dostavka.html"', `href="${root}dostavka.html"`)
        .replace("onclick=\"openCallbackModal('Подбор по VIN')\"", `onclick="location.href='${root}index.html#engine-request=Подбор%20по%20VIN'"`);
    const footer = homeFooter
        .replaceAll('href="#catalog"', `href="${root}dvigateli/index.html#catalog"`)
        .replaceAll('href="privacy-policy.html"', `href="${root}privacy-policy.html"`)
        .replaceAll('href="personal-data-consent.html"', `href="${root}personal-data-consent.html"`);
    const isEngineCatalog = file === 'dvigateli/index.html';
    const catalogDataScript = isEngineCatalog ? `<script src="${root}assets/vehicles/search-index.js"></script>` : '';
    const catalogMarkup = isEngineCatalog ? body.slice(0, body.lastIndexOf('<script>')) + body.slice(body.lastIndexOf('</script>') + 9) : body;
    const mainContent = isEngineCatalog ? `${catalogMarkup}<script src="${root}assets/js/engine-catalog.js"></script>` : `<h1>${esc(title)}</h1><form action="${root}index.html#catalog" role="search"><label>Поиск по каталогу <input type="search" name="q" required placeholder="Маркировка или автомобиль"></label> <button>Найти</button></form>${body}`;
    const mainClass = isEngineCatalog ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10';
    const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — Agregatka</title><link rel="icon" href="${root}assets/images/favicon-engine.png"><link rel="stylesheet" href="${root}assets/css/base.css?v=20261210-analytics"><link rel="stylesheet" href="${root}assets/css/forms.css?v=20261210-all-captcha"><link rel="stylesheet" href="${root}assets/css/contact-dock.css?v=20261210-contact-dock-2"><script src="https://cdn.tailwindcss.com"></script><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet"><link rel="stylesheet" href="${root}assets/css/catalog.css">${catalogDataScript}<style>header{display:block;max-width:none;margin:0;padding:0;border:0;background:transparent}footer{max-width:none;margin:0;padding:0;border:0;background:transparent;font-size:inherit}main{max-width:1280px}</style>
${analytics.replace('src="assets/', 'src="'+root+'assets/')}</head>
<body class="antialiased selection:bg-[#2563EB] selection:text-white">${header}<main class="${mainClass}">${mainContent}</main>${footer}</body></html>`;
    fs.writeFileSync(file, html.replace(/[ \t]+(?=\r?\n)/g, ''));
}
function request(label) {
    return '../index.html#engine-request=' + encodeURIComponent(label);
}
for (const e of products) {
    const details = Object.entries({'Артикул':e.id,'Применимость':e.models,'Объём':e.volume,'Топливо':e.fuel,'Пробег':e.mileage,'Страна вывоза':e.origin,'Склад':e.warehouse,'Компрессия':e.compression?.length ? e.compression.join(' / ')+' бар' : 'Уточняется','Эндоскопия':e.endoscopy,'Комплектация':e.completeness,'Документы и гарантия':e.docs});
    page('dvigateli/'+productFile(e), 'Двигатель '+e.code, `<p>${esc(e.brand)} · ${esc(e.status)}</p><p class="price">${esc(price(e))}</p><a class="cta" href="${esc(request('Запрос двигателя '+e.code+' ('+e.id+')'))}">Запросить двигатель</a>
<div class="photos">${(e.photos || []).map((f,i)=>`<a href="../${esc(f)}"><img loading="lazy" src="../${esc(f)}" alt="${esc(e.code)}, фото ${i+1}"></a>`).join('')}</div><dl>${details.filter(([,v])=>v).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')}</dl>`);
}
const catalogBrands = [...new Set(products.map(e => e.brand).filter(Boolean))].sort((a,b) => a.localeCompare(b, 'ru'));
const catalogMinPrice = Math.min(...products.map(e => e.price).filter(Number.isFinite));
const catalogMaxPrice = Math.max(...products.map(e => e.price).filter(Number.isFinite));
const catalogCards = products.map(e => {
    const image = e.thumbnail || e.photos?.[0] || '';
    const searchContent = Object.entries(e).map(([key,value]) => key + ' ' + (Array.isArray(value) ? value.join(' ') : value)).join(' ');
    return `<article class="engine-card" data-search="${esc(searchContent)}" data-code="${esc(e.code)}" data-brand="${esc(e.brand)}" data-models="${esc(e.models)}" data-status="${esc(e.status)}" data-fuel="${esc(e.fuel)}" data-price="${Number(e.price) || 0}">
        <a class="engine-card__image" href="${esc(productFile(e))}" aria-label="Открыть двигатель ${esc(e.code)}">${image ? `<img src="../${esc(image)}" alt="Двигатель ${esc(e.code)}" loading="lazy">` : '<span class="engine-card__placeholder">Фото скоро появится</span>'}</a>
        <div class="engine-card__body"><div class="engine-card__meta"><span class="engine-card__status">${esc(e.status || 'Уточняйте наличие')}</span><span>Арт. ${esc(e.id)}</span></div>
        <a class="engine-card__title" href="${esc(productFile(e))}">Двигатель ${esc(e.code)}${e.volume ? ` · ${esc(e.volume)}` : ''}</a>
        <p class="engine-card__fitment">${esc(e.brand || '')}${e.brand && e.models ? ' · ' : ''}${esc(e.models || 'Применимость уточняйте по VIN')}</p>
        <div class="engine-card__bottom"><strong>${esc(price(e))}</strong><a class="engine-card__button" href="${esc(request('Запрос двигателя '+e.code+' ('+e.id+')'))}">Запросить</a></div></div></article>`;
}).join('');
const catalogBody = `<section class="engine-catalog" aria-label="Каталог двигателей">
    <div id="catalog" class="catalog-heading"><div><p class="catalog-eyebrow">AGREGATKA · КОНТРАКТНЫЕ ДВС</p><h1>Каталог двигателей</h1><p>Подберите двигатель по маркировке или автомобилю</p></div></div>
    <section id="vehicle-picker" class="vehicle-picker" aria-labelledby="vehicle-picker-title"><div class="vehicle-picker__heading"><div><span class="catalog-eyebrow">ПОИСК ПО СПРАВОЧНИКУ</span><h2 id="vehicle-picker-title">Подбор по автомобилю</h2><p>Выберите марку, модель и поколение — покажем двигатели из каталога, подходящие по справочным данным.</p></div></div><div class="vehicle-picker__fields"><label>Марка<select id="vehicle-make"><option value="">Загрузка справочника…</option></select></label><label>Модель<select id="vehicle-model" disabled><option value="">Сначала выберите марку</option></select></label><label>Поколение<select id="vehicle-generation" disabled><option value="">Сначала выберите модель</option></select></label><button id="vehicle-search" type="button" disabled>Подобрать</button></div><div id="vehicle-results" class="vehicle-results" aria-live="polite" hidden></div></section>
    <form class="catalog-search" id="engine-search" role="search"><label class="sr-only" for="engine-query">Маркировка двигателя или автомобиль</label><input id="engine-query" type="search" placeholder="Например, MR20DE, Nissan Qashqai" autocomplete="off"><button type="submit">Найти</button></form><div id="reference-matches" class="reference-matches" aria-live="polite" hidden></div>
    <div class="catalog-toolbar"><div><strong id="engine-count">${products.length}</strong> двигателей в каталоге</div><label>Сортировка <select id="engine-sort"><option value="default">По умолчанию</option><option value="price-asc">Сначала дешевле</option><option value="price-desc">Сначала дороже</option><option value="name">По маркировке</option></select></label></div>
    <div class="catalog-layout"><aside class="catalog-filters" aria-label="Фильтры каталога">
        <details open><summary>Марка автомобиля / двигателя</summary><div class="filter-options">${catalogBrands.map(brand=>`<label><input type="checkbox" name="brand" value="${esc(brand)}"><span>${esc(brand)}</span><small>${products.filter(e=>e.brand===brand).length}</small></label>`).join('')}</div></details>
        <details open><summary>Цена</summary><div class="price-filter"><label>От <input id="price-min" type="number" min="0" value="${catalogMinPrice}" aria-label="Цена от"></label><label>До <input id="price-max" type="number" min="0" value="${catalogMaxPrice}" aria-label="Цена до"></label></div></details>
        <details open><summary>Наличие</summary><label class="single-filter"><input id="in-stock" type="checkbox"><span>Только в наличии</span></label></details>
        <details><summary>Топливо</summary><div class="filter-options">${[...new Set(products.map(e=>e.fuel).filter(Boolean))].sort().map(fuel=>`<label><input type="checkbox" name="fuel" value="${esc(fuel)}"><span>${esc(fuel)}</span></label>`).join('')}</div></details>
        <button class="filter-reset" id="filter-reset" type="button">Сбросить фильтры</button>
    </aside><div class="catalog-results"><div class="engine-grid" id="engine-grid">${catalogCards}<div class="catalog-empty" id="catalog-empty" hidden>По вашему запросу ничего не найдено. Попробуйте изменить фильтры.</div></div></div></div>
    </section>
    <style>
    main:has(.engine-catalog){max-width:none;padding:0;}
    .engine-catalog{max-width:1600px;margin:auto;padding:44px clamp(18px,4vw,64px) 70px;color:#142338}.catalog-heading{margin-bottom:26px}.catalog-eyebrow{margin:0 0 8px;color:#2563eb;font-weight:750;font-size:.8rem;letter-spacing:.12em}.catalog-heading h1{margin:0;font-size:clamp(2rem,4vw,3.25rem);letter-spacing:-.04em}.catalog-heading p:last-child{margin:8px 0 0;color:#64748b}.catalog-search{display:flex;gap:10px;padding:8px;border:1px solid #d7e0ec;border-radius:16px;background:white;box-shadow:0 8px 28px #1423380c}.catalog-search input{min-width:0;flex:1;border:0;outline:0;background:transparent;padding:12px 16px;font:inherit}.catalog-search button{border:0;border-radius:12px;background:#2563eb;color:#fff;font:inherit;font-weight:700;padding:12px 30px;cursor:pointer}.vehicle-picker{margin:0 0 32px;padding:22px;border:1px solid #dce3ef;border-radius:16px;background:linear-gradient(135deg,#fff,#f7faff)}.vehicle-picker__heading h2{margin:0;font-size:1.35rem}.vehicle-picker__heading p{margin:6px 0 18px;color:#64748b;font-size:.9rem}.vehicle-picker__fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) auto;align-items:end;gap:12px}.vehicle-picker__fields label{display:grid;gap:6px;color:#64748b;font-size:.82rem}.vehicle-picker__fields select{width:100%;min-width:0;padding:11px 12px;border:1px solid #dce3ef;border-radius:10px;background:#fff;color:#142338;font:inherit}.vehicle-picker__fields button{border:0;border-radius:10px;padding:12px 22px;background:#2563eb;color:#fff;font:inherit;font-weight:700;cursor:pointer}.vehicle-picker__fields button:disabled{opacity:.45;cursor:not-allowed}.vehicle-results{margin-top:16px;padding:14px;border:1px solid #dce3ef;border-radius:10px;background:white;color:#475569}.vehicle-results strong{display:block;margin-bottom:8px;color:#142338}.vehicle-results a{display:inline-block;margin:4px 8px 4px 0;color:#2563eb}.catalog-toolbar{display:flex;justify-content:space-between;align-items:center;gap:16px;margin:28px 0 18px;padding-bottom:16px;border-bottom:1px solid #dce3ef;color:#64748b}.catalog-toolbar strong{color:#142338}.catalog-toolbar label{display:flex;align-items:center;gap:10px}.catalog-toolbar select{border:1px solid #dce3ef;border-radius:9px;padding:9px 12px;background:white;color:#142338;font:inherit}.catalog-layout{display:grid;grid-template-columns:270px minmax(0,1fr);gap:28px}.catalog-filters{align-self:start;background:#fff;border:1px solid #dce3ef;border-radius:14px;padding:8px 16px}.catalog-filters details{margin:0;padding:14px 0;border:0;border-bottom:1px solid #e8edf4;border-radius:0}.catalog-filters summary{font-weight:700;color:#26364b;list-style:none}.catalog-filters summary::-webkit-details-marker{display:none}.catalog-filters summary:after{content:'⌄';float:right;color:#64748b}.filter-options{display:grid;gap:10px;padding-top:14px}.filter-options label,.single-filter{display:flex;align-items:center;gap:9px;color:#475569;font-size:.9rem}.filter-options input,.single-filter input{accent-color:#2563eb}.filter-options small{margin-left:auto;color:#94a3b8}.price-filter{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding-top:14px}.price-filter label{font-size:.78rem;color:#64748b}.price-filter input{width:100%;margin-top:5px;padding:8px;border:1px solid #dce3ef;border-radius:8px;font:inherit}.single-filter{padding:14px 0 2px}.filter-reset{width:100%;margin:14px 0 6px;border:0;background:none;color:#2563eb;font:inherit;cursor:pointer}.engine-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid #e2e8f0;border-left:1px solid #e2e8f0}.engine-card{min-width:0;display:flex;flex-direction:column;background:#fff;border-right:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0}.engine-card__image{height:230px;display:flex;align-items:center;justify-content:center;padding:20px;background:#fff}.engine-card__image img{width:100%;height:100%;object-fit:contain}.engine-card__placeholder{color:#94a3b8}.engine-card__body{display:flex;flex:1;flex-direction:column;padding:16px 18px 20px}.engine-card__meta{display:flex;justify-content:space-between;gap:8px;color:#94a3b8;font-size:.78rem}.engine-card__status{color:#059669}.engine-card__title{display:block;margin-top:14px;color:#142338;text-decoration:none;font-size:1.05rem;font-weight:650;line-height:1.45}.engine-card__title:hover{color:#2563eb}.engine-card__fitment{min-height:3.2em;margin:8px 0 18px;color:#64748b;font-size:.88rem;line-height:1.55}.engine-card__bottom{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:auto}.engine-card__bottom strong{font-size:1.25rem}.engine-card__button{border:1px solid #dce3ef;border-radius:10px;padding:9px 12px;color:#2563eb;font-size:.85rem;font-weight:700;text-decoration:none}.engine-card[hidden]{display:none}.catalog-empty{grid-column:1/-1;padding:48px 20px;text-align:center;color:#64748b}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}@media(max-width:1100px){.engine-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:760px){.vehicle-picker__fields{grid-template-columns:1fr 1fr}.vehicle-picker__fields button{grid-column:1/-1}.catalog-layout{grid-template-columns:1fr}.catalog-filters{order:0}.engine-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.engine-card__image{height:190px}}@media(max-width:520px){.engine-catalog{padding-top:28px}.vehicle-picker{padding:16px}.vehicle-picker__fields{grid-template-columns:1fr}.vehicle-picker__fields button{grid-column:auto}.catalog-search{gap:4px}.catalog-search input{padding:10px 8px;font-size:.9rem}.catalog-search button{padding:10px 15px}.catalog-toolbar{align-items:flex-start;flex-direction:column}.engine-grid{grid-template-columns:1fr}.engine-card__image{height:230px}}
    .reference-matches{margin:12px 0 28px;padding:16px 18px;border:1px solid #dce3ef;border-radius:12px;background:#fff;color:#475569}.reference-matches__title{margin:0 0 10px;font-weight:700;color:#142338}.reference-matches__list{display:grid;gap:10px;margin:0;padding:0;list-style:none}.reference-matches__list li{padding-bottom:10px;border-bottom:1px solid #edf1f6}.reference-matches__list li:last-child{border-bottom:0;padding-bottom:0}.reference-matches__list a{color:#2563eb;font-weight:650}.reference-matches__variants{display:block;margin-top:4px;color:#64748b;font-size:.88rem}.reference-matches__more{margin-top:12px;color:#64748b;font-size:.85rem}
    </style>
    <script>
    (()=>{const grid=document.getElementById('engine-grid'),cards=[...grid.querySelectorAll('.engine-card')],query=document.getElementById('engine-query'),count=document.getElementById('engine-count'),empty=document.getElementById('catalog-empty'),make=document.getElementById('vehicle-make'),model=document.getElementById('vehicle-model'),generation=document.getElementById('vehicle-generation'),vehicleResults=document.getElementById('vehicle-results');let rows=[],selectedCodes=null;const normalize=value=>String(value||'').normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('ru').replace(/[^\p{L}\p{N}]+/gu,'');const checked=name=>[...document.querySelectorAll('input[name="'+name+'"]:checked')].map(x=>normalize(x.value));function apply(){const terms=query.value.trim().split(/\s+/).map(normalize).filter(Boolean),brands=checked('brand'),fuels=checked('fuel'),min=Number(document.getElementById('price-min').value)||0,max=Number(document.getElementById('price-max').value)||Infinity,stock=document.getElementById('in-stock').checked;let visible=0;cards.forEach(card=>{const text=normalize(card.dataset.search),price=Number(card.dataset.price);const show=terms.every(term=>text.includes(term))&&(!selectedCodes||selectedCodes.some(code=>normalize(card.dataset.code)===normalize(code)))&&(!brands.length||brands.some(x=>normalize(card.dataset.brand)===x))&&(!fuels.length||fuels.includes(normalize(card.dataset.fuel)))&&price>=min&&price<=max&&(!stock||card.dataset.status.toLowerCase().includes('налич'));card.hidden=!show;if(show)visible++});const sort=document.getElementById('engine-sort').value;cards.sort((a,b)=>sort==='price-asc'?Number(a.dataset.price)-Number(b.dataset.price):sort==='price-desc'?Number(b.dataset.price)-Number(a.dataset.price):sort==='name'?a.dataset.code.localeCompare(b.dataset.code,'ru'):0).forEach(card=>grid.insertBefore(card,empty));count.textContent=visible;empty.hidden=visible!==0}function options(select,values,placeholder){select.replaceChildren(new Option(placeholder,''),...values.map(value=>new Option(value,value)));select.disabled=!values.length}function fillModels(){const makes=[...new Set(rows.map(row=>row[0]))].sort((a,b)=>a.localeCompare(b,'ru'));options(make,makes,'Выберите марку');model.disabled=true;generation.disabled=true;document.getElementById('vehicle-search').disabled=true}function fillModelList(){const values=[...new Set(rows.filter(row=>row[0]===make.value).map(row=>row[1]))].sort((a,b)=>a.localeCompare(b,'ru'));options(model,values,'Выберите модель');options(generation,[],'Сначала выберите модель');document.getElementById('vehicle-search').disabled=true}function fillGenerations(){const values=[...new Set(rows.filter(row=>row[0]===make.value&&row[1]===model.value).map(row=>row[2]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));options(generation,values,'Выберите поколение');document.getElementById('vehicle-search').disabled=!values.length}make.addEventListener('change',fillModelList);model.addEventListener('change',fillGenerations);generation.addEventListener('change',()=>document.getElementById('vehicle-search').disabled=!generation.value);document.getElementById('vehicle-search').addEventListener('click',()=>{const row=rows.find(r=>r[0]===make.value&&r[1]===model.value&&r[2]===generation.value);if(!row)return;selectedCodes=row[5]?.length?row[5]:null;vehicleResults.hidden=false;vehicleResults.replaceChildren();const heading=document.createElement('strong');heading.textContent=[row[0],row[1],row[2]].filter(Boolean).join(' · ');vehicleResults.append(heading);if(selectedCodes){vehicleResults.append(document.createTextNode('Двигатели по справочнику: '));selectedCodes.forEach((code,index)=>{if(index)vehicleResults.append(document.createTextNode(', '));const link=document.createElement('a');link.textContent=code;link.href='#'+encodeURIComponent(code);link.onclick=event=>{event.preventDefault();query.value=code;selectedCodes=null;apply();document.getElementById('engine-grid').scrollIntoView({behavior:'smooth'})};vehicleResults.append(link)});query.value='';}else{vehicleResults.append(document.createTextNode('Для этой модификации нет прямого соответствия в наличии. Напишите нам для проверки по VIN.'));}apply();document.getElementById('engine-grid').scrollIntoView({behavior:'smooth'})});document.getElementById('engine-search').addEventListener('submit',e=>{e.preventDefault();selectedCodes=null;apply()});query.addEventListener('input',()=>{selectedCodes=null;apply()});document.querySelectorAll('.catalog-filters input').forEach(el=>el.addEventListener('input',apply));document.getElementById('engine-sort').addEventListener('change',apply);document.getElementById('filter-reset').addEventListener('click',()=>{document.querySelectorAll('.catalog-filters input[type="checkbox"]').forEach(x=>x.checked=false);document.getElementById('price-min').value='${catalogMinPrice}';document.getElementById('price-max').value='${catalogMaxPrice}';query.value='';selectedCodes=null;apply()});const script=document.createElement('script');script.src='../assets/vehicles/search-index.js';script.onload=()=>{rows=window.vehicleSearchRows||[];fillModels()};script.onerror=()=>{options(make,[],'Справочник временно недоступен')};document.head.append(script)})();
    </script>`;
const attribution='<p class="credit">Источник: <a href="https://github.com/gor3a/vehicle-makes-models">vehicle-makes-models</a>, autoevolution.com. Данные сгруппированы по автомобилям. <a href="../assets/vehicles/LICENSE-DATA.txt">ODbL 1.0</a> · <a href="../assets/vehicles/index.json">Данные по маркам (JSON)</a></p>';
fs.writeFileSync('spravochnik/index.html', '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=../dvigateli/index.html#vehicle-picker"><link rel="canonical" href="../dvigateli/index.html#vehicle-picker"><title>Справочник объединён с каталогом ДВС — Agregatka</title></head><body><p>Справочник автомобилей теперь находится в <a href="../dvigateli/index.html#vehicle-picker">едином каталоге ДВС</a>.</p><script>location.replace("../dvigateli/index.html#vehicle-picker")</script></body></html>');
const searchRows = [];
for(const brand of brands) {
    const data=json('assets/vehicles/'+brand.file);
    const rows=typeof data[0] === 'string' ? [data] : data;
    const models=Map.groupBy(rows, r=>r[0]);
    let body='<p>Выберите модель, затем поколение и модификацию для подбора двигателя.</p>';
    for(const [model,items] of models) {
        body+='<details><summary>'+esc(model)+'</summary>';
        const candidates = productsForModel(brand.name, model);
        if (candidates.length) {
            body += '<p>Двигатели из каталога для этой модели (совместимость уточняется по VIN): ' +
                candidates.map(e => '<a href="../dvigateli/' + esc(productFile(e)) + '">' + esc(e.code) + '</a>').join(', ') + '</p>';
        }
        for(const [generation,variants] of Map.groupBy(items,r=>r[1])) {
            const anchor = 'g-' + searchRows.length;
            const matchingProducts = productsForModel(brand.name, model);
            const generationText = words(generation);
            const generationProducts = matchingProducts.filter(e =>
                !generationText.trim() || words(e.models).includes(generationText.trim())
            );
            searchRows.push([brand.name, model, generation, brand.file.replace('.json','.html')+'#'+anchor, [...new Set(variants.map(r=>r[2]).filter(Boolean))], [...new Set(generationProducts.map(e=>e.code))]]);
            body+='<details id="'+anchor+'"><summary>'+esc(generation || 'Поколение уточняется')+'</summary><ul>';
            if (generationProducts.length) {
                body += '<li><strong>Маркировки двигателей из каталога:</strong> ' + generationProducts.map(e => '<a href="../dvigateli/' + esc(productFile(e)) + '">' + esc(e.code) + '</a>').join(', ') + '</li>';
            }
            for(const label of new Set(variants.map(r=>r[2]).filter(Boolean))) {
                const subject=['Подбор двигателя',brand.name,model,generation,label].filter(Boolean).join(' · ');
                body+=`<li>${esc(label)} · <a href="${esc(request(subject))}">Подобрать по VIN</a></li>`;
            }
            body+='</ul></details>';
        }
        body+='</details>';
    }
    page('spravochnik/'+brand.file.replace('.json','.html'),brand.name+' — модели и двигатели',body+attribution+'<script>const target=document.getElementById(location.hash.slice(1));if(target?.matches("details")){target.parentElement.open=true;target.open=true;target.scrollIntoView()}</script>');
}
fs.writeFileSync('assets/vehicles/search-index.js', 'window.vehicleSearchRows='+JSON.stringify(searchRows)+';\n');
page('dvigateli/index.html', 'Каталог двигателей', catalogBody);
console.log(products.length+' product pages, '+brands.length+' makes');
