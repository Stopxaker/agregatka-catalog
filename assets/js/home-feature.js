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
  const groups = new Map()
  for (const group of model.querySelectorAll('optgroup')) {
    groups.set(group.label,group)
    make.add(new Option(group.label,group.label))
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
    const url = destinations.get(compact(input.value))
    if (url) location.assign(url)
    else window.jumpToCatalogSearch()
  }
  const vin = document.getElementById('vinRequestForm')
  function changeModel() {
    link.href = model.value || hub
    link.textContent = make.value ? 'Показать двигатели' : 'Все модели'
    const car = model.value ? make.value+' '+model.selectedOptions[0].text : make.value
    vin.leadDetails = car ? {selection:car, generation:model.value ? car : ''} : {}
    model.required = !!make.value
  }
  function changeMake() {
    const group = groups.get(make.value)
    model.replaceChildren(new Option(group ? 'Выберите модель' : 'Сначала выберите марку',''))
    if (group) model.append(group)
    model.disabled = !group
    model.value = group && group.children.length === 1 ? group.children[0].value : ''
    changeModel()
  }
  link.addEventListener('click', event => {
    if (make.value && !model.value) {
      event.preventDefault()
      model.focus()
      model.reportValidity()
    }
  })
  make.addEventListener('change',changeMake)
  model.addEventListener('change',changeModel)
  changeMake()
  panel.hidden = false
})()
