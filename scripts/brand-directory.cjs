// Keep the full set of catalogue links available without client-side scripts.
module.exports = ({makes, gear, links, esc}) => {
  const title = gear ? 'КПП' : 'Двигатели'
  const label = make => make === 'VW' ? 'Volkswagen' : make
  const sorted = [...makes].sort(([a],[b]) => label(a).localeCompare(label(b),'en'))
  const groups = sorted.map(([make, items]) => {
    const name = esc(label(make))
    return `<details name="brand-directory">
<summary><span>${name}</span> <span class="brand-count">${items.length}</span></summary>
<div class="brand-panel">
<div class="guide-index" role="group" aria-label="${title} ${name}">${links(items,make,gear)}</div>
</div>
</details>`
  })
  return `<h2 class="text-2xl font-bold my-6" id="brands">${title} по маркам</h2>
<div class="brand-directory"${gear ? '' : ' data-hover'}>${groups.join('\n')}</div>`
}
