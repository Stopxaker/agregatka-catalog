(()=>{
 const $=id=>document.getElementById(id)
 const metric=(name,params={})=>{try{window.ym?.(114954399,'reachGoal',name,params)}catch{}}
 const context=f=>({form:formKind(f),...window.contactStats?.(f),source:f.dataset.openedFrom||'inline'})
 document.addEventListener('agregatka:request-open',e=>metric('request_open',context(e.target)))
 const invalid=new WeakSet()
 document.addEventListener('invalid',e=>{
  const form=e.target.form
  if(!form?.matches('[data-lead-form]')||invalid.has(form))return
  invalid.add(form)
  metric('lead_error',{...context(form),stage:'form_validation'})
  setTimeout(()=>invalid.delete(form),0)
 },true)
 const started=new WeakSet()
 const formKind=f=>f.id==='vinRequestForm'?'vin':'callback'
 document.addEventListener('input',e=>{
 const f=e.target.form
 if(!f?.matches('form[data-lead-form]')||started.has(f))return
 started.add(f);metric('lead_start',context(f))
 })
 document.addEventListener('agregatka:lead-error',e=>metric('lead_error',{...context(e.target),stage:e.stage||'transport'}))
 document.addEventListener('agregatka:lead-success',e=>started.delete(e.target))
 document.addEventListener('click',e=>{
 const a=e.target.closest('a,button')
 if(!a)return
 if(a.matches('[data-quote]'))metric('quote_click')
 if(a.matches('a[href$="dostavka.html"]'))metric('delivery_click')
 if(a.matches('#dvsGrid a,.product-gallery a'))metric('catalog_open',{...window.contactStats?.(),kind:a.closest('.product-gallery')?'photo':a.hash==='#fit-title'?'fitment':'detail'})
 if(a.matches('a[href^="tel:"]'))metric('contact_phone',window.contactStats?.())
 if(a.matches('a[href^="https://wa.me"],a[href^="https://t.me"],a[href^="https://max.ru"]'))metric('contact_chat',{channel:a.hostname,...window.contactStats?.()})
 if(a.matches('#dvsGrid .motor-actions button[data-item]'))metric('catalog_order',window.contactStats?.())
 if(a.matches('#compareOpen')&&!a.disabled)metric('comparison_open',window.contactStats?.())
 if(a.matches('#compareDialog a[href]'))metric('comparison_detail',window.contactStats?.())
 if(a.matches('a.product-questions-link'))metric('product_questions',window.contactStats?.())
 if(a.matches('a.hero-warranty'))metric('warranty_open',window.contactStats?.())
 },true)
 if(!$('dvsGrid'))return
 let known
 function safeQuery(value){
  if(!value.trim())return 'other'
  if(!known){
   const labels=new Set()
   const rows=[...(window.dvsFitments||[]),...(window.dvsRows||[]),...(window.kppRows||[])]
   for(const [make,model,code,id,,engine,drive,kind] of rows){
    for(const label of [make,model,code,...model.split(' '),...make.split(' ')])if(label)labels.add(label)
    if(kind)for(const label of [engine,drive,kind,...id.split(' ')]){if(label)labels.add(label)}
    if(/^(MP|DV)-/.test(id))labels.add(id)
   }
   known=new Map(Array.from(labels,label=>[key(label),label]))
  }
  return value.trim().split(/\s+/).map(key).map(w=>known.get(w)).filter(Boolean).slice(0,5).join(' ')||'other'
 }
 let timer,previous,source='url'
 document.addEventListener('input',e=>{
 if(e.target=== $('heroSearchInput'))source='hero'
 else if(e.target.closest('#catalog'))source='filters'
 },true)
 document.addEventListener('change',e=>{if(e.target.closest('#catalog select,#productKind'))source='filters'},true)

 function log({page,catalog,intent,results,sensitive,restored}){
 const active=['filterSearch','filterBrand','generation','filterModel','gearType','gearEngine','gearDrive'].some(id=>$(id)?.value)
 if(active&&!restored)window.markCatalogSearch?.()
 clearTimeout(timer)
 timer=setTimeout(()=>{
 const q=$('filterSearch').value
 const params={source:restored?'url':source,page,catalog,intent,type:$('gearType')?.value,engine:$('gearEngine')?.value,drive:$('gearDrive')?.value,device:window.contactStats?.().device,query:sensitive?'private':safeQuery(q),make:$('filterBrand').value,model:$('generation').value||$('filterModel').value,results}
 const sig=JSON.stringify(params)
 if(!q.trim()&&!params.make&&!params.model&&!params.type&&!params.engine&&!params.drive){previous='';return}
 if(previous===sig)return
 previous=sig
 metric('catalog_search',params)
 if(!params.results)metric('catalog_no_results',params)
 },600)
 }
 window.onCatalogResult=log
 if(window.lastCatalogResult)log(window.lastCatalogResult)
 for(const field of [$('heroSearchInput'),$('filterSearch')].filter(Boolean)){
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
 source=field.id==='heroSearchInput'?'hero_hint':'filter_hint'
 close();field.value=v
 if(field.id==='heroSearchInput')window.jumpToCatalogSearch()
 else field.oninput()
 metric('catalog_suggestion',{source})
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
 const pool=window.lookupDvs(field.value,$('filterBrand').value,$('filterModel').value)
 const options=new Set(window.vehicleHints),checked=new Set()
 for(const [b,m,c] of pool){
 const label=b+' '+m+' '+c
 if(checked.has(label))continue
 checked.add(label)
 if(!window.lookupDvs(label,$('filterBrand').value,$('filterModel').value).length)continue
 options.add(label)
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
 if(e.isComposing||e.defaultPrevented)return
 // A highlighted suggestion owns Enter. Otherwise confirm the current results.
 if(e.key==='Enter'&&field.id==='filterSearch'&&active<0&&field.value.trim()){
  e.preventDefault()
  close()
  const vehicles=$('vehicleResults')
  const target=vehicles&&!vehicles.hidden&&!window.lastCatalogResult?.results?vehicles:$('catalog-results')
  target.tabIndex=-1
  target.focus({preventScroll:true})
  target.scrollIntoView({block:'start',behavior:'instant'})
  return
 }
 if(box.hidden)return
 const nodes=[...box.children]
 if(e.key==='Escape'){e.preventDefault();close();return}
 if(e.key==='Enter'&&active>=0){e.stopImmediatePropagation();e.preventDefault();pick(nodes[active].textContent);return}
 if(e.key==='Enter'){close();return}
 if(!['ArrowDown','ArrowUp'].includes(e.key))return
 e.preventDefault()
 active=active<0?(e.key==='ArrowDown'?0:nodes.length-1):(active+(e.key==='ArrowDown'?1:-1)+nodes.length)%nodes.length
 nodes.forEach((el,i)=>el.setAttribute('aria-selected',i===active?'true':'false'))
 field.setAttribute('aria-activedescendant',nodes[active].id);nodes[active].scrollIntoView({block:'nearest'})
 },true)
 window.addEventListener('resize',position);window.addEventListener('scroll',position,{passive:true})
 }
})()
