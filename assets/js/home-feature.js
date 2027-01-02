(() => {
  const panel = document.getElementById('homeVehicle')
  if (!panel) return
  const make = document.getElementById('homeMake')
  const model = document.getElementById('homeModel')
  const link = document.getElementById('homeVehicleLink')
  const hub = link.getAttribute('href')
  const catalog = window.homeCatalog
  const groups = new Map()
  for (const group of model.querySelectorAll('optgroup')) {
    groups.set(group.label,group)
  }
  // The full catalog still handles codes, ambiguous names, years and free text.
  // Match exact generation names with the catalog's own Russian alias dictionary.
  const input = document.getElementById('heroSearchInput')
  const compact = s => s.trim().split(/\s+/).map(key).join('')
  const destinations = new Map()
  for (const [brand, group] of groups) {
    for (const option of group.children) {
      for (const name of [option.text, brand+' '+option.text]) {
        const query = compact(name)
        destinations.set(query, destinations.has(query) ? null : option.value)
      }
    }
  }
  input.form.onsubmit = event => {
    event.preventDefault()
    const url = !catalog.gear && destinations.get(compact(input.value))
    if (url) location.assign(url)
    else window.jumpToCatalogSearch()
  }
  const vin = document.getElementById('vinRequestForm')
  const modelLabel = document.getElementById('homeModelLabel')
  const engineLink = document.querySelector('#catalog .gen-catalog-link')
  // The existing vehicle picker owns the category, history and filter transitions.
  const filters = document.getElementById('catalogKind')
  const engines = document.getElementById('catalogEngine')
  const gears = document.getElementById('catalogGear')
  engines.addEventListener('change', () => document.getElementById('productEngine').click())
  gears.addEventListener('change', () => document.getElementById('productGear').click())
  const engineSubject = vin.dataset.leadSubject
  let renderedGear

  function changeModel() {
    const gear = catalog.gear
    const selected = model.selectedOptions[0]
    const generation = !!model.value && !selected.dataset.model
    const car = [labelMake(make.value),model.value && selected.text].filter(Boolean).join(' ')
    link.href = model.value || (make.value || gear ? catalog.href(make.value,'') : hub)
    link.textContent = gear ? (make.value ? 'Показать КПП' : 'Все КПП')
                            : (make.value ? 'Показать двигатели' : 'Все модели')
    vin.dataset.leadSubject = gear ? 'Подбор КПП по VIN' : engineSubject
    vin.leadDetails = car ? {selection:car, generation:generation ? car : ''} : {}
  }

  function changeMake(name='') {
    const brand = make.value
    const pages = !catalog.gear && groups.get(labelMake(brand))
    modelLabel.textContent = catalog.gear || (brand && !pages) ? 'Модель' : 'Модель и поколение'
    model.replaceChildren(new Option(brand ? 'Все модели' : 'Сначала выберите марку',''))
    model.disabled = !brand
    if (brand) {
      const list = document.createElement('optgroup')
      list.label = 'По модели'
      for (const item of catalog.models(brand)) {
        const option = new Option(item,catalog.href(brand,item))
        option.dataset.model = item
        list.append(option)
      }
      model.append(list)
      if (pages) {
        pages.label = 'По поколению'
        model.append(pages)
      }
    }
    model.value = name ? catalog.href(brand,name) : ''
    if (model.selectedIndex < 0) model.value = ''
    changeModel()
  }

  // Restore selection after catalog shortcuts, browser navigation and code searches.
  catalog.pending = () => ({make:make.value,model:model.selectedOptions[0]?.dataset.model})
  catalog.sync = () => {
    engines.checked = !catalog.gear
    gears.checked = catalog.gear
    if (renderedGear !== catalog.gear) {
      renderedGear = catalog.gear
      make.replaceChildren(new Option('Выберите марку',''))
      for (const brand of catalog.makes) make.add(new Option(labelMake(brand),brand))
      if (engineLink) engineLink.hidden = renderedGear
    }
    make.value = catalog.make
    if (make.selectedIndex < 0) make.value = ''
    changeMake(catalog.model)
  }
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const choice = catalog.pending()
    if ((!choice.make && !catalog.gear) || (model.value && !choice.model)) return
    event.preventDefault()
    catalog.open(choice.make,choice.model)
  })
  make.addEventListener('change',() => changeMake())
  model.addEventListener('change',changeModel)
  catalog.sync()
  panel.hidden = false
  filters.hidden = false
  setupWarehousePhoto()
  setupVin()
  setupContact()
  setupMotion()

  function setupWarehousePhoto() {
    const link = document.querySelector('.lb-warehouse[aria-controls]')
    const dialog = document.getElementById('warehousePhoto')
    if (!link || !dialog?.showModal) return
    link.addEventListener('click', event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      dialog.showModal()
    })
    dialog.querySelector('button').onclick = () => dialog.close()
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close()
    })
    dialog.addEventListener('close', () => link.focus({preventScroll:true}))
  }

  // Reuse the VIN form, including its consent, CAPTCHA, retry and success state.
  function setupVin() {
    const dialog = document.getElementById('vinDialog')
    const title = document.getElementById('vinTitle')
    const selection = document.getElementById('vinSelection')
    const close = dialog.querySelector('.vin-close')
    let origin
    function open(event) {
      if (dialog.open) return
      origin = event.currentTarget
      vin.dataset.openedFrom = origin.closest('#quickContact') ? 'mobile' : origin.closest('header') ? 'header' : 'inline'
      const variant = catalog.marking
      changeModel()
      if (variant) vin.leadDetails.variant = variant
      selection.textContent = [vin.leadDetails.selection, variant].filter(Boolean).join(' · ')
      selection.hidden = !selection.textContent
      title.textContent = catalog.gear ? 'Подбор КПП по VIN или номеру кузова' : 'Подбор двигателя по VIN или номеру кузова'
      dialog.showModal()
      dialog.scrollTop = 0
      vin.dispatchEvent(new Event('agregatka:request-open', {bubbles:true}))
    }
    for (const button of document.querySelectorAll('button[aria-controls="vinDialog"], .store-head button[data-vk-click-goal="vin_pick_click"], #catalogRequest')) {
      button.setAttribute('aria-haspopup','dialog')
      button.setAttribute('aria-controls','vinDialog')
      button.removeAttribute('onclick')
      button.onclick = open
    }
    const busy = () => vin.getAttribute('aria-busy') === 'true'
    close.onclick = () => { if (!busy()) dialog.close() }
    dialog.addEventListener('click', event => { if (event.target === dialog) close.click() })
    dialog.addEventListener('cancel', event => { if (busy()) event.preventDefault() })
    dialog.addEventListener('close', () => {
      vin.dispatchEvent(new Event('lead:cancel'))
      requestAnimationFrame(() => origin?.focus({preventScroll:true}))
    })
  }

  function setupContact() {
    const bar = document.getElementById('quickContact')
    const options = document.getElementById('quickMessages')
    const toggle = bar.querySelector('[aria-controls="quickMessages"]')
    const mobile = matchMedia('(max-width:1023px)')
    const footer = document.querySelector('footer')
    const grid = document.getElementById('dvsGrid')
    const compare = document.querySelector('.compare-bar')
    const pager = document.querySelector('.motor-nav')
    const empty = document.getElementById('catalogRequest')
    const callback = document.getElementById('callbackModal')
    // Share the actual configured destinations and icons with the header.
    for (const a of document.querySelectorAll('.compact-contact a')) options.append(a.cloneNode(true))
    function messages(open) {
      options.hidden = !open
      toggle.setAttribute('aria-expanded', String(open))
    }
    toggle.onclick = () => messages(options.hidden)
    options.addEventListener('click', () => messages(false))
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !options.hidden) {
        messages(false)
        toggle.focus({preventScroll:true})
      }
    })
    for (const type of ['pointerdown','focusin']) document.addEventListener(type, event => {
      if (!options.hidden && !bar.contains(event.target)) messages(false)
    })

    // Check just the visible page of offers. Make room for their actions and the comparison bar.
    let frame
    function update() {
      frame = 0
      const active = document.activeElement
      const blocked = !mobile.matches || scrollY < innerHeight || footer.getBoundingClientRect().top <= innerHeight ||
        active?.matches('input,textarea,select,[contenteditable=true]') ||
        document.querySelector('dialog[open], .store-menu[aria-expanded=true], .compact-contact[open]') ||
        !callback.classList.contains('hidden') || (compare && !compare.hidden)
      const edge = innerHeight - bar.offsetHeight - 4
      const overlaps = node => {
        const r = node.getBoundingClientRect()
        return r.top < innerHeight && r.bottom > edge
      }
      const overlap = !blocked && ((innerWidth <= 620 && overlaps(pager)) || overlaps(empty) ||
        [...grid.querySelectorAll('.motor-footer, .motor-info summary')].some(overlaps))
      const show = !blocked && !overlap
      if (!show && !options.hidden) messages(false)
      bar.toggleAttribute('data-active',show)
    }
    function schedule() {
      if (!frame && (mobile.matches || bar.hasAttribute('data-active'))) frame = requestAnimationFrame(update)
    }
    bar.hidden = false
    for (const type of ['resize','scroll','pageshow']) window.addEventListener(type,schedule,{passive:true})
    for (const type of ['focusin','focusout','toggle']) document.addEventListener(type,schedule,true)
    window.visualViewport?.addEventListener('resize',schedule)
    mobile.addEventListener('change', schedule)
    const state = new MutationObserver(schedule)
    for (const el of [compare,callback,document.querySelector('.store-menu'),...document.querySelectorAll('dialog')]) {
      if (el) state.observe(el,{attributes:true,attributeFilter:['hidden','open','class','aria-expanded']})
    }
    const size = new ResizeObserver(schedule)
    size.observe(grid)
    size.observe(bar)
    schedule()
  }

  function setupMotion() {
    const reduced = matchMedia('(prefers-reduced-motion:reduce)')
    const grid = document.getElementById('dvsGrid')
    let animation
    // Only animate a new result set. Swiping and history restoration own their transitions.
    catalog.onResults = () => {
      animation?.cancel()
      if (reduced.matches || !grid.animate || !grid.getClientRects().length) return
      animation = grid.animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'none'}],
        {duration:150,easing:'cubic-bezier(.23,1,.32,1)'})
    }
    let frame
    const stop = () => cancelAnimationFrame(frame)
    for (const type of ['wheel','touchstart','keydown','pointerdown']) window.addEventListener(type,stop,{passive:true})
    reduced.addEventListener('change', () => { stop(); animation?.cancel() })
    document.addEventListener('click', event => {
      const a = event.target.closest('a[href^="#"]')
      if (!a || !event.detail || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey ||
          event.shiftKey || event.altKey || reduced.matches || a.matches('.skip-main')) return
      const target = document.getElementById(a.hash.slice(1))
      if (!target || !target.getClientRects().length || target.closest('details:not([open])')) return
      event.preventDefault()
      stop()
      if (location.hash !== a.hash) history.pushState(history.state,'',a.hash)
      if (target.tabIndex < 0) target.tabIndex = -1
      target.focus({preventScroll:true})
      const start = scrollY
      const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
      const delta = target.getBoundingClientRect().top - offset
      const begin = performance.now()
      const step = time => {
        const t = Math.max(0,Math.min(1,(time-begin)/360))
        scrollTo({top:start+delta*(1-(1-t)**3),behavior:'instant'})
        if (t < 1) frame = requestAnimationFrame(step)
      }
      frame = requestAnimationFrame(step)
    })
  }
})()
