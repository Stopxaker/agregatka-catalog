const SMTP_LEAD_REQUESTS = new WeakMap();
const SUCCESS_MESSAGE_DURATION_MS = 3000;
let toastHideTimeoutId = null;

function showToast(msg, type = 'success', durationMs = 4500) {
    const toast = document.getElementById('toast');
    const isError = type === 'error';
    clearTimeout(toastHideTimeoutId);
    toast.querySelector('span').textContent = isError ? '!' : '✓';
    toast.querySelector('.font-bold').textContent = isError ? 'Не удалось отправить заявку' : 'Заявка принята!';
    toast.classList.toggle('bg-emerald-600', !isError);
    toast.classList.toggle('bg-rose-600', isError);
    toast.classList.toggle('text-[#142338]', !isError);
    toast.classList.toggle('text-white', isError);
    const toastMessage = document.getElementById('toastMessage');
    toastMessage.classList.remove('hidden');
    toastMessage.classList.toggle('text-emerald-100', !isError);
    toastMessage.classList.toggle('text-rose-100', isError);
    toastMessage.textContent = msg;
    toast.classList.remove('hidden');
    toastHideTimeoutId = setTimeout(() => {
        toast.classList.add('hidden');
    }, durationMs);
}

function hideSubmittedForm(form) {
    if (form.id === 'vinRequestForm') {
        form.classList.remove('hidden');
        return;
    }
    if (form.closest('#callbackModal')) closeCallbackModal(true);
}

async function sendLeadForm(form, subject, captchaToken) {
    if(form.getAttribute('aria-busy')==='true')return false;
    const submitButton = form.querySelector('button[type="submit"]');
    const originalButtonContent = submitButton.innerHTML;
    let successHideTimeoutId = null;
    let controller = null;
    const lockedInputs = [];

    form.setAttribute('aria-busy', 'true');
    submitButton.disabled = true;
    submitButton.textContent = 'Отправляем…';

    function releaseForm() {
        for (const input of lockedInputs) input.disabled = false;
        form.removeAttribute('aria-busy');
        submitButton.disabled = false;
        submitButton.innerHTML = originalButtonContent;
    }

    try {
        const captchaResponse = captchaToken?.trim();
        if (!captchaResponse) {
            throw new Error('Пожалуйста, подтвердите, что вы не робот, в блоке проверки.');
        }

        const endpoint = window.AgregatkaLeadConfig?.endpoint;
        if (!endpoint || !endpoint.startsWith('https://')) throw new Error('Сервис заявок пока недоступен.');
        const fields = Object.fromEntries(new FormData(form).entries());
        if (fields['Согласие на обработку персональных данных'] !== 'Да') {
            throw new Error('Подтвердите согласие на обработку персональных данных.');
        }
        // Capture values first; prevent edits while the server handles this request.
        for (const input of form.querySelectorAll('input:not([type="hidden"]), textarea, select')) {
            if (!input.disabled) {
                lockedInputs.push(input);
                input.disabled = true;
            }
        }
        const data = {
            form_type: form.id === 'vinRequestForm' ? 'vin' : 'callback',
            topic: subject,
            name: fields['Имя'] || '',
            phone: fields['Телефон']?.trim() || '',
            vin_or_frame: fields['VIN или Frame номер'] || '',
            comment: fields['Комментарий или VIN'] || '',
            consent: true,
            consent_version: fields['Редакция согласия'],
            botcheck: fields.botcheck || ''
        };
        const fingerprint = JSON.stringify(data);
        let request = SMTP_LEAD_REQUESTS.get(form);
        if (!request || request.fingerprint !== fingerprint) {
            request = { fingerprint, id: crypto.randomUUID() };
            SMTP_LEAD_REQUESTS.set(form, request);
        }
        const payload = { ...data, request_id: request.id, captcha_token: captchaResponse };
        controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 25000);
        let response;
        let result;
        try {
            response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(payload),
                signal: controller.signal
            });
            result = await response.json();
        } finally {
            clearTimeout(timeoutId);
        }

        if (!response.ok || result.success !== true) {
            throw new Error((result.message || 'Сервер не подтвердил отправку.') + (result.request_id ? ' Номер: ' + result.request_id : ''));
        }

        SMTP_LEAD_REQUESTS.delete(form);
        showToast('Заявка отправлена. Менеджер свяжется с вами в ближайшее время.', 'success', SUCCESS_MESSAGE_DURATION_MS);
        successHideTimeoutId = setTimeout(() => {
            hideSubmittedForm(form);
            form.reset();
            releaseForm();
        }, SUCCESS_MESSAGE_DURATION_MS);

        // Announce a confirmed lead without passing any submitted form data.
        form.dispatchEvent(new Event('agregatka:lead-success', { bubbles: true }));

        return true;
    } catch (error) {
        form.dispatchEvent(new Event('agregatka:lead-error', { bubbles: true }));
        console.error('Ошибка отправки заявки:', error);
        const message = error.name === 'AbortError'
            ? 'Сервер не ответил за 25 секунд. Попробуйте ещё раз без изменения полей. При повторной отправке будет использован тот же номер заявки.'
            : error.message || 'Проверьте интернет-соединение и попробуйте ещё раз.';
        showToast(message, 'error', 5000);
        return false;
    } finally {
        if (!successHideTimeoutId) {
            if (controller) controller.abort();
            releaseForm();
        }
    }
}
