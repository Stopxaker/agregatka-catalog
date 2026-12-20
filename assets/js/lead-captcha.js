// Deferred Yandex SmartCaptcha for all lead forms.
(() => {
    'use strict';

    const SITE_KEY = window.AgregatkaLeadConfig?.captchaSiteKey;
    const LOAD_TIMEOUT_MS = 15000;
    let apiPromise = null;
    let loadAttempt = 0;

    function loadCaptchaApi() {
        if (apiPromise) return apiPromise;
        apiPromise = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            const callbackName = `agregatkaCaptchaReady${++loadAttempt}`;
            let settled = false;
            let timeout;

            function finish(error) {
                if (settled) return;
                settled = true;
                clearTimeout(timeout);
                if (error) {
                    script.remove();
                    // Ignore a late callback from an interrupted download.
                    window[callbackName] = () => {};
                    reject(error);
                } else {
                    delete window[callbackName];
                    resolve(window.smartCaptcha);
                }
            }

            window[callbackName] = () => {
                if (typeof window.smartCaptcha?.render === 'function') finish();
                else finish(new Error('SmartCaptcha SDK is unavailable'));
            };
            script.src = `https://smartcaptcha.cloud.yandex.ru/captcha.js?render=onload&onload=${callbackName}`;
            script.async = true;
            script.onerror = () => finish(new Error('SmartCaptcha could not load'));
            timeout = setTimeout(() => finish(new Error('SmartCaptcha loading timed out')), LOAD_TIMEOUT_MS);
            document.head.appendChild(script);
        }).catch(error => {
            apiPromise = null;
            throw error;
        });
        return apiPromise;
    }

    function getSubject(form) {
        const dynamicSubject = form.dataset.leadSubjectSource
            ? document.getElementById(form.dataset.leadSubjectSource)?.textContent?.trim()
            : '';
        return `${dynamicSubject || form.dataset.leadSubject || 'Заявка'} — agregatka77.ru`;
    }

    function setupLeadForm(form) {
        const consent = form.querySelector('.lead-consent__choice input[type="checkbox"]');
        const button = form.querySelector('button[type="submit"]');
        const step = form.querySelector('.lead-captcha');
        const status = step?.querySelector('.lead-captcha__status');
        const widget = step?.querySelector('.lead-captcha__widget');
        if (!consent || !button || !step || !status || !widget || typeof sendLeadForm !== 'function') return;

        let widgetId = null;
        let awaiting = false;
        let attempt = 0;

        function resetCaptcha() {
            if (widgetId !== null && typeof window.smartCaptcha?.reset === 'function') {
                window.smartCaptcha.reset(widgetId);
            }
        }

        function cancelCaptcha() {
            attempt++;
            awaiting = false;
            step.hidden = true;
            resetCaptcha();
        }

        function retryCaptcha() {
            if (!awaiting || step.hidden || button.disabled) return;
            awaiting = false;
            reportLeadError(form, 'captcha_failed');
            status.textContent = 'Проверка не завершена. Нажмите кнопку отправки, чтобы повторить.';
        }

        async function captchaSolved(token) {
            if (!token || !awaiting || step.hidden || button.disabled) return;
            awaiting = false;
            if (!consent.checked || !form.reportValidity()) {
                resetCaptcha();
                status.textContent = 'Проверьте заполнение формы и нажмите кнопку отправки ещё раз.';
                return;
            }
            const currentAttempt = attempt;
            status.textContent = 'Проверка пройдена. Отправляем заявку…';
            const sent = await sendLeadForm(form, getSubject(form), token);
            if (!sent && currentAttempt === attempt) {
                resetCaptcha();
                // Only the submission result knows whether another attempt is safe.
                status.textContent = '';
                step.hidden = true;
            }
        }

        // Preview copies must never post a real request or request a captcha.
        const preview = window.location && (window.location.protocol === 'file:' ||
            ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname));
        if (preview) {
            form.removeAttribute('action');
            button.textContent = 'Локальная копия · отправка отключена';
            button.disabled = true;
            form.addEventListener('submit', event => event.preventDefault());
            return;
        }
        async function onSubmit(event) {
            event.preventDefault();
            if (button.disabled || !consent.checked || !form.reportValidity() || awaiting) return;
            const currentAttempt = ++attempt;
            awaiting = true;
            step.hidden = false;
            status.textContent = 'Загружаем проверку…';

            try {
                const api = await loadCaptchaApi();
                if (currentAttempt !== attempt || !awaiting || !consent.checked) return;
                status.textContent = 'Подтвердите, что вы не робот. Заявка отправится автоматически.';
                if (widgetId === null) {
                    widgetId = api.render(widget, {
                        sitekey: SITE_KEY,
                        hl: 'ru',
                        callback: captchaSolved
                    });
                    api.subscribe(widgetId, 'network-error', retryCaptcha);
                    api.subscribe(widgetId, 'javascript-error', retryCaptcha);
                    api.subscribe(widgetId, 'token-expired', retryCaptcha);
                } else {
                    resetCaptcha();
                }
            } catch (error) {
                if (currentAttempt !== attempt) return;
                awaiting = false;
                reportLeadError(form, 'captcha_load');
                status.textContent = 'Не удалось загрузить проверку. Нажмите кнопку отправки ещё раз.';
            }
        }

        consent.addEventListener('change', () => {
            if (!consent.checked) cancelCaptcha();
        });
        form.addEventListener('reset', cancelCaptcha);
        form.addEventListener('lead:cancel', cancelCaptcha);
        form.addEventListener('submit', onSubmit);
        button.disabled = !SITE_KEY || !window.AgregatkaLeadConfig?.endpoint;
    }

    document.querySelectorAll('form[data-lead-form]').forEach(setupLeadForm);
})();
