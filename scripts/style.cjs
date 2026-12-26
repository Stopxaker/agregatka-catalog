const fs=require('fs'),postcss=require('postcss'),tw=require('tailwindcss'),Clean=require('clean-css')
process.chdir(__dirname+'/..')
// Deduplicate template styles against the generated HTML across LF and CRLF checkouts.
const read=p=>fs.readFileSync(p,'utf8').replaceAll('\r\n','\n'),write=(p,s)=>fs.writeFileSync(p,s)
const dir='assets/fonts/',src=require('path').dirname(require.resolve('@fontsource-variable/inter/package.json'))+'/'
fs.mkdirSync(dir,{recursive:true})
fs.copyFileSync(src+'LICENSE',dir+'Inter-LICENSE.txt')
const fonts=read(src+'wght.css').match(/@font-face\s*\{[^}]+\}/g).filter(r=>/inter-(cyrillic|latin|latin-ext)-wght/.test(r)).map(r=>{
const name=r.match(/inter-[\w-]+\.woff2/)[0]
fs.copyFileSync(src+'files/'+name,dir+name)
return r.replace('./files/','../fonts/').replace('Inter Variable','Inter')
}).join('\n')
// The current sitemap and explicit aliases are authoritative. Stale pages
// from a previous release cannot affect the generated CSS.
const files=[...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(([,url])=>{
 const path=new URL(url).pathname.slice(1)
 return !path||path.endsWith('/')?path+'index.html':path
})
files.push('404.html','privacy-policy.html','personal-data-consent.html')
for(const line of read('_redirects').split('\n')){
 const from=line.split(' ')[0]
 if(from.endsWith('.html')&&!from.endsWith('/index.html'))files.push(from.slice(1))
}
files.sort()
const styles=new Set(),classes=new Set()
for(const p of files){
 const s=read(p)
 for(const m of s.matchAll(/<style>([\s\S]*?)<\/style>/g))styles.add(m[1])
 for(const m of s.matchAll(/class="([^"]+)"/g))classes.add(m[1])
}
for(const m of read('scripts/home-template.txt').matchAll(/<style>([\s\S]*?)<\/style>/g))styles.add(m[1])
const css=['base','forms','contact-dock','legal','product','shop','motor-tile'].map(f=>read('assets/css/'+f+'.css')).join('\n')
const content=[{raw:[...classes].join(' '),extension:'html'},'./assets/js/{dvs-search,lead-*,contact-dock}.js','./dostavka.html','./index.html']
async function run(){
 // Keep the shared layout utilities stable for cached templates across Pages deployments.
 const layoutUtilities=['bg-white/90','lg:col-span-6','lg:p-12','pt-2','pt-4','py-4']
 const built=await postcss([tw({content,safelist:[...layoutUtilities,'hidden','flex','bg-[#EFF6FF]','border-[#BFDBFE]','text-[#1D4ED8]','border-slate-300','bg-slate-100','text-slate-700']})]).process('@tailwind base;@tailwind components;@tailwind utilities;',{from:undefined})
 const min=new Clean({rebase:false}).minify([fonts,built.css,css,...styles,'.legal-page,body{font-family:Inter,sans-serif}.carrier-btn.active{border-color:#bfdbfe;background:#eff6ff;color:#1d4ed8}'].join('\n'))
 if(min.errors.length)throw Error(min.errors)
 const hash=require('crypto').hash('sha256',min.styles).slice(0,10)
 write('assets/css/site.min.css',min.styles)
 // Load page-specific styles only where they are used.
 function pageStyle(name){
  const css=new Clean({rebase:false}).minify(read('assets/css/'+name+'.css'))
  if(css.errors.length||css.warnings.length)throw Error([...css.errors,...css.warnings].join(' '))
  const file='assets/css/'+name+'.min.css'
  write(file,css.styles)
  return file+'?v='+require('crypto').hash('sha256',css.styles).slice(0,10)
 }
 const knowledge=pageStyle('knowledge'),contacts=pageStyle('contacts'),warehouse=pageStyle('warehouse')
 const generations=pageStyle('generations'),homeFeature=pageStyle('home-feature')
 const calculator=pageStyle('calculator'),directory=pageStyle('brand-directory'),guide=pageStyle('guide')
 for(const file of files){
 const root=file==='404.html'?'/':file.includes('/')?'../':''
 let head='<link rel="preload" as="font" href="'+root+dir+'inter-cyrillic-wght-normal.woff2" type="font/woff2" crossorigin><link rel="stylesheet" href="'+root+'assets/css/site.min.css?v='+hash+'">'
 const source=read(file)
 const extra=file==='kontakty.html'?contacts:file==='index.html'||file.startsWith('baza-znaniy/')||source.includes('class="kb-questions"')?knowledge:null
 if(extra)head+='<link rel="stylesheet" href="'+root+extra+'">'
 if(file==='index.html'||file==='adres-sklada.html')head+='<link rel="stylesheet" href="'+warehouse+'">'
 if(file==='index.html'||file==='dostavka.html')head+='<link rel="stylesheet" href="'+calculator+'">'
 if(file==='dvigateli/index.html'||file==='kpp/index.html')head+='<link rel="stylesheet" href="'+root+directory+'">'
 if(/class="gen-(?:catalog-link|related|page)\b/.test(source))head+='<link rel="stylesheet" href="'+root+generations+'">'
 if(file.startsWith('spravochnik/'))head+='<link rel="stylesheet" href="'+root+guide+'">'
 if(file==='index.html')head+='<link rel="stylesheet" href="'+homeFeature+'">'
 const s=source.replace(/<link [^>]*(?:fonts\.(?:googleapis|gstatic)\.com|assets\/css\/|assets\/fonts\/)[^>]*>/g,'').replace(/<script src="https:\/\/cdn\.tailwindcss\.com[^"]*"><\/script>/g,'').replace(/<style>[\s\S]*?<\/style>/g,'').replace('</head>',head+'</head>')
 if(/cdn\.tailwindcss|fonts\.googleapis/.test(s))throw Error(file)
 // Removing inline styles and font links can leave indented blank lines.
 write(file,s.replaceAll('\r\n','\n').replace(/[ \t]+$/gm,''))
 }
 console.log('CSS',min.styles.length,files.length,'pages',min.warnings.slice(0,2))
}
run().catch(e=>{console.error(e);process.exitCode=1})
