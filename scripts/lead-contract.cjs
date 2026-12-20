// Offline validation is part of every build. The read-only remote check runs
// immediately before each Pages deployment, never in pull requests.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const contract=require('./lead-contract.json')
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8')
function verify(response){
 assert.deepEqual(response,{schema:contract.schema,consent:contract.consent,handler:contract.files['index.js']},'Incompatible lead handler, deploy the matching backend first')
}
async function check(published=false){
 const endpoint=read('assets/js/lead-config.js').match(/endpoint: '([^']+)'/)[1]
 assert.match(endpoint,/^https:\/\/functions\.yandexcloud\.net\/[a-z0-9]+$/)
 assert.equal(contract.schema,3)
 for(const hash of [contract.archive,...Object.values(contract.files)])assert.match(hash,/^[a-f0-9]{64}$/)
 for(const page of ['index.html','dvigateli/index.html','kpp/index.html','dostavka.html','kontakty.html']){
  const forms=read(page).match(/<form[^>]*data-lead-form[\s\S]*?<\/form>/g)||[]
  assert.equal(forms.length,page==='index.html'?2:1,page)
  for(const form of forms){
   assert(form.includes('action="'+endpoint+'"')&&form.includes('method="post"'),page)
   assert(form.includes('name="Редакция согласия" value="'+contract.consent+'"'),page)
   assert.match(form,/<a href="(?:\.\.\/)?personal-data-consent\.html"[^>]*>Согласие на обработку персональных данных<\/a>/,page)
   for(const flag of ['data-review-request','data-new-request','data-copy-request','data-form-error'])assert(form.includes(flag),flag)
  }
 }
 if(published){
  const res=await fetch(endpoint+'?contract=lead',{headers:{Origin:'https://agregatka77.ru'},redirect:'error',signal:AbortSignal.timeout(20000)})
  if(!res.ok)throw Error('Lead contract HTTP '+res.status)
  verify(await res.json())
 }
 console.log(published?'Deployed handler matches':'Pinned backend',contract.schema,contract.consent,contract.archive)
}
if(require.main===module)check(process.argv.includes('--published')).catch(error=>{console.error(error.message);process.exitCode=1})
module.exports={verify}
