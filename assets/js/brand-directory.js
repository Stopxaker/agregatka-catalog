(() => {
    const directory = document.querySelector('.brand-directory');
    let preview = null;
    let hoverTop = 0;

    function enableHover() {
        const mouse = matchMedia('(any-hover: hover)');
        let trigger = null;
        let timer;

        function cancel() {
            clearTimeout(timer);
            trigger = null;
        }
        // Only deliberate movement can switch brands. Collapsing a row can move
        // other buttons under a stationary pointer without any mouse movement.
        directory.addEventListener('pointermove', event => {
            if (event.pointerType !== 'mouse' || event.buttons || !mouse.matches) return;
            const summary = event.target.closest('summary');
            if (summary === trigger) return;
            cancel();
            trigger = summary;
            if (!summary || summary.parentElement.open) return;
            timer = setTimeout(() => {
                if (!summary.matches(':hover') || directory.querySelector('.guide-index:focus-within')) return;
                hoverTop = summary.getBoundingClientRect().top;
                preview = summary.parentElement;
                preview.open = true;
            }, 140);
        });
        // Treat the gap between each button and its panel as part of the list.
        directory.addEventListener('pointerenter', cancel);
        directory.addEventListener('pointerleave', event => {
            if (event.pointerType !== 'mouse') return;
            cancel();
            timer = setTimeout(() => {
                if (preview && !preview.contains(document.activeElement)) preview.open = false;
            }, 200);
        });
        directory.addEventListener('pointerdown', cancel);
        directory.addEventListener('click', event => {
            const summary = event.target.closest('summary');
            if (!summary) return;
            cancel();
            // The first click pins a preview. Touch and keyboard retain native toggling.
            if (summary.parentElement === preview && event.pointerType === 'mouse') event.preventDefault();
            trigger = summary;
            preview = null;
        });
        function escape(event) {
            if (event.key !== 'Escape') return;
            cancel();
            const open = directory.querySelector('details[open]');
            if (!open) return;
            if (open.contains(document.activeElement)) open.querySelector('summary').focus({preventScroll:true});
            open.open = false;
        }
        directory.addEventListener('toggle', ({target}) => {
            if (target === preview && !target.open) preview = null;
            if (target.open) document.addEventListener('keydown', escape);
            else if (!directory.querySelector('details[open]')) document.removeEventListener('keydown', escape);
        }, true);
    }
    if (directory.hasAttribute('data-hover')) enableHover();

    // Keep the new row below the sticky header while a long list above it collapses.
    directory.addEventListener('toggle', ({target}) => {
        if (!target.open) return;
        const summary = target.querySelector('summary');
        const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        const floor = target === preview ? Math.max(offset, hoverTop) : offset;
        const duration = parseFloat(getComputedStyle(directory).getPropertyValue('--directory-ms')) || 0;
        const end = performance.now() + duration;
        function align(now) {
            if (!target.open || !target.isConnected) return;
            const {top, bottom} = summary.getBoundingClientRect();
            if (top < floor - 1) window.scrollBy({top: top - floor, behavior: 'instant'});
            if (now < end) requestAnimationFrame(align);
            else if (bottom + 84 > innerHeight && target !== preview) summary.scrollIntoView({block: 'start'});
        }
        requestAnimationFrame(align);
    }, true);
})();
