(() => {
  const disclosure = document.querySelector('.home-vin')
  if (disclosure) enableVinPreview(disclosure)

  function enableVinPreview(details) {
    const summary = details.querySelector('summary')
    const body = details.querySelector('.home-vin-body')
    const form = body.querySelector('form')
    const canHover = matchMedia('(any-hover: hover)')
    let preview = false
    let timer

    function close() {
      clearTimeout(timer)
      preview = false
      details.open = false
    }
    function scheduleClose() {
      clearTimeout(timer)
      if (!preview) return
      timer = setTimeout(() => {
        if (!preview || details.matches(':hover') || body.contains(document.activeElement)) return
        if (form.elements.vinInput.value || form.elements.vinPhone.value || form.elements.vinConsent.checked) return
        close()
      }, 180)
    }
    details.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || !canHover.matches) return
      clearTimeout(timer)
      if (details.open) return
      timer = setTimeout(() => {
        if (!summary.matches(':hover') || details.open) return
        preview = true
        details.open = true
      }, 110)
    })
    details.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse') scheduleClose()
    })
    details.addEventListener('focusout', scheduleClose)
    // Click pins a hover preview. Taps and keyboard activation toggle natively.
    summary.addEventListener('click', event => {
      clearTimeout(timer)
      if (preview && event.pointerType === 'mouse') event.preventDefault()
      preview = false
    })
    body.addEventListener('input', () => { preview = false })
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      clearTimeout(timer)
      if (!details.open) return
      if (details.contains(document.activeElement)) summary.focus({preventScroll:true})
      else if (!preview) return
      close()
    })
  }

  const panel = document.getElementById('homeVehicle')
  if (!panel) return
  const make = document.getElementById('homeMake')
  const model = document.getElementById('homeModel')
  const link = document.getElementById('homeVehicleLink')
  const hub = link.getAttribute('href')
  const catalog = window.homeEngineCatalog
  const groups = new Map()
  for (const group of model.querySelectorAll('optgroup')) {
    groups.set(group.label,group)
  }
  for (const brand of catalog.makes) make.add(new Option(labelMake(brand),brand))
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
    const url = destinations.get(compact(input.value))
    if (url) location.assign(url)
    else window.jumpToCatalogSearch()
  }
  const vin = document.getElementById('vinRequestForm')
  function changeModel() {
    link.href = model.value || (make.value ? catalog.href(make.value,'') : hub)
    link.textContent = make.value ? 'Показать двигатели' : 'Все модели'
    const selected = model.selectedOptions[0]
    const car = [labelMake(make.value),model.value && selected.text].filter(Boolean).join(' ')
    vin.leadDetails = car ? {selection:car, generation:model.value && !selected.dataset.model ? car : ''} : {}
  }
  function changeMake() {
    const brand = make.value
    model.replaceChildren(new Option(brand ? 'Все модели' : 'Сначала выберите марку',''))
    model.disabled = !brand
    if (brand) {
      const pages = groups.get(labelMake(brand))
      const list = document.createElement('optgroup')
      list.label = 'По модели'
      for (const name of catalog.models(brand)) {
        const option = new Option(name,catalog.href(brand,name))
        option.dataset.model = name
        list.append(option)
      }
      model.append(list)
      if (pages) {
        pages.label = 'По поколению'
        model.append(pages)
      }
    }
    model.value = ''
    changeModel()
  }
  link.addEventListener('click', event => {
    if (!make.value || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const name = model.selectedOptions[0].dataset.model
    if (model.value && !name) return
    event.preventDefault()
    catalog.open(make.value,name)
  })
  make.addEventListener('change',changeMake)
  model.addEventListener('change',changeModel)
  changeMake()
  panel.hidden = false
})()
