// A removed page must have a direct replacement in the same canonical sitemap.
module.exports=(previous,current,redirects)=>{
 const urls=s=>new Set([...s.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname))
 const now=urls(current),old=urls(previous)
 if(!now.size||!old.size)throw Error('Empty sitemap')
 for(const url of old)if(!now.has(url)&&!now.has(redirects.get(url)))throw Error('Lost URL '+url)
 return {now,old}
}
