const WEB3FORMS_ACCESS_KEY = '357160c2-defb-41e6-988e-928003819ccc'; // Access Key for agregatka77@gmail.com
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
        form.classList.add('hidden');
        return;
    }
    if (form.closest('#callbackModal')) closeCallbackModal();
}

async function sendLeadForm(form, subject) {
    const submitButton = form.querySelector('button[type="submit"]');
    const originalButtonContent = submitButton.innerHTML;
    const startedAt = Date.now();
    let successHideTimeoutId = null;
    let controller = null;

    submitButton.disabled = true;
    submitButton.textContent = 'Отправляем…';

    try {
        const captchaResponse = form.querySelector('textarea[name="h-captcha-response"]')?.value?.trim();
        if (!captchaResponse) {
            throw new Error('Пожалуйста, подтвердите, что вы не робот, в блоке hCaptcha.');
        }

        if (!WEB3FORMS_ACCESS_KEY) {
            throw new Error('Для отправки заявок настройте Web3Forms Access Key.');
        }

        const payload = Object.fromEntries(new FormData(form).entries());
        if (payload['Согласие на обработку персональных данных'] !== 'Да') {
            throw new Error('Пожалуйста, подтвердите согласие на обработку персональных данных.');
        }
        payload['Время отправки заявки (UTC)'] = new Date(startedAt).toISOString();
        // hCaptcha's response textarea is not always included by FormData in embedded forms.
        // Pass the validated token explicitly so Web3Forms receives it with the submission.
        payload['h-captcha-response'] = captchaResponse;
        const phoneNumber = payload['Телефон']?.trim();
        if (phoneNumber) payload['Телефон'] = '+7 ' + phoneNumber;
        payload.access_key = WEB3FORMS_ACCESS_KEY;
        payload.subject = subject;
        payload.from_name = 'Agregatka77 — заявки';

        controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);
        let response;
        let result;
        try {
            response = await fetch('https://api.web3forms.com/submit', {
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
            throw new Error(result.message || result.body?.message || 'Web3Forms не подтвердил отправку. Проверьте ключ и попробуйте ещё раз.');
        }

        showToast('Заявка отправлена. Менеджер свяжется с вами в ближайшее время.', 'success', SUCCESS_MESSAGE_DURATION_MS);
        successHideTimeoutId = setTimeout(() => {
            hideSubmittedForm(form);
            form.reset();
        }, SUCCESS_MESSAGE_DURATION_MS);

        if (typeof window.ym === 'function') {
            window.ym(114977175, 'reachGoal', 'lead_submit_success');
        }
        return true;
    } catch (error) {
        console.error('Ошибка отправки заявки через Web3Forms:', error);
        const message = error.name === 'AbortError'
            ? 'Web3Forms не ответил за 15 секунд. Проверьте соединение и попробуйте ещё раз.'
            : error.message || 'Проверьте интернет-соединение и попробуйте ещё раз.';
        showToast(message, 'error', 5000);
        return false;
    } finally {
        if (!successHideTimeoutId) {
            if (controller) controller.abort();
            submitButton.disabled = false;
            submitButton.innerHTML = originalButtonContent;
        }
    }
}
async function handleVinSubmit(e) {
    e.preventDefault();
    await sendLeadForm(e.target, 'Подбор двигателя по VIN — agregatka77.ru');
}

async function handleCallbackSubmit(e) {
    e.preventDefault();
    const subject = document.getElementById('callbackTitle').textContent;
    await sendLeadForm(e.target, `${subject} — agregatka77.ru`);
}
