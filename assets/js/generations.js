(() => {
    const page = document.querySelector('.gen-page');
    if (!page) return;

    // The full list and all links remain usable without scripting.
    const input = page.querySelector('.gen-search input');
    const normalize = s => s.toLowerCase().replace(/ё/g,'е')
        .replace(/[техаквмсрноу]/g,c=>'texakbmcphoy'['техаквмсрноу'.indexOf(c)])
        .replace(/[^a-zа-я0-9]/g, '');
    if (input) {
        const makes = [...page.querySelectorAll('.gen-make')];
        const entries = [...page.querySelectorAll('[data-terms]')].map(a=>[a,normalize(a.dataset.terms)]);
        const status = page.querySelector('.gen-count');
        const search = () => {
            const words = input.value.split(/\s+/).map(normalize).filter(Boolean);
            let count = 0;
            for (const [a,key] of entries) {
                a.hidden = !words.every(w=>key.includes(w));
                if (!a.hidden) count++;
            }
            for (const section of makes) section.hidden = !section.querySelector('a:not([hidden])');
            status.hidden = !words.length;
            status.textContent = count ? 'Найдено — '+count : 'Совпадений нет. Попробуйте указать только модель или индекс кузова.';
        };
        input.parentElement.hidden = false;
        input.addEventListener('input',search);
        window.addEventListener('pageshow',search);
        search();
        return;
    }
    const filters = page.querySelector('.gen-filters');
    const rows = [...page.querySelectorAll('tr[data-kind]')];
    const vehicle = page.querySelector('[data-vehicle]').dataset.vehicle;
    if (filters) {
        filters.hidden = false;
        filters.addEventListener('click',event=>{
            const choice = event.target.closest('button');
            if (!choice) return;
            for (const b of filters.querySelectorAll('button')) b.setAttribute('aria-pressed',String(b===choice));
            const type = choice.dataset.filter;
            for (const row of rows) row.hidden = !!type && row.dataset.kind!==type;
            filters.nextElementSibling.textContent = 'Показано двигателей — '+rows.filter(r=>!r.hidden).length;
            window.ym?.(114954399,'reachGoal','generation_filter',{vehicle,type:type||'all'});
        });
    }
    page.addEventListener('click',e=>{
        const link=e.target.closest('tr[data-engine] a');
        if (link) window.ym?.(114954399,'reachGoal','generation_product',{vehicle,engine:link.closest('tr').dataset.engine});
        const action=e.target.closest('[data-vehicle]');
        if (!action) return;
        const chosen=filters?.querySelector('[aria-pressed=true]')?.dataset.filter || (!filters && rows.length===1 ? rows[0].dataset.kind : '');
        const variant=chosen ? chosen+' · '+rows.filter(row=>!row.hidden).map(row=>row.dataset.engine).join(', ') : '';
        window.openCallbackModal('Подбор двигателя по VIN',{selection:vehicle,generation:vehicle,variant},'catalog');
    });
})();
