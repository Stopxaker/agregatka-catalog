// Shared Top.Mail.Ru / VK Ads page views and lead goals.
(() => {
    'use strict';

    const COUNTER_ID = '3827485';
    const SCRIPT_ID = 'tmr-code';
    const SCRIPT_URL = 'https://top-fwz1.mail.ru/js/code.js';
    const CLICK_GOALS = new Set([
        'vin_pick_click',
        'vin_form_click',
        'callback_form_click'
    ]);
    const SUCCESS_GOAL = 'lead_submit_success';

    if (document.getElementById(SCRIPT_ID)) return;

    const queue = window._tmr || (window._tmr = []);
    queue.push({ id: COUNTER_ID, type: 'pageView', start: Date.now() });

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = SCRIPT_URL;
    script.async = true;
    document.head.appendChild(script);

    function trackGoal(goal) {
        // Analytics must never interrupt a form submission. Only fixed event
        // identifiers are sent; no form fields or contact details are included.
        try {
            const events = window._tmr || (window._tmr = []);
            events.push({ id: COUNTER_ID, type: 'reachGoal', goal });
        } catch (error) {
            console.warn('VK analytics event unavailable:', goal);
        }
    }

    document.addEventListener('click', event => {
        const button = event.target?.closest?.('button[data-vk-click-goal]');
        if (button && !button.disabled && CLICK_GOALS.has(button.dataset.vkClickGoal)) {
            trackGoal(button.dataset.vkClickGoal);
        }
    }, true);

    document.addEventListener('agregatka:lead-success', event => {
        if (event.target?.matches?.('form[data-lead-form]')) trackGoal(SUCCESS_GOAL);
    });
})();
