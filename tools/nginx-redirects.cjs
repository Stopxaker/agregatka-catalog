// Build an include for the public virtual host, never for the GitHub Pages origin.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const root = path.resolve(__dirname, '..')
const load = name => fs.readFileSync(path.join(root, name), 'utf8').trim()
const host = load('CNAME')
assert.equal(host, 'agregatka77.ru')
const routes = new Map()
const valid = /^\/[a-zA-Z0-9._/-]*$/
for (const line of load('_redirects').split(/\r?\n/)) {
  const [from, to, status, ...extra] = line.trim().split(/\s+/)
  assert(status === '301' && !extra.length && !routes.has(from), line)
  for (const uri of [from, to]) {
    assert(valid.test(uri) && !uri.includes('//') && !/\/\.{1,2}(\/|$)/.test(uri), line)
  }
  routes.set(from, to)
}
const rules = ['# Generated from _redirects. Include inside the public nginx server block.']
for (const [from, to] of routes) {
  assert(!routes.has(to), 'Redirect chain at ' + from)
  const target = path.join(root, to, to.endsWith('/') ? 'index.html' : '')
  assert(fs.statSync(target).isFile(), 'Missing destination for ' + from)
  rules.push('location = ' + from + ' { return 301 https://' + host + to + '$is_args$args; }')
}
const config = rules.join('\n') + '\n'
if (process.argv[2]) fs.writeFileSync(process.argv[2], config, {flag: 'wx'})
else process.stdout.write(config)
