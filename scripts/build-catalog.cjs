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
        .replace('href="#catalog"', `href="${root}index.html#catalog"`)
        .replace('href="#diagnostics"', `href="${root}index.html#diagnostics"`)
        .replace('href="#reviews"', `href="${root}index.html#reviews"`)
        .replace('href="dostavka.html"', `href="${root}dostavka.html"`)
        .replace("onclick=\"openCallbackModal('Подбор по VIN')\"", `onclick="location.href='${root}index.html#engine-request=Подбор%20по%20VIN'"`);
    const footer = homeFooter
        .replaceAll('href="privacy-policy.html"', `href="${root}privacy-policy.html"`)
        .replaceAll('href="personal-data-consent.html"', `href="${root}personal-data-consent.html"`);
    const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — Agregatka</title><link rel="icon" href="${root}assets/images/favicon-engine.png"><link rel="stylesheet" href="${root}assets/css/base.css?v=20261210-analytics"><link rel="stylesheet" href="${root}assets/css/forms.css?v=20261210-all-captcha"><link rel="stylesheet" href="${root}assets/css/contact-dock.css?v=20261210-contact-dock-2"><script src="https://cdn.tailwindcss.com"></script><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet"><link rel="stylesheet" href="${root}assets/css/catalog.css"><style>header{display:block;max-width:none;margin:0;padding:0;border:0;background:transparent}footer{max-width:none;margin:0;padding:0;border:0;background:transparent;font-size:inherit}main{max-width:1280px}</style>
${analytics.replace('src="assets/', 'src="'+root+'assets/')}</head>
<body class="antialiased selection:bg-[#2563EB] selection:text-white">${header}<main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10"><h1>${esc(title)}</h1><form action="${root}index.html#catalog" role="search"><label>Поиск по каталогу <input type="search" name="q" required placeholder="Маркировка или автомобиль"></label> <button>Найти</button></form>${body}</main>${footer}</body></html>`;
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
page('dvigateli/index.html', 'Двигатели Agregatka', '<ul class="cards">'+products.map(e=>`<li><a href="${esc(productFile(e))}">${esc(e.code)}</a><small>${esc(e.models)}</small><b>${esc(price(e))}</b></li>`).join('')+'</ul>');
const attribution='<p class="credit">Источник: <a href="https://github.com/gor3a/vehicle-makes-models">vehicle-makes-models</a>, autoevolution.com. Данные сгруппированы по автомобилям. <a href="../assets/vehicles/LICENSE-DATA.txt">ODbL 1.0</a> · <a href="../assets/vehicles/index.json">Данные по маркам (JSON)</a></p>';
page('spravochnik/index.html','Подбор двигателя по автомобилю','<p>Выберите марку автомобиля.</p><ul class="brands">'+brands.map(b=>`<li><a href="${esc(b.file.replace('.json','.html'))}">${esc(b.name)}</a></li>`).join('')+'</ul>'+attribution);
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
console.log(products.length+' product pages, '+brands.length+' makes');
