// Deferred hCaptcha for all lead forms. The public sitekey is supplied by Web3Forms.
(() => {
    'use strict';

    const SITE_KEY = '50b2fe65-b00b-4b9e-ad62-3ba471098be2';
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
                    resolve(window.hcaptcha);
                }
            }

            window[callbackName] = () => {
                if (typeof window.hcaptcha?.render === 'function') finish();
                else finish(new Error('hCaptcha SDK is unavailable'));
            };
            script.src = `https://js.hcaptcha.com/1/api.js?render=explicit&recaptchacompat=off&hl=ru&onload=${callbackName}`;
            script.async = true;
            script.onerror = () => finish(new Error('hCaptcha could not load'));
            timeout = setTimeout(() => finish(new Error('hCaptcha loading timed out')), LOAD_TIMEOUT_MS);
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
            if (widgetId !== null && typeof window.hcaptcha?.reset === 'function') {
                window.hcaptcha.reset(widgetId);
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
                status.textContent = 'Нажмите кнопку отправки, чтобы повторить.';
            }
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
                        size: widget.clientWidth < 304 ? 'compact' : 'normal',
                        callback: captchaSolved,
                        'error-callback': retryCaptcha,
                        'expired-callback': retryCaptcha,
                        'chalexpired-callback': retryCaptcha
                    });
                } else {
                    resetCaptcha();
                }
            } catch (error) {
                if (currentAttempt !== attempt) return;
                awaiting = false;
                status.textContent = 'Не удалось загрузить проверку. Нажмите кнопку отправки ещё раз.';
            }
        }

        consent.addEventListener('change', () => {
            if (!consent.checked) cancelCaptcha();
        });
        form.addEventListener('reset', cancelCaptcha);
        form.addEventListener('lead:cancel', cancelCaptcha);
        form.addEventListener('submit', onSubmit);
        button.disabled = false;
    }

    document.querySelectorAll('form[data-lead-form]').forEach(setupLeadForm);
})();
