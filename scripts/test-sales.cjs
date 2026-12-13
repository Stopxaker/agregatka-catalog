const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm'),{randomUUID}=require('node:crypto')
process.chdir(__dirname+'/..')
const read=p=>fs.readFileSync(p,'utf8')
global.window={}
require('../assets/js/dvs-data.js')
const search=require('../assets/js/dvs-search.js')(window.dvsFitments)
assert.equal(search('Mitsubishi 4007').length,0)
assert.equal(search('Peugeot 4007 4B12').length,1)
assert.equal(search('Ситроен C-Crosser 4B12').length,1)
assert.equal(search('Nissan X-Trail T32 MR20DE').length,0)
assert.equal(search('Ниссан Кашкай МР20ДЕ').length,1)
const cnt={success:0,post:0}
const button={innerHTML:'ok'},input={disabled:false},toast={classList:{toggle(){},remove(){},add(){}},querySelector(){return {}}}
const mock={console:{error(){}},setTimeout(){return 1},clearTimeout(){},Event,AbortController,crypto:{randomUUID},FormData:class{constructor(f){return new Map(Object.entries(f.fields))}},document:{getElementById:()=>toast},window:{AgregatkaLeadConfig:{endpoint:'https://invalid.test/'}},fetch:async(url,o)=>{cnt.post++;mock.payload=JSON.parse(o.body);return {ok:mock.ok,json:async()=>({success:mock.ok})}}}
vm.runInNewContext(read('assets/js/lead-forms.js'),mock)
async function run(){
 for(const id of ['vinRequestForm','callbackRequestForm']){
 button.disabled=input.disabled=false;const form={id,fields:{'Телефон':'0000000000','VIN или Frame номер':'TEST','Имя':'Тест'},getAttribute(){return this.busy},setAttribute(k,v){this.busy=v},removeAttribute(){this.busy=null},querySelector:()=>button,querySelectorAll:()=>[input],dispatchEvent:e=>{assert.equal(e.type,'agregatka:lead-success');cnt.success++}}
 const send=t=>mock.sendLeadForm(form,'MR20DE MP-1152',t)
 const prev=cnt.post
 assert.equal(await send('test'),false)
 form.fields['Согласие на обработку персональных данных']='Да'
 assert.equal(await send(''),false);assert.equal(cnt.post,prev)
 mock.ok=false;assert.equal(await send('test'),false);assert(!button.disabled&&!input.disabled)
 const uuid=mock.payload.request_id
 mock.ok=true;const [first,second]=await Promise.all([send('test'),send('test')]);assert(first&&!second);assert.equal(cnt.post,prev+2)
 assert.equal(mock.payload.request_id,uuid)
 assert.equal(mock.payload.form_type,id==='vinRequestForm'?'vin':'callback')
 }
 assert.equal(cnt.success,2)
 for(const p of fs.readdirSync('dvigateli').filter(p=>p.endsWith('.html'))){
 const html=read('dvigateli/'+p)
 const data=html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)
 if(!p.startsWith('marka-')&&p!=='index.html')assert(data,p)
 if(data)JSON.parse(data[1])
 }
 console.log('OK compatibility, structured data, both forms, consent, missing CAPTCHA, error/retry, duplicate click and success events. No external requests.')
}
run().catch(e=>{console.error(e);process.exitCode=1})

