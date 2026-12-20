const assert = require('node:assert/strict')
const vm = require('node:vm')

// Exercise the controls generated for both pages, including equal-rate cities and carriers.
module.exports = read => {
  const script = new vm.Script(read('assets/js/calculator.js'))
  const compact = read('index.html').split('id="delivery"')[1].split('</section>')[0]
  const full = read('dostavka.html')
  assert.match(compact, /<a class="delivery-action" href="dostavka.html">Полный калькулятор/)
  assert(!compact.includes('id="requestDelivery"'))
  assert(full.includes('id="requestDelivery"') && !full.includes('id="calcCarrier"'))

  function mount(html, hash = '') {
    const link = Object.assign(new URL('https://agregatka77.ru/dostavka.html'), {addEventListener})
    const fields = {deliveryPrice:{}, deliveryDays:{}, requestDelivery:{addEventListener}}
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
    const document = {getElementById:id=>fields[id],querySelectorAll:s=>s==='.carrier-btn'?controls:[link]}
    const window = {addEventListener, openCallbackModal(subject,details) { fields.request = {subject,...details} }}
    script.runInNewContext({window,document,URLSearchParams,location:{hash}})
    return {fields,controls,link,amount:()=>Number(fields.deliveryPrice.textContent.replace(/\D/g,''))}
  }

  const home = mount(compact)
  const {calcCity,calcWeight,calcCarrier} = home.fields
  assert.equal(home.amount(),3900)
  assert.equal(mount(full,'#city=bad&cargo=0&carrier=2').amount(),3900)
  assert.deepEqual([calcCity,calcWeight,calcCarrier].map(f=>f.options.length),[11,3,4])
  let count = 0
  for (const city of calcCity.options) for (const load of calcWeight.options) for (const company of calcCarrier.options) {
    calcCity.value = city.value
    calcWeight.value = load.value
    calcCarrier.value = company.value
    calcCarrier.change()
    const amount = Math.round(load.dataset.base * city.dataset.factor * company.dataset.factor / 100) * 100
    assert.equal(home.amount(),amount)
    assert.equal(home.fields.deliveryDays.textContent,city.dataset.days)
    const page = mount(full,home.link.hash)
    const {fields,controls} = page
    assert.equal(fields.calcCity.value,city.value)
    assert.equal(fields.calcWeight.value,load.value)
    assert.deepEqual(controls.filter(b=>b.pressed).map(b=>b.value),[company.value])
    assert.equal(page.amount(),amount)
    assert(fields.deliveryDays.textContent.includes(city.dataset.days))
    fields.requestDelivery.click()
    assert.equal(fields.request.subject,'Доставка · '+city.textContent)
    assert.equal(fields.request.delivery,[city.textContent,load.textContent,company.textContent,home.fields.deliveryPrice.textContent,city.dataset.days].join(' · '))
    for (const button of controls) {
      button.click()
      assert(button.pressed && controls.filter(b=>b.pressed).length===1)
      assert.equal(page.amount(),Math.round(load.dataset.base * city.dataset.factor * button.dataset.factor / 100) * 100)
    }
    count++
  }
  return count
}
