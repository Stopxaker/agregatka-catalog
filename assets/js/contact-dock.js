(() => {
    'use strict';

    const dock = document.querySelector('.contact-dock');
    if (!dock) return;
    const toggle = dock.querySelector('.contact-dock__toggle');
    const items = dock.querySelector('.contact-dock__items');
    if (!toggle || !items) return;

    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    let pinned = false;

    function setOpen(open) {
        if (!open) pinned = false;
        if (!open && items.contains(document.activeElement)) toggle.focus();
        dock.dataset.open = String(open);
        items.inert = !open;
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Скрыть контакты' : 'Открыть контакты');
    }

    toggle.addEventListener('click', () => {
        // A click on an already hovered panel pins it; it must not close
        // before the user has a chance to choose a contact.
        const open = dock.dataset.open === 'true';
        if (open && pinned) {
            setOpen(false);
            return;
        }
        pinned = true;
        setOpen(true);
    });
    dock.addEventListener('pointerenter', event => {
        if (canHover.matches && event.pointerType === 'mouse') setOpen(true);
    });
    dock.addEventListener('pointerleave', event => {
        if (event.pointerType === 'mouse' && !pinned && !items.contains(document.activeElement)) setOpen(false);
    });
    dock.addEventListener('focusout', event => {
        if (!pinned && !dock.contains(event.relatedTarget) && !dock.matches(':hover')) setOpen(false);
    });
    dock.addEventListener('keydown', event => {
        if (event.key === 'Escape') setOpen(false);
    });
    document.addEventListener('pointerdown', event => {
        if (!dock.contains(event.target) && dock.dataset.open === 'true') setOpen(false);
    });
    items.addEventListener('click', event => {
        const item = event.target.closest('.contact-dock__item');
        if (!item) return;
        setOpen(false);
        if (item.dataset.callbackSubject && typeof openCallbackModal === 'function') {
            openCallbackModal(item.dataset.callbackSubject);
        }
    });
})();
