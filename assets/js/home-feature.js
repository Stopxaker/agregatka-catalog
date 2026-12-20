(() => {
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
