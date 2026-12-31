(() => {
    const get = id => document.getElementById(id);
    const city = get('calcCity');
    const cargo = get('calcWeight');
    const buttons = Array.from(document.querySelectorAll('.carrier-btn'));
    const links = document.querySelectorAll('body[data-page="home"] a[href="dostavka.html"]');
    const price = get('deliveryPrice');
    const days = get('deliveryDays');
    const selected = field => field.options[field.selectedIndex];

    // Keep the full descriptions for requests when only the short labels fit the screen.
    const narrow = window.matchMedia('(max-width: 400px)');
    function labelCargo() {
        for (const option of cargo.options) {
            if (option.dataset.short) option.label = narrow.matches ? option.dataset.short : option.textContent;
        }
    }
    labelCargo();
    narrow.addEventListener('change', labelCargo);

    function chooseCarrier(button) {
        for (const item of buttons) {
            item.classList.toggle('active', item === button);
            item.setAttribute('aria-pressed', String(item === button));
        }
    }

    function calculate() {
        const route = selected(city);
        const load = selected(cargo);
        const company = buttons.find(b => b.getAttribute('aria-pressed') === 'true');
        const gearbox = load.value === 'transmission';
        // Never attach an engine estimate or its SKU to a separate gearbox (or vice versa).
        if (offer && gearbox !== (offer.dataset.cargo === 'transmission')) clearProduct();
        if (gearbox) {
            price.textContent = 'По запросу';
            days.textContent = 'Тариф на доставку КПП устанавливает перевозчик. Стоимость и срок уточним в ТК «' + company.textContent.trim() + '».';
        } else {
            const amount = Math.round(load.dataset.base * route.dataset.factor * company.dataset.factor / 100) * 100;
            price.textContent = amount.toLocaleString('ru-RU') + ' ₽';
            days.textContent = 'Срок в пути: ' + route.dataset.days + ' (включая обрешётку)';
        }
        // Only public identifiers travel between pages. Rates and labels always come from the template.
        if (links.length) {
            const params = new URLSearchParams({city: route.value, cargo: load.value, carrier: company.value});
            for (const link of links) link.hash = params.toString();
        }
        const details = [route.textContent, load.textContent, company.textContent];
        if (!gearbox) details.push(price.textContent, route.dataset.days);
        return details.join(' · ');
    }

    const product = get('deliveryProduct');
    const offers = Array.from(document.querySelectorAll('a[data-shipping-sku]'));
    let offer;
    function clearProduct() {
        offer = undefined;
        if (!product) return;
        product.hidden = true;
        const back = product.querySelector('a');
        back.removeAttribute('href');
        back.textContent = '';
    }
    function restore() {
        const hash = links.length ? history.state?.deliveryQuote || '' : location.hash;
        const params = new URLSearchParams(hash.slice(1));
        for (const [field, key] of [[city, 'city'], [cargo, 'cargo']]) {
            if (Array.from(field.options).some(option => option.value === params.get(key))) field.value = params.get(key);
        }
        if (product) {
            // Resolve the public SKU against links rendered from the current catalog.
            clearProduct();
            offer = offers.find(link => link.dataset.shippingSku === params.get('sku'));
            if (offer) {
                // A known gearbox link always starts in manual quote mode.
                if (offer.dataset.cargo === 'transmission') cargo.value = 'transmission';
                product.hidden = false;
                const back = product.querySelector('a');
                back.href = offer.href;
                back.textContent = offer.textContent;
            }
        }
        const company = buttons.find(button => button.value === params.get('carrier'));
        if (company) chooseCarrier(company);
        calculate();
    }

    for (const field of [city, cargo]) field.addEventListener('change', calculate);
    for (const button of buttons) button.addEventListener('click', () => {
        chooseCarrier(button);
        calculate();
    });
    function request(subject, context) {
        if (offer) {
            context.sku = offer.dataset.shippingSku;
            context.selection = offer.textContent + ' (' + context.sku + ')';
        }
        window.openCallbackModal(subject, context, 'delivery');
    }
    get('requestDelivery').addEventListener('click', () => {
        request('Доставка · ' + selected(city).textContent, {delivery: calculate()});
    });
    get('requestOtherCity')?.addEventListener('click', () => {
        // Never attach a quote for a different destination.
        request(cargo.value === 'transmission' ? 'Доставка отдельной КПП в другой город' : 'Расчёт доставки в другой город', {});
    });
    if (links.length) {
        // The global tracker only handles unparameterized links ending in dostavka.html.
        for (const link of links) link.addEventListener('click', () => {
            // Native history restores selects, but not a carrier chosen with a button.
            history.replaceState({...history.state, deliveryQuote: link.hash}, '');
            window.ym?.(114954399, 'reachGoal', 'delivery_click');
        });
    } else {
        window.addEventListener('hashchange', restore);
    }
    restore();
    window.addEventListener('pageshow', calculate);
})();
