// Shared by the guide, product pages, the two calculators and contact buttons.
(() => {
    const get = id => document.getElementById(id);
    const modal = get('callbackModal');
    const form = get('callbackRequestForm');
    const details = get('requestDetails');
    const city = get('callbackCity');
    window.productSelection = function() {
        const panel = document.querySelector?.('.product-info[data-options]');
        if (!panel) return;
        const params = new URLSearchParams(location.search);
        const choice = JSON.parse(panel.dataset.options).find(([name]) => name === params.get('fit'));
        if (!choice) return;
        const [selection,model,versions] = choice;
        const requested = params.get('version')?.split(' / ');
        const variant = requested?.every(v => versions.includes(v)) ? requested : versions;
        return {selection, generation:model.slice(0,64), variant:variant.join(' / ').slice(0,240)};
    };
    let trigger;
    const background = new Set();

    window.openCallbackModal = (subject, context = {}, source) => {
        if (form.getAttribute('aria-busy') === 'true' || !modal.classList.contains('hidden')) return;
        trigger = document.activeElement;
        const {sku,...detailsForLead} = context;
        form.dataset.sku = sku || trigger?.closest?.('.motor-tile')?.dataset?.sku || '';
        form.dataset.openedFrom = source || (context.delivery ? 'delivery' : context.variant ? 'variant'
            : trigger?.closest?.('#dvsGrid') ? 'catalog' : trigger?.closest?.('header') ? 'header'
            : document.body.dataset?.page || 'page');
        form.leadDetails = detailsForLead;
        get('callbackTitle').textContent = subject || 'Заказать звонок специалиста';
        const requestKey = JSON.stringify([subject,context,source]);
        if (form.currentRequestKey !== requestKey) {
            get('callbackNote').value = '';
            if (city) city.value = '';
        }
        form.currentRequestKey = requestKey;
        if (city) {
            // A calculator estimate already contains the chosen destination.
            const needsCity = source === 'delivery' && !context.delivery;
            city.parentElement.hidden = !needsCity;
            city.disabled = !needsCity;
            city.required = needsCity;
        }
        details.textContent = [context.selection,context.variant,context.delivery].filter(Boolean).join(' · ');
        details.hidden = !details.textContent;
        const error = form.querySelector('[data-form-error]');
        if (!form.reviewRequired) {
            error.hidden = true;
            error.textContent = '';
            for (const el of form.querySelectorAll('[data-form-success],[data-copy-request]')) el.hidden = true;
        }
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        for (const n of document.body.children) {
            if (n === modal || n.contains(modal) || n.inert || n.matches('script,style,template')) continue;
            n.inert = true;
            background.add(n);
        }
        form.querySelector(form.reviewRequired ? '[data-copy-request]' : 'input[name="Имя"]').focus();
        form.dispatchEvent(new Event('agregatka:request-open', {bubbles:true}));
    };
    window.closeCallbackModal = (force = false) => {
        if (modal.classList.contains('hidden') || (!force && form.getAttribute('aria-busy') === 'true')) return;
        form.dispatchEvent(new Event('lead:cancel'));
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        for (const n of background) n.inert = false;
        background.clear();
        if (trigger && trigger !== document.body && trigger.isConnected) trigger.focus({preventScroll:true});
        else {
            const heading = document.querySelector('h1');
            heading?.setAttribute('tabindex','-1');
            heading?.focus({preventScroll:true});
        }
    };
    document.addEventListener('keydown', event => {
        if (modal.classList.contains('hidden')) return;
        if (event.key === 'Escape') return closeCallbackModal();
        if (event.key !== 'Tab') return;
        const nodes = [...modal.querySelectorAll('button:enabled,input:enabled,a[href],iframe,textarea:enabled,select:enabled')]
            .filter(n => n.tabIndex >= 0 && n.getClientRects().length);
        if (!nodes.length) return;
        if (!nodes.includes(document.activeElement) || document.activeElement === (event.shiftKey ? nodes[0] : nodes.at(-1))) {
            event.preventDefault();
            (event.shiftKey ? nodes.at(-1) : nodes[0]).focus();
        }
    });
    function openFromLink() {
        const hash = new URLSearchParams(location.hash.slice(1));
        const subject = hash.get('engine-request');
        if (!subject) return;
        const context = {};
        if (hash.has('generation')) context.generation = hash.get('generation').slice(0,64);
        if (hash.has('variant')) context.variant = hash.get('variant').slice(0,240);
        const url = new URL(location.href);
        // Keep ordinary anchors such as #catalog byte for byte, without adding "=".
        url.hash = location.hash.slice(1).split('&').filter(part => {
            const key = new URLSearchParams(part).keys().next().value;
            return !['engine-request','generation','variant'].includes(key);
        }).join('&');
        history.replaceState(history.state,'',url);
        window.openCallbackModal(subject.slice(0,500),context,'link');
    }
    window.addEventListener('hashchange',openFromLink);
    openFromLink();
})();
