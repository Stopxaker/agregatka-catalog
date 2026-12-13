(() => {
    const grid = document.getElementById('engine-grid');
    if (!grid) return;

    const cards = [...grid.querySelectorAll('.engine-card')];
    const query = document.getElementById('engine-query');
    const count = document.getElementById('engine-count');
    const empty = document.getElementById('catalog-empty');
    const referenceMatches = document.getElementById('reference-matches');
    const make = document.getElementById('vehicle-make');
    const model = document.getElementById('vehicle-model');
    const generation = document.getElementById('vehicle-generation');
    const vehicleResults = document.getElementById('vehicle-results');
    const vehicleSearch = document.getElementById('vehicle-search');
    const rows = window.vehicleSearchRows || [];
    let selectedCodes = null;
    let referenceTimer;

    const normalize = value => String(value || '')
        .toLocaleLowerCase('ru')
        .replace(/ё/g, 'е')
        .replace(/[^a-zа-я0-9]+/gi, '');
    const termsFor = value => value.trim().split(' ').map(normalize).filter(Boolean);
    const checked = name => [...document.querySelectorAll(`input[name="${name}"]:checked`)]
        .map(input => normalize(input.value));
    const rowText = row => normalize([row[0], row[1], row[2], ...(row[4] || []), ...(row[5] || [])].join(' '));

    function applyFilters() {
        const terms = termsFor(query.value);
        const brands = checked('brand');
        const fuels = checked('fuel');
        const min = Number(document.getElementById('price-min').value) || 0;
        const max = Number(document.getElementById('price-max').value || Infinity);
        const stock = document.getElementById('in-stock').checked;
        let visible = 0;

        cards.forEach(card => {
            const text = normalize(card.dataset.search);
            const price = Number(card.dataset.price);
            const show = terms.every(term => text.includes(term))
                && (!selectedCodes || selectedCodes.some(code => normalize(card.dataset.code) === normalize(code)))
                && (!brands.length || brands.includes(normalize(card.dataset.brand)))
                && (!fuels.length || fuels.includes(normalize(card.dataset.fuel)))
                && (price > 0 ? price >= min && price <= max : (!document.getElementById('price-min').value && !document.getElementById('price-max').value))
                && (!stock || card.dataset.status.toLowerCase().includes('налич'));
            card.hidden = !show;
            if (show) visible++;
        });

        const sort = document.getElementById('engine-sort').value;
        cards.sort((a, b) => sort === 'price-asc' ? (Number(a.dataset.price) || Infinity) - (Number(b.dataset.price) || Infinity)
            : sort === 'price-desc' ? Number(b.dataset.price) - Number(a.dataset.price)
            : sort === 'name' ? a.dataset.code.localeCompare(b.dataset.code, 'ru') : 0)
            .forEach(card => grid.insertBefore(card, empty));
        count.textContent = visible;
        empty.hidden = visible !== 0;
    }

    function showReferenceMatches() {
        clearTimeout(referenceTimer);
        const terms = termsFor(query.value);
        referenceMatches.replaceChildren();
        referenceMatches.hidden = terms.length === 0;
        if (!terms.length) return;

        referenceTimer = setTimeout(() => {
            const matches = rows.filter(row => {
                const text = rowText(row);
                return terms.every(term => text.includes(term));
            });
            const modificationCount = matches.reduce((total, row) => total + (row[4] || []).length, 0);
            const title = document.createElement('p');
            title.className = 'reference-matches__title';
            title.textContent = `В справочнике найдено модификаций: ${modificationCount.toLocaleString('ru-RU')}`;
            const list = document.createElement('ul');
            list.className = 'reference-matches__list';

            matches.slice(0, 12).forEach(row => {
                const item = document.createElement('li');
                const link = document.createElement('a');
                link.href = `../spravochnik/${row[3]}`;
                link.textContent = [row[0], row[1], row[2]].filter(Boolean).join(' · ');
                item.append(link);
                const variants = document.createElement('span');
                variants.className = 'reference-matches__variants';
                variants.textContent = (row[4] || []).slice(0, 3).join(' · ')
                    + ((row[4] || []).length > 3 ? ` · и ещё ${(row[4].length - 3).toLocaleString('ru-RU')}` : '');
                item.append(variants);
                if (row[5]?.length) {
                    const stockCodes = document.createElement('span');
                    stockCodes.className = 'reference-matches__variants';
                    stockCodes.textContent = `Двигатели в каталоге: ${row[5].join(', ')}`;
                    item.append(stockCodes);
                }
                list.append(item);
            });

            referenceMatches.append(title, list);
            if (matches.length > 12) {
                const more = document.createElement('p');
                more.className = 'reference-matches__more';
                more.textContent = `Показаны первые 12 результатов из ${matches.length.toLocaleString('ru-RU')}. Уточните запрос, чтобы сузить поиск.`;
                referenceMatches.append(more);
            }
        }, 100);
    }

    function setOptions(select, values, placeholder) {
        select.replaceChildren(new Option(placeholder, ''), ...values.map(value => new Option(value, value)));
        select.disabled = values.length === 0;
    }

    function populateMakes() {
        const makes = [...new Set(rows.map(row => row[0]))].sort((a, b) => a.localeCompare(b, 'ru'));
        setOptions(make, makes, makes.length ? 'Выберите марку' : 'Справочник не загружен');
    }

    function populateModels() {
        const models = [...new Set(rows.filter(row => row[0] === make.value).map(row => row[1]))]
            .sort((a, b) => a.localeCompare(b, 'ru'));
        setOptions(model, models, 'Выберите модель');
        setOptions(generation, [], 'Сначала выберите модель');
        vehicleSearch.disabled = true;
        vehicleResults.hidden = true;
    }

    function populateGenerations() {
        const generations = [...new Set(rows.filter(row => row[0] === make.value && row[1] === model.value)
            .map(row => row[2]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru'));
        setOptions(generation, generations, 'Выберите поколение');
        vehicleSearch.disabled = true;
        vehicleResults.hidden = true;
    }

    function showVehicleMatch() {
        const row = rows.find(item => item[0] === make.value && item[1] === model.value && item[2] === generation.value);
        if (!row) return;

        selectedCodes = row[5] || [];
        vehicleResults.replaceChildren();
        vehicleResults.hidden = false;
        const heading = document.createElement('strong');
        heading.textContent = [row[0], row[1], row[2]].filter(Boolean).join(' · ');
        vehicleResults.append(heading);

        const variants = document.createElement('div');
        variants.textContent = `Модификации по справочнику (${(row[4] || []).length}): ${(row[4] || []).join(' · ') || 'нет данных'}`;
        vehicleResults.append(variants);
        if (selectedCodes.length) {
            const stock = document.createElement('div');
            stock.textContent = `Подходящие карточки каталога: ${selectedCodes.join(', ')}`;
            vehicleResults.append(stock);
        } else {
            const notice = document.createElement('div');
            notice.textContent = 'Карточки подходящих двигателей сейчас не добавлены в каталог. Напишите нам для проверки по VIN.';
            vehicleResults.append(notice);
        }
        applyFilters();
        grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    make.addEventListener('change', populateModels);
    model.addEventListener('change', populateGenerations);
    generation.addEventListener('change', () => { vehicleSearch.disabled = !generation.value; });
    vehicleSearch.addEventListener('click', showVehicleMatch);
    document.getElementById('engine-search').addEventListener('submit', event => event.preventDefault());
    query.addEventListener('input', () => {
        selectedCodes = null;
        applyFilters();
        showReferenceMatches();
    });
    document.querySelectorAll('.catalog-filters input').forEach(input => input.addEventListener('input', applyFilters));
    document.getElementById('engine-sort').addEventListener('change', applyFilters);
    document.getElementById('filter-reset').addEventListener('click', () => {
        document.querySelectorAll('.catalog-filters input[type="checkbox"]').forEach(input => { input.checked = false; });
        document.getElementById('price-min').value = document.getElementById('price-min').defaultValue;
        document.getElementById('price-max').value = document.getElementById('price-max').defaultValue;
        query.value = '';
        selectedCodes = null;
        vehicleResults.hidden = true;
        referenceMatches.hidden = true;
        applyFilters();
    });

    populateMakes();
    applyFilters();
})();
