(() => {
    const get = id => document.getElementById(id);
    const city = get('calcCity');
    const cargo = get('calcWeight');
    const carrier = get('calcCarrier');
    const buttons = Array.from(document.querySelectorAll('.carrier-btn'));
    const links = carrier ? document.querySelectorAll('a[href="dostavka.html"]') : [];
    const price = get('deliveryPrice');
    const days = get('deliveryDays');
    const selected = field => field.options[field.selectedIndex];

    function chooseCarrier(button) {
        for (const item of buttons) {
            item.classList.toggle('active', item === button);
            item.setAttribute('aria-pressed', String(item === button));
        }
    }

    function calculate() {
        const route = selected(city);
        const load = selected(cargo);
        const company = carrier ? selected(carrier) : buttons.find(b => b.getAttribute('aria-pressed') === 'true');
        const amount = Math.round(load.dataset.base * route.dataset.factor * company.dataset.factor / 100) * 100;
        price.textContent = amount.toLocaleString('ru-RU') + ' ₽';
        days.textContent = carrier ? route.dataset.days : 'В пути с учётом обрешётки — ' + route.dataset.days;
        // Only public identifiers travel between pages. Rates and labels always come from the template.
        if (carrier) {
            const params = new URLSearchParams({city: route.value, cargo: load.value, carrier: company.value});
            for (const link of links) link.hash = params.toString();
        }
        return [route.textContent, load.textContent, company.textContent, price.textContent, route.dataset.days].join(' · ');
    }

    function restore() {
        const params = new URLSearchParams(location.hash.slice(1));
        for (const [field, key] of [[city, 'city'], [cargo, 'cargo']]) {
            if (Array.from(field.options).some(option => option.value === params.get(key))) field.value = params.get(key);
        }
        const company = buttons.find(button => button.value === params.get('carrier'));
        if (company) chooseCarrier(company);
        calculate();
    }

    for (const field of [city, cargo, carrier]) field?.addEventListener('change', calculate);
    if (carrier) {
        // The global tracker only handles unparameterized links ending in dostavka.html.
        for (const link of links) link.addEventListener('click', () => {
            if (link.hash) window.ym?.(114954399, 'reachGoal', 'delivery_click');
        });
        calculate();
    } else {
        for (const button of buttons) button.addEventListener('click', () => {
            chooseCarrier(button);
            calculate();
        });
        get('requestDelivery').addEventListener('click', () => {
            window.openCallbackModal('Доставка · ' + selected(city).textContent, {delivery: calculate()});
        });
        window.addEventListener('hashchange', restore);
        restore();
    }
    window.addEventListener('pageshow', calculate);
})();
