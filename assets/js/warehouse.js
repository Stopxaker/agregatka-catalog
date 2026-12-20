(() => {
    'use strict';

    const menu = document.querySelector('.warehouse-write');
    if (!menu) return;
    const trigger = menu.querySelector('summary');
    const links = menu.querySelector('ul');
    const canHover = window.matchMedia('(any-hover: hover)');
    let hoverOpened = false;
    let closeTimer;

    function close() {
        clearTimeout(closeTimer);
        hoverOpened = false;
        menu.open = false;
    }

    // Treat the trigger, all links and the spaces between them as one hover area.
    menu.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'mouse' || !canHover.matches) return;
        clearTimeout(closeTimer);
        if (!menu.open) {
            hoverOpened = true;
            menu.open = true;
        }
    });
    menu.addEventListener('pointerleave', event => {
        if (event.pointerType !== 'mouse' || !hoverOpened) return;
        closeTimer = setTimeout(() => {
            if (hoverOpened && !links.contains(document.activeElement)) close();
        }, 160);
    });

    // A mouse click pins a hover preview, as on the contact dock. Other
    // activations keep the native details behaviour, including Enter and Space.
    trigger.addEventListener('click', event => {
        if (hoverOpened && event.detail > 0 && event.pointerType === 'mouse') {
            event.preventDefault();
        }
        hoverOpened = false;
    });
    menu.addEventListener('focusout', event => {
        if (!menu.contains(event.relatedTarget) && !menu.matches(':hover')) close();
    });
    document.addEventListener('pointerdown', event => {
        if (menu.open && !menu.contains(event.target)) close();
    });
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !menu.open) return;
        if (menu.contains(document.activeElement)) trigger.focus({ preventScroll: true });
        close();
    });
})();
