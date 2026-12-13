function normalizeCatalogText(value) {
    return String(value || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, '');
}

function catalogTerms(query) {
    return query.trim().split(/\s+/).map(normalizeCatalogText).filter(Boolean);
}

let vehicleIndex;
function loadVehicleIndex() {
    if (!vehicleIndex) {
        vehicleIndex = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'assets/vehicles/search-index.js';
            script.onload = () => resolve(window.vehicleSearchRows.map(([make, model, gen, url, variants, codes = []]) => ({
                title: [make, model, gen].filter(Boolean).join(' · '), url,
                vehicle: normalizeCatalogText([make, model, gen].join(' ')),
                variants: variants.map(normalizeCatalogText),
                codes: codes.map(normalizeCatalogText)
            })));
            script.onerror = () => { vehicleIndex = null; script.remove(); reject(); };
            document.head.append(script);
        });
    }
    return vehicleIndex;
}

let searchRevision = 0;
let searchTimer;
function showReferenceResults(terms) {
    const revision = ++searchRevision;
    clearTimeout(searchTimer);
    const panel = document.getElementById('referenceResults');
    panel.replaceChildren();
    panel.hidden = !terms.length;
    if (!terms.length) return;
    panel.textContent = 'Поиск в справочнике…';
    searchTimer = setTimeout(async () => {
        try {
            const index = await loadVehicleIndex();
            if (revision !== searchRevision) return;
            const matches = index.filter(row => {
                const rest = terms.filter(t => !row.vehicle.includes(t));
                return !rest.length || row.variants.some(v => rest.every(t => v.includes(t))) ||
                    row.codes.some(code => terms.every(t => code.includes(t)));
            });
            panel.textContent = 'В справочнике найдено: ' + matches.length;
            const list = document.createElement('ul');
            const more = document.createElement('button');
            more.type = 'button';
            more.textContent = 'Показать ещё';
            let offset = 0;
            function appendPage() {
                for (const row of matches.slice(offset, offset + 12)) {
                    const link = document.createElement('a');
                    link.textContent = row.title;
                    link.href = 'spravochnik/' + row.url;
                    link.className = 'text-blue-700 underline';
                    const item = document.createElement('li');
                    item.append(link);
                    if (row.codes.length) {
                        const codes = document.createElement('span');
                        codes.textContent = ' — двигатели: ' + row.codes.join(', ');
                        item.append(codes);
                    }
                    list.append(item);
                }
                offset += 12;
                more.hidden = offset >= matches.length;
            }
            more.onclick = appendPage;
            panel.append(list, more);
            appendPage();
        } catch {
            if (revision === searchRevision) panel.textContent = 'Не удалось загрузить справочник. Повторите поиск.';
        }
    }, 150);
}
