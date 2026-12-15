require('./media.cjs')().then(() => {
  require('./build-dvs.cjs')
  require('./style.cjs')
}).catch(e => { console.error(e); process.exitCode = 1 })
