const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm'),{randomUUID}=require('node:crypto')
process.chdir(__dirname+'/..')
const read=p=>fs.readFileSync(p,'utf8')
global.window={}
require('../assets/js/dvs-data.js')
const search=require('../assets/js/dvs-search.js')(window.dvsFitments)
assert.equal(search('Mitsubishi 4007').length,0)
assert.deepEqual([...new Set(search('Peugeot 4007 4B12').map(r=>r[4]))],['mitsubishi-4b12.html'])
assert.deepEqual([...new Set(search('Ситроен C-Crosser 4B12').map(r=>r[4]))],['mitsubishi-4b12.html'])
assert.equal(search('Nissan X-Trail T32 MR20DE').length,0)
assert.equal(search('Ниссан Кашкай МР20ДЕ').length,1)
const cnt={errors:0,success:0,post:0}
const button={innerHTML:'ok'},input={disabled:false},toast={classList:{toggle(){},remove(){},add(){}},querySelector(){return {}}}
const mock={console:{error(){}},setTimeout(){return 1},clearTimeout(){},Event,AbortController,crypto:{randomUUID},FormData:class{constructor(f){return new Map(Object.entries(f.fields))}},document:{getElementById:()=>toast},window:{AgregatkaLeadConfig:{endpoint:'https://invalid.test/'}},fetch:async(url,o)=>{cnt.post++;mock.payload=JSON.parse(o.body);return {ok:mock.ok,json:async()=>({success:mock.ok})}}}
vm.runInNewContext(read('assets/js/lead-forms.js'),mock)
async function run(){
 for(const id of ['vinRequestForm','callbackRequestForm']){
 button.disabled=input.disabled=false;const form={id,reset(){this.didReset=true},fields:{'Телефон':'0000000000','VIN или Frame номер':'TEST','Имя':'Тест'},getAttribute(){return this.busy},setAttribute(k,v){this.busy=v},removeAttribute(){this.busy=null},querySelector:s=>s==='[data-form-error]'?{hidden:true}:button,querySelectorAll:()=>[input],dispatchEvent:e=>{if(e.type==='agregatka:lead-error')cnt.errors++;else{assert.equal(e.type,'agregatka:lead-success');cnt.success++}}}
 const send=t=>mock.sendLeadForm(form,'MR20DE MP-1152',t)
 const prev=cnt.post
 assert.equal(await send('test'),false)
 form.fields['Согласие на обработку персональных данных']='Да'
 assert.equal(await send(''),false);assert.equal(cnt.post,prev)
 mock.ok=false;assert.equal(await send('test'),false);assert(!button.disabled&&!input.disabled)
 const uuid=mock.payload.request_id
 mock.ok=true;const [first,second]=await Promise.all([send('test'),send('test')]);assert(first&&!second&&form.didReset);assert.equal(cnt.post,prev+2)
 assert.equal(mock.payload.request_id,uuid)
 assert.equal(mock.payload.form_type,id==='vinRequestForm'?'vin':'callback')
 assert(!('delivery' in mock.payload))
 if(id==='callbackRequestForm'){
  form.leadDetails={selection:'Nissan Qashqai'}
  form.fields['Город доставки']='  Ростов-на-Дону  '
  form.fields['Комментарий или VIN']='До терминала'
  mock.ok=false
  await send('test')
  assert.equal(mock.payload.delivery,'Ростов-на-Дону')
  assert.equal(mock.payload.comment,'До терминала')
  assert.equal(mock.payload.selection,'Nissan Qashqai')
  const firstCity=mock.payload.request_id
  form.fields['Город доставки']='Нижний Новгород'
  await send('test')
  assert.notEqual(mock.payload.request_id,firstCity)
  delete form.fields['Город доставки']
  form.leadDetails={delivery:'Казань · ПЭК · 3 900 ₽'}
  mock.ok=true
  assert(await send('test'))
  assert.equal(mock.payload.delivery,form.leadDetails.delivery)
 }
 }
 assert.equal(cnt.success,3);assert.equal(cnt.errors,8)
 // Only an explicit new request may allocate a second ID after uncertain delivery.
 for(const code of ['status_unknown','pending','delivery_unknown','request_conflict','persistence_unknown','captcha_rejected','captcha_unavailable','validation']){
  const restart={},review={hidden:true,querySelector:()=>restart},feedback={},copy={},requests=[],events=[]
  const form={id:'callbackRequestForm',fields:{'Телефон':'0000000000','Согласие на обработку персональных данных':'Да'},
   getAttribute(){return this.busy},setAttribute(k,v){this.busy=v},removeAttribute(){this.busy=null},
   querySelector:k=>({'[data-review-request]':review,'[data-form-error]':feedback,'[data-copy-request]':copy,'button[type="submit"]':button}[k]),
   querySelectorAll:()=>[],dispatchEvent:e=>events.push(e.stage),reset(){}}
  const blocked=['status_unknown','pending','delivery_unknown','request_conflict'].includes(code)
  mock.fetch=async(_,options)=>{
   requests.push(JSON.parse(options.body).request_id)
   return {ok:false,status:409,json:async()=>({success:false,code,retryable:!blocked})}
  }
  const submit=()=>mock.sendLeadForm(form,'AODA','token')
  assert.equal(await submit(),false)
  assert.equal(button.disabled,blocked)
  assert.equal(events[0],code)
  assert.equal(review.hidden,!blocked)
  assert(!copy.hidden&&feedback.textContent.includes(requests[0]))
  if(blocked){
   form.fields['Комментарий или VIN']='test'
   await submit()
   assert.equal(requests.length,1)
   restart.onclick()
   assert(!button.disabled&&copy.hidden&&review.hidden)
  }
  await submit()
  assert.equal(requests.length,2)
  assert.equal(requests[0]!==requests[1],blocked)
  if(blocked)restart.onclick()
 }
 for(const p of fs.readdirSync('dvigateli').filter(p=>p.endsWith('.html'))){
 const html=read('dvigateli/'+p)
 if(html.includes('<meta http-equiv="refresh"')){assert(!html.includes('application/ld+json'));continue}
 const data=html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)
 if(!p.startsWith('marka-')&&p!=='index.html')assert(data,p)
 if(data)JSON.parse(data[1])
 }
 console.log('OK compatibility, structured data, both forms, consent, missing CAPTCHA, error/retry, duplicate click and success events. No external requests.')
}
run().catch(e=>{console.error(e);process.exitCode=1})


const allRows=window.dvsRows.concat(window.dvsFitments)
const find=require('../assets/js/dvs-search.js')(allRows)
for(const [ru,en] of [['тойота камри xv40','Toyota Camry XV40'],['хендай','Hyundai'],['ниссан икс трейл т32','Nissan X-Trail T32'],['Фольксваген Пассат B7','VW Passat B7'],['кашкай мр20де','Qashqai MR20DE'],['форд фокус','Ford Focus']]){
 const matches=find(ru)
 assert(matches.length,ru)
 assert.deepEqual(matches,find(en),ru)
}
assert(find('ниссан каш').some(r=>r[1]==='Qashqai J10'))
assert.equal(find('ниссан кашкай J11 MR20DE').length,0)
assert(find('ниссан кашкай J11 MR20DD').some(r=>r[4]==='nissan-mr20dd.html'))
assert.deepEqual(find('Ниссан Блюбирд Сильфи KG11'),find('Nissan Bluebird Sylphy KG11'))
assert.deepEqual(find('Сузуки Ланди SC25'),find('Suzuki Landy SC25'))
assert(!find('тойота камри XV30 XV40').length)
assert(!find('ниссан икс трейл т30 т31 QR25DE').length)
assert(find('QR25DE','Nissan','X-Trail T30').some(r=>r[4]==='nissan-qr25de.html'))
