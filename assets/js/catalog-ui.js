(()=>{
 const $=id=>document.getElementById(id)
 const metric=(name,params={})=>{try{window.ym?.(114954399,'reachGoal',name,params)}catch{}}
 const modal=$('callbackModal')
 let returnFocus
 document.addEventListener('click',e=>{
 const a=e.target.closest('a,button')
 if(!a)return
 if(a.matches('#dvsGrid a,.fit-row,.product-gallery a'))metric('catalog_open',{kind:a.closest('.product-gallery')?'photo':a.matches('.fit-row')?'fitment':'detail'})
 if(a.matches('a[href^="tel:"]'))metric('contact_phone')
 if(a.matches('a[href^="https://wa.me"],a[href^="https://t.me"],a[href^="https://max.ru"]'))metric('contact_chat',{channel:a.hostname})
 if(a.closest('#dvsGrid')&&a.matches('button'))metric('catalog_order')
 },true)
 if(modal){
 const observer=new MutationObserver(()=>{
 if(modal.classList.contains('hidden')){returnFocus?.focus({preventScroll:true});return}
 returnFocus=document.activeElement
 metric('request_open',{source:location.pathname.includes('dvigateli')?'catalog':'home'})
 modal.querySelector('input[name="Имя"]')?.focus({preventScroll:true})
 })
 observer.observe(modal,{attributeFilter:['class']})
 document.addEventListener('keydown',e=>{
 if(modal.classList.contains('hidden'))return
 if(e.key==='Escape')closeCallbackModal()
 if(e.key!=='Tab')return
 const items=[...modal.querySelectorAll('button:enabled,input:enabled,a[href]')].filter(n=>n.tabIndex>=0&&n.getClientRects().length)
 if(items.length&&document.activeElement===(e.shiftKey?items[0]:items.at(-1))){e.preventDefault();(e.shiftKey?items.at(-1):items[0]).focus()}
 })
 }
 if(!$('dvsGrid'))return
 const rows=window.dvsFitments.concat(window.dvsRows)
 const unique=new Map()
 for(const [make,model,code] of rows)for(const label of [make,code,make+' '+model,make+' '+model+' '+code])if(!unique.has(label))unique.set(label,key(label))
 const known=new Map()
 for(const [make,model,code,id] of rows)for(const label of [make,model,code,...model.split(' '),...make.split(' '),...(/^(MP|DV)-/.test(id)?[id]:[])])if(label)known.set(key(label),label)
 const safeQuery=v=>v.trim().split(/\s+/).map(key).map(w=>known.get(w)).filter(Boolean).slice(0,5).join(' ')||'other'
 let timer,previous
 function log(){
 clearTimeout(timer)
 timer=setTimeout(()=>{
 const q=$('filterSearch').value+' '+$('filterCode').value
 const params={query:safeQuery(q),make:$('filterBrand').value,model:$('filterModel').value,scope:$('scope').value,results:Number($('catalogCount').textContent.replace(/\D/g,''))}
 const sig=JSON.stringify(params)
 if(!q.trim()&&!params.make&&!params.model&&!params.scope){previous='';return}
 if(previous===sig)return
 previous=sig
 metric('catalog_search',params)
 if(!params.results)metric('catalog_no_results',params)
 },600)
 }
 new MutationObserver(log).observe($('catalogCount'),{childList:true})
 for(const field of [$('heroSearchInput'),$('filterSearch'),$('filterCode')]){
 const box=document.createElement('div')
 box.className='search-suggest';box.hidden=true;box.id=field.id+'-hints'
 box.setAttribute('role','listbox');box.setAttribute('aria-label','Варианты поиска')
 document.body.append(box)
 field.setAttribute('role','combobox');field.setAttribute('aria-controls',box.id);field.setAttribute('aria-autocomplete','list')
 field.autocomplete='off'
 let active=-1
 function close(){box.hidden=true;field.setAttribute('aria-expanded','false');field.removeAttribute('aria-activedescendant');active=-1}
 close()
 function pick(v){
 close();field.value=v
 if(field.id==='heroSearchInput')window.jumpToCatalogSearch()
 else field.oninput()
 metric('catalog_suggestion')
 }
 function position(){
 if(box.hidden)return
 const r=field.getBoundingClientRect()
 box.style.left=r.left+'px';box.style.top=(r.bottom+5)+'px'
 box.style.width=Math.min(Math.max(r.width,275),innerWidth-r.left-12)+'px'
 box.style.maxHeight=Math.min(300,innerHeight-r.bottom-10)+'px'
 }
 field.addEventListener('input',()=>{
 close();box.replaceChildren()
 const val=field.value.trim().split(/\s+/).map(key).join('')
 if(val.length<2)return
 const isCode=field.id==='filterCode'
 const pool=field=== $('heroSearchInput')?rows:rows.filter(r=>(!$('filterBrand').value||$('filterBrand').value===r[0])&&(!$('filterModel').value||$('filterModel').value===r[1]))
 const options=new Set()
 for(const [b,m,c] of pool){
 const label=isCode?c:b+' '+m+' '+c
 if((unique.get(label)||key(label)).includes(val))options.add(label)
 if(options.size===6)break
 }
 for(const label of options){
 const el=document.createElement('div')
 el.textContent=label;el.id=box.id+box.childElementCount;el.setAttribute('role','option')
 el.onmousedown=e=>e.preventDefault();el.onclick=()=>pick(label)
 box.append(el)
 }
 if(options.size){box.hidden=false;position();field.setAttribute('aria-expanded','true')}
 })
 field.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==field)close()},150))
 field.addEventListener('keydown',e=>{
 if(box.hidden)return
 const nodes=[...box.children]
 if(e.key==='Escape'){close();return}
 if(e.key==='Enter'&&active>=0){e.preventDefault();pick(nodes[active].textContent);return}
 if(e.key==='Enter'){close();return}
 if(!['ArrowDown','ArrowUp'].includes(e.key))return
 e.preventDefault()
 active=active<0?(e.key==='ArrowDown'?0:nodes.length-1):(active+(e.key==='ArrowDown'?1:-1)+nodes.length)%nodes.length
 nodes.forEach((el,i)=>el.setAttribute('aria-selected',i===active?'true':'false'))
 field.setAttribute('aria-activedescendant',nodes[active].id);nodes[active].scrollIntoView({block:'nearest'})
 })
 window.addEventListener('resize',position);window.addEventListener('scroll',position,{passive:true})
 }
})()
