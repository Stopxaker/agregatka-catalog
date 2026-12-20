// Static photos, labels and pricing are already in the HTML. JS only syncs the controls.
function bindGallery() {
  const view = document.querySelector?.('.lb-photos')
  const gallery = view?.querySelector?.('.product-gallery')
  const thumbs = view?.querySelector?.('.lb-thumbs')
  if (!gallery || !thumbs) return
  const buttons = Array.from(thumbs.children)
  let active = 0
  const select = i => {
    if (i === active || !buttons[i]) return
    buttons[active].removeAttribute('aria-current')
    active = i
    const current = buttons[i]
    current.setAttribute('aria-current', 'true')
    thumbs.scrollTo({
      left: current.offsetLeft - (thumbs.clientWidth-current.offsetWidth)/2,
      top: current.offsetTop - (thumbs.clientHeight-current.offsetHeight)/2
    })
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    gallery.scrollTo({left: i * gallery.clientWidth})
  }))
  gallery.addEventListener('scroll', () => {
    if (gallery.clientWidth) select(Math.round(gallery.scrollLeft / gallery.clientWidth))
  }, {passive: true})
}

module.exports = item => item.gallery.length > 1 ? '<script>(' + bindGallery + ')()</script>' : ''
