// Shared Top.Mail.Ru / VK Ads page-view counter.
(() => {
    'use strict';

    const COUNTER_ID = '3827485';
    const SCRIPT_ID = 'tmr-code';
    const SCRIPT_URL = 'https://top-fwz1.mail.ru/js/code.js';

    if (document.getElementById(SCRIPT_ID)) return;

    const queue = window._tmr || (window._tmr = []);
    queue.push({ id: COUNTER_ID, type: 'pageView', start: Date.now() });

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = SCRIPT_URL;
    script.async = true;
    document.head.appendChild(script);
})();
