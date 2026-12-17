(() => {
    const city = document.getElementById('calcCity');
    const weight = document.getElementById('calcWeight');
    const buttons = document.querySelectorAll('.carrier-btn');
    const price = document.getElementById('deliveryPrice');
    const time = document.getElementById('deliveryDays');
    let multiplier = 1;

    window.selectCarrier = (button, factor) => {
        for (const b of buttons) {
            b.classList.toggle('active', b === button);
            b.setAttribute('aria-pressed', String(b === button));
        }
        multiplier = factor;
        window.calculateDelivery();
    };
    window.calculateDelivery = () => {
        const route = city.options[city.selectedIndex];
        const amount = Math.round(Number(weight.value) * Number(route.value) * multiplier / 100) * 100;
        price.textContent = amount.toLocaleString('ru-RU') + ' ₽';
        time.textContent = 'Срок в пути: ' + route.dataset.days + ' (включая обрешетку)';
        return [route.textContent,weight.options[weight.selectedIndex].textContent,
            document.querySelector('.carrier-btn.active').textContent,price.textContent,route.dataset.days].join(' · ');
    };
    window.requestDelivery = () => {
        const delivery = window.calculateDelivery();
        window.openCallbackModal('Доставка · ' + city.options[city.selectedIndex].textContent, {delivery});
    };
    window.calculateDelivery();
})();
