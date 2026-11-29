const menu = document.querySelector('.menu-toggle')
const nav = document.querySelector('#main-nav')
menu?.addEventListener('click', () => {
  const open = nav.classList.toggle('open')
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu')
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') {
    menu.click()
    menu.focus()
  }
})
if (location.hash === '#tim-kiem') document.querySelector('input[name="q"]')?.focus({ preventScroll: true })

for (const toggle of document.querySelectorAll('.feature-toggle')) {
  toggle.hidden = false
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'))
  })
  toggle.addEventListener('keydown', event => {
    if (event.key === 'Escape') toggle.setAttribute('aria-expanded', 'false')
  })
}

const zoomLink = document.querySelector('[data-photo-zoom]')
const photoDialog = document.querySelector('.photo-dialog')
if (zoomLink && typeof photoDialog?.showModal === 'function') {
  zoomLink.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    photoDialog.showModal()
  })
  photoDialog.addEventListener('click', event => {
    if (event.target === photoDialog) photoDialog.close()
  })
}

const toast = document.querySelector('#toast')
let hideToast
function announce(message, showCart = false) {
  clearTimeout(hideToast)
  toast.textContent = message
  if (showCart) {
    const link = document.createElement('a')
    link.href = '/cart'
    link.textContent = 'Xem giỏ'
    toast.append(link)
  }
  toast.classList.add('visible')
  hideToast = setTimeout(() => toast.classList.remove('visible'), 5500)
}

for (const form of document.querySelectorAll('form[data-add]')) {
  form.addEventListener('submit', async event => {
    event.preventDefault()
    const control = form.querySelector('button')
    control.disabled = true
    try {
      const response = await fetch(form.getAttribute('action'), {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new URLSearchParams(new FormData(form))
      })
      const result = await response.json()
      if (typeof result.count === 'number') document.querySelector('[data-cart-count]').textContent = result.count
      if (!response.ok) announce(result.error || 'Chưa thêm được sản phẩm.')
      else announce('Đã thêm ' + result.name + ' vào giỏ.', true)
    } catch {
      announce('Chưa nhận được phản hồi. Bạn có thể kiểm tra giỏ hàng.', true)
    } finally {
      control.disabled = false
    }
  })
}
