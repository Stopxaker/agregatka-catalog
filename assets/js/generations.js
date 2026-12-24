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
        const entries = [...page.querySelectorAll('[data-terms]')].map(a=>[a,a.dataset.terms.split(/\s+/).map(normalize)]);
        function alternatives(word){
            const raw=word.toLowerCase().replace(/б/g,'b').replace(/г/g,'g').replace(/д/g,'d').replace(/ф/g,'f').replace(/з/g,'z');
            const n=raw.replace(/н/g,'n');
            const spoken=n.replace(/с/g,'s').replace(/в/g,'v').replace(/х/g,'h').replace(/у/g,'u').replace(/р/g,'r').replace(/ц/g,'c').replace(/к/g,'k');
            const variants=[word,raw,n,spoken];
            if(/[а-я]/i.test(word))variants.push(spoken.replace(/^s/,'c').replace('v','w'),spoken.replace(/^([v]?)ku?(?=[grd])/,'$1q'));
            return [...new Set(variants.map(normalize))].filter(Boolean);
        }
        const status = page.querySelector('.gen-count');
        const search = () => {
            const words = input.value.split(/\s+/).map(alternatives).filter(w=>w.length);
            let count = 0;
            for (const [a,key] of entries) {
                a.hidden = !words.every(group=>group.some(w=>key.some(term=>term.includes(w))));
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
        const row=action.closest('tr[data-engine]');
        const variant=row ? row.dataset.kind+' · '+row.dataset.engine :
            chosen ? chosen+' · '+rows.filter(row=>!row.hidden).map(row=>row.dataset.engine).join(', ') : '';
        window.openCallbackModal('Подбор двигателя по VIN',{selection:vehicle,generation:vehicle,variant},'catalog');
    });
})();
