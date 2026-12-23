const SMTP_LEAD_REQUESTS = new WeakMap();
function reportLeadError(form, stage) {
    const event = new Event('agregatka:lead-error', {bubbles:true});
    event.stage = stage;
    form.dispatchEvent(event);
}

function showRequestNumber(form, id) {
    const copy = form.querySelector('[data-copy-request]');
    if (!copy) return;
    copy.hidden = !id;
    copy.textContent = 'Скопировать номер заявки';
    copy.onclick = async () => {
        try {
            await navigator.clipboard.writeText(id);
            copy.textContent = 'Номер скопирован';
        } catch {
            copy.textContent = 'Выделите номер в сообщении и скопируйте его';
        }
    };
}

// The mail subject in the payload includes the site suffix.
function shortTopic(subject) {
    if (subject.length <= 160) return {topic:subject};
    const detail = subject.replace(/ — agregatka77\.ru$/, '');
    return {topic:detail.slice(0, 138).trimEnd() + '… — agregatka77.ru', selection:detail.slice(0,500)};
}

async function sendLeadForm(form, subject, captchaToken) {
    if(form.reviewRequired || form.getAttribute('aria-busy')==='true')return false;
    const submitButton = form.querySelector('button[type="submit"]');
    const originalButtonContent = submitButton.innerHTML;
    const confirmation = form.querySelector('[data-form-success]');
    if (confirmation) confirmation.hidden = true;
    showRequestNumber(form);
    const feedback = form.querySelector('[data-form-error]');
    if (feedback) {
        feedback.hidden = true;
        feedback.textContent = '';
    }
    const review = form.querySelector('[data-review-request]');
    let stage = 'form_validation';
    let requestId;
    let controller = null;
    const lockedInputs = [];

    form.setAttribute('aria-busy', 'true');
    submitButton.disabled = true;
    submitButton.textContent = 'Отправляем…';

    function releaseForm() {
        for (const input of lockedInputs) input.disabled = false;
        form.removeAttribute('aria-busy');
        submitButton.disabled = !!form.reviewRequired;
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
        const city = fields['Город доставки']?.trim();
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
            ...form.leadDetails,
            ...(city ? {delivery: city} : {}),
            ...window.leadAttribution?.(form),
            ...shortTopic(subject),
            name: fields['Имя'] || '',
            phone: fields['Телефон']?.trim() || '',
            vin_or_frame: fields['VIN или Frame номер'] || '',
            comment: fields['Комментарий или VIN'] || '',
            consent: true,
            consent_version: fields['Редакция согласия'],
            botcheck: fields.botcheck || ''
        };
        const fingerprint = JSON.stringify(data, (key, value) => key === 'attribution' ? undefined : value);
        let request = SMTP_LEAD_REQUESTS.get(form);
        if (!request || request.fingerprint !== fingerprint) {
            request = { fingerprint, id: crypto.randomUUID() };
            SMTP_LEAD_REQUESTS.set(form, request);
        }
        requestId = request.id;
        const payload = { ...data, request_id: request.id, captcha_token: captchaResponse };
        controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 25000);
        let response;
        let result;
        try {
            stage = 'transport';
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
            // Never copy arbitrary server responses or identifiers into analytics.
            const known = ['pending','status_unknown','delivery_unknown','persistence_unknown',
                'captcha_rejected','captcha_unavailable','validation','request_conflict'];
            stage = known.includes(result.code) ? result.code :
                response.status === 429 ? 'rate_limit' : response.status >= 500 ? 'service_error' : 'request_rejected';
            if (result.retryable === false || ['pending','status_unknown','delivery_unknown'].includes(stage)) {
                form.reviewRequired = true;
                if (review) {
                    review.hidden = false;
                    const restart = review.querySelector('[data-new-request]');
                    restart.onclick = () => {
                        SMTP_LEAD_REQUESTS.delete(form);
                        form.reviewRequired = false;
                        review.hidden = true;
                        showRequestNumber(form);
                        if (feedback) feedback.hidden = true;
                        form.reset();
                        submitButton.disabled = false;
                        form.querySelector('input:not([type="hidden"]):not([name="botcheck"])')?.focus();
                    };
                }
            }
            throw new Error((result.message || 'Сервер не подтвердил отправку.') + (result.request_id ? ' Номер: ' + result.request_id : ''));
        }

        SMTP_LEAD_REQUESTS.delete(form);
        form.reset();
        if (confirmation) {
            confirmation.hidden = false;
            confirmation.textContent = 'Заявка принята. Номер заявки ' + requestId + '. Менеджер свяжется с вами.';
            showRequestNumber(form, requestId);
            confirmation.scrollIntoView?.({block:'nearest'});
        }

        // Announce a confirmed lead without passing any submitted form data.
        form.dispatchEvent(new Event('agregatka:lead-success', { bubbles: true }));

        return true;
    } catch (error) {
        reportLeadError(form, error.name === 'AbortError' ? 'timeout' : stage);
        const message = error.name === 'AbortError'
            ? 'Сервер не ответил за 25 секунд. Попробуйте ещё раз без изменения полей. При повторной отправке будет использован тот же номер заявки.'
            : error.message || 'Проверьте интернет-соединение и попробуйте ещё раз.';
        if (feedback) {
            showRequestNumber(form, requestId);
            feedback.hidden = false;
            feedback.textContent = message + (requestId && !message.includes(requestId) ? ' Номер заявки: ' + requestId : '');
            feedback.scrollIntoView?.({block:'nearest'});
        }
        return false;
    } finally {
        if (controller) controller.abort();
        releaseForm();
    }
}
