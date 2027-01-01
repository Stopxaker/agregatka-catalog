const assert = require('node:assert/strict')
const vm = require('node:vm')

// Exercise the controls generated for both pages, including equal-rate cities and carriers.
module.exports = read => {
  const script = new vm.Script(read('assets/js/calculator.js'))
  const section = read('index.html').split('id="delivery"')[1].split('</section>')[0]
  const full = read('dostavka.html')
  assert.match(section, /<a class="delivery-page-link" href="dostavka\.html">\s*Открыть на отдельной странице/)
  const note = read('scripts/delivery-note.html').trim().replaceAll('\r\n','\n')
  assert.match(note,/Для отправки коробки передач выберите «Отдельная КПП»\.<\/p>\s*<p [^>]+>Тарифы на доставку устанавливает перевозчик\./)
  for (const html of [section,full]) {
    const block = html===full ? full.split('id="shipping"')[1].split('</section>')[0] : section
    assert.equal(block.replaceAll('\r\n','\n').split(note).length,2)
    assert.equal((block.match(/на полную стоимость/g)||[]).length,1)
    assert.equal((html.match(/class="delivery-page-link"/g) || []).length,html===section?1:0)
    assert(!html.includes('id="calcCarrier"'))
    for (const id of ['calcCity','calcWeight','deliveryPrice','deliveryDays','requestDelivery','requestOtherCity']) {
      assert.equal(html.split('id="'+id+'"').length,2,id)
    }
    assert.match(html,/<button [^>]*id="requestOtherCity"[^>]*aria-controls="callbackModal"[^>]*>Запросить расчёт для другого города<\/button>/)
  }

  const offers = [...full.matchAll(/<a href="(dvigateli\/[^"]+)" data-shipping-sku="([^"]+)">([^<]+)<\/a>/g)]
    .map(([,href,shippingSku,textContent])=>({href,dataset:{shippingSku},textContent}))
  const gearboxes = [...full.matchAll(/<a href="(kpp\/[^"]+)" data-shipping-sku="([^"]+)" data-cargo="transmission">([^<]+)<\/a>/g)]
    .map(([,href,shippingSku,textContent])=>({href,dataset:{shippingSku,cargo:'transmission'},textContent}))
  const products = [...offers,...gearboxes]
  assert.equal(products.length, new Set(products.map(a => a.dataset.shippingSku)).size)
  function mount(html, hash = '', state = {other:'unchanged'}) {
    const link = Object.assign(new URL('https://agregatka77.ru/dostavka.html'), {addEventListener})
    const fields = {deliveryPrice:{}, deliveryDays:{}, requestDelivery:{addEventListener}, requestOtherCity:{addEventListener}}
    if (html === full) {
      const back = {removeAttribute(name) { delete this[name] }}
      fields.deliveryProduct = {querySelector:()=>back,back}
    }
    const controls = []
    function addEventListener(event, fn) { this[event] = fn }
    function option(attrs, textContent) {
      const dataset = Object.fromEntries([...attrs.matchAll(/data-(\w+)="([^"]+)"/g)].map(([,k,v])=>[k,v]))
      return {value:attrs.match(/value="([^"]+)"/)[1], dataset, textContent, addEventListener}
    }
    for (const [,id,body] of html.matchAll(/<select id="(calc\w+)"[^>]*>([\s\S]*?)<\/select>/g)) {
      const options = [...body.matchAll(/<option ([^>]+)>([^<]+)<\/option>/g)]
      fields[id] = {
        options:options.map(([,attrs,text])=>option(attrs,text)), addEventListener,
        selectedIndex:Math.max(0, options.findIndex(([,attrs])=>attrs.includes('selected'))),
        get value() { return this.options[this.selectedIndex].value },
        set value(key) { this.selectedIndex = this.options.findIndex(o=>o.value===key) }
      }
    }
    for (const [,attrs,label] of html.matchAll(/<button ([^>]*class="carrier-btn[^>]*)>([^<]+)<\/button>/g)) {
      controls.push({...option(attrs,label), pressed:attrs.includes('aria-pressed="true"'),
        getAttribute() { return String(this.pressed) },
        setAttribute(name,value) { assert.equal(name,'aria-pressed'); this.pressed = value==='true' },
        classList:{toggle(){}}})
    }
    const links = html===section ? [link] : []
    const document = {getElementById:id=>fields[id],querySelectorAll:s=>({
      'a[data-shipping-sku]':html === full ? products : [],
      '.carrier-btn':controls, 'body[data-page="home"] a[href="dostavka.html"]':links
    }[s] || [])}
    const narrow = {matches:html===section, addEventListener}
    const window = {matchMedia:()=>narrow, addEventListener, openCallbackModal(subject,details,source) { fields.request = {subject,source,...details} }}
    const history = {state, replaceState(value) { this.state = value }}
    script.runInNewContext({window,document,history,URLSearchParams,location:{hash,pathname:html===section?'/':'/dostavka.html'}})
    return {fields,controls,link,narrow,history,amount:()=>Number(fields.deliveryPrice.textContent.replace(/\D/g,''))}
  }

  const home = mount(section,'#delivery')
  const {calcCity,calcWeight} = home.fields
  assert.equal(home.amount(),3900)
  assert.equal(calcWeight.options[1].label,'ДВС с навесным ≈ 115 кг')
  home.narrow.matches = false
  home.narrow.change()
  assert.equal(calcWeight.options[1].label,calcWeight.options[1].textContent)
  assert.equal(mount(full,'#city=bad&cargo=0&carrier=2').amount(),3900)
  assert.deepEqual([calcCity.options.length,calcWeight.options.length,home.controls.length],[11,4,4])
  const params = () => Object.fromEntries(new URLSearchParams(home.link.hash.slice(1)))
  assert.deepEqual(params(),{city:'spb',cargo:'assembled',carrier:'pek'})
  let count = 0
  const engines = calcWeight.options.filter(o=>o.dataset.base)
  assert.equal(engines.length,3)
  for (const city of calcCity.options) for (const load of engines) for (const company of home.controls) {
    calcCity.value = city.value
    calcCity.change()
    assert.equal(params().city,city.value)
    calcWeight.value = load.value
    calcWeight.change()
    assert.equal(params().cargo,load.value)
    company.click()
    assert.deepEqual(params(),{city:city.value,cargo:load.value,carrier:company.value})
    const amount = Math.round(load.dataset.base * city.dataset.factor * company.dataset.factor / 100) * 100
    home.link.click()
    assert.equal(home.history.state.other,'unchanged')
    const page = mount(full,home.link.hash)
    const back = mount(section,'#delivery',home.history.state)
    for (const form of [home,page,back]) {
      const {fields,controls} = form
      assert.equal(fields.calcCity.value,city.value)
      assert.equal(fields.calcWeight.value,load.value)
      assert.equal(controls.length,4)
      assert.deepEqual(controls.filter(b=>b.pressed).map(b=>b.value),[company.value])
      assert.equal(form.amount(),amount)
      assert(fields.deliveryDays.textContent.includes(city.dataset.days))
      fields.request = null
      fields.requestDelivery.click()
      assert.equal(fields.request.subject,'Доставка · '+city.textContent)
      assert.equal(fields.request.delivery,[city.textContent,load.textContent,company.textContent,home.fields.deliveryPrice.textContent,city.dataset.days].join(' · '))
      fields.requestOtherCity.click()
      assert.deepEqual(fields.request,{subject:'Расчёт доставки в другой город',source:'delivery'})
      assert.equal(fields.calcCity.value,city.value)
    }
    for (const button of page.controls) {
      button.click()
      assert(button.pressed && page.controls.filter(b=>b.pressed).length===1)
      assert.equal(page.amount(),Math.round(load.dataset.base * city.dataset.factor * button.dataset.factor / 100) * 100)
    }
    count++
  }
  // A standalone gearbox needs a manual quote. No engine price or transit time may survive.
  calcWeight.value = 'transmission'
  calcWeight.change()
  for (const city of calcCity.options) for (const company of home.controls) {
    calcCity.value = city.value
    calcCity.change()
    company.click()
    assert.equal(params().cargo,'transmission')
    for (const {fields} of [home, mount(full, home.link.hash)]) {
      assert.equal(fields.deliveryPrice.textContent,'По запросу')
      assert(!fields.deliveryDays.textContent.includes(city.dataset.days))
      assert.equal(fields.deliveryDays.textContent,'Менеджер уточнит стоимость и сроки доставки в ТК «'+company.textContent.trim()+'».')
      fields.requestDelivery.click()
      assert.equal(fields.request.delivery,[city.textContent,'Отдельная КПП (по запросу)',company.textContent].join(' · '))
      fields.requestOtherCity.click()
      assert.equal(fields.request.delivery,undefined)
      assert.match(fields.request.subject,/КПП/)
    }
  }
  for (const box of gearboxes) {
    const sku = box.dataset.shippingSku
    const hash = '#cargo=transmission&sku=' + encodeURIComponent(sku)
    assert(read(box.href).includes('../dostavka.html'+hash.replace('&','&amp;')),sku)
    for (const target of [hash,hash.replace('transmission','engine')]) {
      const {fields} = mount(full,target)
      assert.equal(fields.calcWeight.value,'transmission',sku)
      assert.equal(fields.deliveryPrice.textContent,'По запросу')
      assert.equal(fields.deliveryProduct.back.href,box.href)
      for (const button of [fields.requestDelivery, fields.requestOtherCity]) {
        button.click()
        assert.equal(fields.request.sku,sku)
        assert(fields.request.selection.includes(sku))
        assert(!fields.request.delivery?.includes('₽'))
      }
      fields.calcWeight.value = 'assembled'
      fields.calcWeight.change()
      fields.requestDelivery.click()
      assert(fields.deliveryProduct.hidden && !fields.request.sku && !fields.request.selection)
      assert(fields.request.delivery.includes('₽'))
    }
  }
  // Exercise every generated deep link, including alternative equipment and multiple SKUs.
  const unknown = mount(full,'#city=spb&sku=unknown').fields
  assert(unknown.deliveryProduct.hidden)
  unknown.requestDelivery.click()
  assert(!unknown.request.sku && !unknown.request.selection)
  for (const offer of offers) {
    const product = read(offer.href), sku = offer.dataset.shippingSku
    assert(product.includes('data-sku="'+sku+'"') && product.includes('Доставка по Р'),sku)
    const configs = product.match(/<dt>Комплектация<\/dt><dd>([^<]+)<\/dd>/)[1]
    const routes = [...product.matchAll(/href="\.\.\/dostavka\.html(#city=[^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&'))
    assert(routes.length && new Set(routes).size===routes.length,sku)
    const loads = new Set()
    for (const hash of routes) {
      const params = new URLSearchParams(hash.slice(1))
      const fields = mount(full,hash).fields
      const {deliveryProduct,calcCity,calcWeight} = fields
      assert.equal(params.get('sku'),sku)
      assert.equal(params.get('carrier'),'pek')
      assert.equal(calcCity.value,params.get('city'))
      assert.equal(calcWeight.value,params.get('cargo'))
      loads.add(calcWeight.value)
      assert(!deliveryProduct.hidden && deliveryProduct.back.href === offer.href)
      fields.requestDelivery.click()
      assert.equal(fields.request.sku, sku)
      assert(fields.request.selection.includes(sku))
      fields.requestOtherCity.click()
      assert.equal(fields.request.sku, sku)
      assert.equal(fields.request.source,'delivery')
      assert.equal(fields.request.delivery,undefined)
      calcWeight.value = 'transmission'
      calcWeight.change()
      fields.requestDelivery.click()
      assert(deliveryProduct.hidden && !fields.request.sku && !fields.request.selection)
      assert.equal(fields.deliveryPrice.textContent,'По запросу')
    }
    assert.equal(loads.has('engine'),configs.includes('без навесного'))
    assert.equal(loads.has('assembled'),configs.includes('с навесным'))
    assert(!loads.has('kit'))
  }
  return count
}
