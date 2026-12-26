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
})()
