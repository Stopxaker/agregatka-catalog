// Assemble a new release. No network, publishing, deletion or credential copies.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {execFileSync}=require('node:child_process'),crypto=require('node:crypto')
const root=path.resolve(__dirname,'..')
const target=process.env.RELEASE_DIR ? path.resolve(process.env.RELEASE_DIR) : null
if(target)fs.mkdirSync(target) // never reuse an old output directory
const release=target||fs.mkdtempSync(path.join(os.tmpdir(),'agregatka-'))
const work=path.join(release,'build'),out=path.join(release,'public')
const read=file=>fs.readFileSync(file,'utf8')
function run(cwd,args,env={}){
 execFileSync(process.execPath,args,{cwd,stdio:'inherit',env:{...process.env,...env}})
}
function copy(file,from,to){
 const dest=path.join(to,file)
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 fs.copyFileSync(path.join(from,file),dest)
}
const htmlDirs=['dvigateli','spravochnik','kpp','baza-znaniy']
const fixed=['404.html','privacy-policy.html','personal-data-consent.html','CNAME','googlee6f86209e86f448a.html','yandex_58adc76bc0b98f29.html']
const normalized=file=>file.split(path.sep).join('/')
const files=dir=>fs.readdirSync(dir,{recursive:true}).map(normalized).filter(f=>fs.statSync(path.join(dir,f)).isFile())
const asset=/^assets\/(?:thumbs\/[a-z0-9]+\/[a-z0-9-]+\.webp|[a-z0-9-]+\/[a-zA-Z0-9_.-]+\.(?:webp|avif)|(?:icons|images)\/[a-z0-9-]+\.(?:svg|jpg)|fonts\/(?:inter-[a-z-]+\.woff2|Inter-LICENSE\.txt)|css\/(?:site|knowledge|contacts|warehouse|calculator|brand-directory|generations|home-feature|guide)\.min\.css|vehicles\/(?:(?:\d+|index)\.json|LICENSE-DATA\.txt)|js\/(?:site|vitals|lead-forms|lead-config|lead-captcha|requests|calculator|catalog-ui|contact-dock|warehouse|brand-directory|generations|home-feature|home-card-data|dvs-data|kpp-data|vehicle-data|vehicle-search|dvs-search)\.js)$/
const generated=/^assets\/(?:thumbs\/.*|vehicles\/(?:\d+|index)\.json|css\/(?:site|knowledge|contacts|warehouse|calculator|brand-directory|generations|home-feature|guide)\.min\.css|js\/(?:vitals|(?:dvs|kpp|vehicle|home-card)-data)\.js|fonts\/.*)$/
for(const dir of htmlDirs.concat('assets/vehicles'))fs.mkdirSync(path.join(work,dir),{recursive:true})
for(const f of fixed)copy(f,root,work)
for(const dir of ['scripts','assets'])for(const file of files(path.join(root,dir))){
 const f=dir+'/'+file
 if((dir==='scripts' && !['media.json','thumbnail-hashes.json'].includes(file)) || (asset.test(f)&&!generated.test(f)) || /^assets\/css\/[a-z-]+\.css$/.test(f)&&!generated.test(f))
  copy(f,root,work)
}
const pkg=require('../package.json')
for(const task of [pkg.scripts.build,...pkg.scripts.test.split(' && ')]){
 if(!/^node scripts\/[a-z-]+\.cjs$/.test(task))throw Error('Unknown check '+task)
 run(work,[task.slice(5)],{NODE_PATH:path.join(root,'node_modules')})
}
const current=read(path.join(work,'sitemap.xml'))
const previous=read(process.env.PREVIOUS_SITEMAP||path.join(root,'sitemap.xml'))
const redirects=new Map(read(path.join(work,'_redirects')).split(/\r?\n/).map(line=>line.split(/\s+/)))
const {now,old}=require('./release-urls.cjs')(previous,current,redirects)
const siteOnly=process.argv.includes('--site-only')
const backend=path.resolve(process.env.BACKEND_DIR||path.join(root,'../agregatka-smtp-backend'))
const consent=read(path.join(work,'index.html')).match(/name="Редакция согласия" value="([^"]+)"/)[1]
const digest=f=>crypto.hash('sha256',fs.readFileSync(f))
const contract=require('./lead-contract.json')
if(contract.consent!==consent)throw Error('Consent version mismatch')
const identity={expectedBackend:contract,consent,old:old.size,urls:now.size,backend:null,revision:process.env.GITHUB_SHA||'local'}
if(!siteOnly){
 run(backend,['--test',...fs.readdirSync(path.join(backend,'tests')).filter(f=>f.endsWith('.test.js')).map(f=>'tests/'+f)],{SITE_DIR:work})
 // A full release cannot pass with a stale deployment package.
 execFileSync(process.env.PYTHON||'python',['pack.py','--verify'],{cwd:backend,stdio:'inherit'})
 copy('cloud-function.zip',backend,release)
 identity.backend={schema:3,archive:digest(path.join(release,'cloud-function.zip')),files:Object.fromEntries(['index.js','package.json','package-lock.json'].map(f=>[f,digest(path.join(backend,f))]))}
 const {consent:revision,...expected}=contract
 require('node:assert/strict').deepEqual(identity.backend,expected,'Recheck the backend and update its release pin')
}
// These small WebP files are rebuilt from the tracked photos. Verify the same
// bytes as the reviewed gallery, including missing and unexpected thumbnail paths.
const thumbs = JSON.parse(read(path.join(root,'scripts/thumbnail-hashes.json')))
const builtThumbs = {}
const hashes={}
const main=new Set([...fixed,'robots.txt','sitemap.xml','llms.txt','_redirects','index.html','dostavka.html','kontakty.html','adres-sklada.html'])
for(const f of files(work).sort()){
 if(f.startsWith('scripts/'))continue
 if(!main.has(f)&&!asset.test(f)&&!/^(?:dvigateli|kpp|spravochnik|baza-znaniy)\/[a-z0-9-]+\.html$/.test(f)){
  if(/^assets\/css\/[a-z-]+\.css$/.test(f))continue
  throw Error('Unapproved file '+f)
 }
 const source=path.join(root,f),built=path.join(work,f)
 if(f.startsWith('assets/thumbs/')) {
  builtThumbs[f]=hashes[f]=digest(built)
  continue
 }
 if(!fs.existsSync(source)||digest(source)!==digest(built)&&(!/\.(?:html|css|js|json|xml|txt)$/.test(f)||read(source).replaceAll('\r\n','\n')!==read(built).replaceAll('\r\n','\n')))
  throw Error('Stale or untracked output. Rebuild and review '+f)
 hashes[f]=digest(built)
}
require('node:assert/strict').deepEqual(builtThumbs,thumbs,'Rebuild and review gallery thumbnails')
for(const f of main)if(!hashes[f])throw Error('Missing '+f)
for(const f of Object.keys(hashes))copy(f,work,out)
// Temporary JPG copies for the VK import, generated only from verified public assets.
run(root,['scripts/vk-images.cjs',out])
for(const name of require('./vk-images.json')){
 const f='assets/vk/'+name+'.jpg'
 hashes[f]=digest(path.join(out,f))
}
fs.writeFileSync(path.join(release,'manifest.json'),JSON.stringify({...identity,hashes},null,2))
console.log('Verified',Object.keys(hashes).length,'public files in',out)
