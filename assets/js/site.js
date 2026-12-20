(() => {
    const header = document.querySelector('header.sticky');
    const menu = header?.querySelector?.('.store-menu');
    const contacts = header?.querySelector?.('.compact-contact');
    if (menu && contacts) {
        const links = header.querySelector('.store-extra');
        const summary = contacts.querySelector('summary');
        const expanded = () => menu.getAttribute('aria-expanded') === 'true';
        const showLinks = open => menu.setAttribute('aria-expanded', String(open));
        const dismiss = () => {
            contacts.open = false;
            showLinks(false);
        };
        menu.hidden = false;
        menu.addEventListener('click', () => {
            contacts.open = false;
            showLinks(!expanded());
        });
        contacts.addEventListener('toggle', () => {
            if (contacts.open) showLinks(false);
        });
        // A click after hovering pins the choices until the user clicks away.
        let hoverOnly = false;
        contacts.addEventListener('pointerenter', e => {
            if (e.pointerType === 'mouse' && !contacts.open && matchMedia('(hover:hover)').matches) {
                hoverOnly = true;
                contacts.open = true;
            }
        });
        contacts.addEventListener('pointerleave', () => {
            if (hoverOnly && !contacts.contains(document.activeElement)) contacts.open = false;
            hoverOnly = false;
        });
        summary.addEventListener('click', e => {
            if (hoverOnly && contacts.open) e.preventDefault();
            hoverOnly = false;
        });
        document.addEventListener('keydown', e => {
            if (e.key !== 'Escape' || (!contacts.open && !expanded())) return;
            const trigger = contacts.open ? summary : menu;
            dismiss();
            trigger.focus({preventScroll:true});
        });
        for (const type of ['pointerdown', 'focusin']) {
            document.addEventListener(type, e => {
                if (!contacts.contains(e.target)) contacts.open = false;
                if (!menu.contains(e.target) && !links.contains(e.target)) showLinks(false);
            });
        }
        links.addEventListener('click', dismiss);
        contacts.querySelector('div').addEventListener('click', dismiss);
        matchMedia('(max-width:639px)').addEventListener?.('change', dismiss);
        matchMedia('(max-width:1023px)').addEventListener?.('change', dismiss);
    }
    function measure() {
        const height = header && getComputedStyle(header).position === 'sticky'
            ? Math.ceil(header.getBoundingClientRect().height) : 0;
        document.documentElement.style.setProperty('--header-offset', (height + 12) + 'px');
    }
    function anchor(event) {
        const hash = location.hash.slice(1);
        if (!hash || hash.includes('=') || document.querySelector('[aria-modal=true]:not(.hidden)')) return;
        measure();
        const target = document.getElementById(hash);
        if (!target) return;
        // Native fragment navigation already scrolls and focuses this section.
        // A second instant scroll here would cancel the running animation.
        if (event?.type === 'hashchange' && target.hasAttribute('data-native-scroll')) return;
        for (let node = target; node; node = node.parentElement) {
            if (node.tagName === 'DETAILS') node.open = true;
        }
        target.scrollIntoView({block:'start', behavior:'instant'});
    }
    if (header && window.ResizeObserver) new ResizeObserver(measure).observe(header);
    else window.addEventListener('load', measure, {once:true});
    window.addEventListener('resize', measure);
    window.addEventListener('hashchange', anchor);
    const initialHash = location.hash;
    window.addEventListener('load', async () => {
        await document.fonts?.ready;
        // Let native fragment navigation and <details> finish before final alignment.
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (initialHash === location.hash) anchor();
            if (matchMedia('(prefers-reduced-motion:no-preference)').matches) {
                document.documentElement.style.scrollBehavior = 'smooth';
            }
        }));
    }, {once:true});
    if (location.protocol === 'file:') {
        for (const a of document.querySelectorAll('a[href]')) {
            const url = new URL(a.href);
            if (url.protocol === 'file:' && url.pathname.endsWith('/')) {
                url.pathname += 'index.html';
                a.href = url.href;
            }
        }
        return;
    }

    const {page, sku = ''} = document.body.dataset;
    const template = page === 'product'
        ? (document.querySelector('.product-gallery img') ? 'product_photo' : 'product_reference') : page;
    const device = () => matchMedia('(max-width:767px)').matches ? 'mobile' : 'desktop';
    const key = 'agregatka:visit:1';
    const path = document.querySelector('link[rel=canonical]')?.href;
    const entry = path ? new URL(path).pathname : '/';
    let ref = '';
    try { ref = new URL(document.referrer).hostname; } catch {}
    const source = !ref ? 'direct' : /(^|\.)(yandex\.(ru|com|by|kz|uz)|ya\.ru)$/.test(ref) ? 'yandex'
        : /(^|\.)google\.(com|ru|by|kz|co\.uk|de)$/.test(ref) ? 'google' : 'other';
    let visit = {entry,source,device:device(),first_sku:sku,search:false};
    const save = () => {
        try { sessionStorage.setItem(key, JSON.stringify({...visit, at:Date.now()})); } catch {}
    };
    try {
        const saved = JSON.parse(sessionStorage.getItem(key));
        if (saved && Date.now()-saved.at < 1800000 && (!ref || ref === location.hostname)) {
            const {entry,source,device,first_sku,search} = saved;
            visit = {entry,source,device,first_sku,search};
        }
    } catch {}
    save();
    window.markCatalogSearch = () => { visit.search = true; save(); };
    window.leadAttribution = form => ({attribution:{...visit,sku:form?.dataset?.sku || sku}});
    window.contactStats = form => ({template,device:device(),internal_search:visit.search===true,sku:form?.dataset?.sku || sku || undefined});
    // Keep only numeric measurements and finite classifications. No entries, URLs or element selectors.
    document.addEventListener('DOMContentLoaded', () => {
        const vitals = window.webVitals;
        if (!vitals || !window.PerformanceObserver || !window.performance?.getEntriesByType) return;
        const assetVersion = selector => document.querySelector(selector)?.getAttribute('href')?.match(/[?&]v=([a-f0-9]{10})\b/)?.[1];
        const styles = assetVersion('link[href*="site.min.css?v="]');
        const script = document.querySelector('script[src*="/site.js?v="]')?.getAttribute('src')?.match(/[?&]v=([a-f0-9]{10})\b/)?.[1];
        const build = styles && script ? styles+'-'+script : 'unversioned';
        function record({name,value,navigationType}) {
            if (!Number.isFinite(value)) return;
            const score = Math.round(value * (name==='CLS' ? 1000 : 1));
            const origin = source==='google'||source==='yandex' ? 'search' : ref===location.hostname ? 'internal' : 'other';
            try { window.ym?.(114954399,'reachGoal','web_vital',{
                name,score,template,device:device(),origin,navigation:navigationType,build
            }); } catch {}
        }
        for (const monitor of [vitals.onLCP, vitals.onINP, vitals.onCLS]) monitor(record);
    }, {once:true});
})();
