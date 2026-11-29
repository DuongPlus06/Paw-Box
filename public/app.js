const menu = document.querySelector('.menu-toggle')
const cardForm = document.querySelector('[data-demo-card]')
if (cardForm) {
  const samples = [...cardForm.querySelectorAll('[data-card-preset]')]
  const pan = cardForm.querySelector('[data-pan]')
  const expiry = cardForm.querySelector('[data-expiry]')
  const cvv = cardForm.querySelector('[data-cvv]')
  const error = cardForm.querySelector('[data-demo-card-error]')
  cardForm.querySelector('[data-save-demo-card]').disabled = false
  for (const sample of samples) {
    sample.addEventListener('click', () => {
      pan.value = sample.dataset.cardNumber.replace(/(\d{4})(?=\d)/g, '$1 ')
      expiry.value = '12/' + String(new Date().getFullYear() + 2).slice(-2)
      cvv.value = '123'
      error.hidden = true
    })
  }
  cardForm.addEventListener('submit', event => {
    const sample = samples.find(option => option.dataset.cardNumber === pan.value.replace(/[ -]/g, ''))
    let message = ''
    if (!sample) message = 'Chỉ dùng số thẻ mẫu Visa hoặc Mastercard. Bấm nút mẫu để điền.'
    else if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry.value) || cvv.value !== '123') {
      message = 'Nhập hạn dùng theo MM/YY và dùng CVV mẫu 123.'
    }
    if (message) {
      event.preventDefault()
      error.textContent = message
      error.hidden = false
      return
    }
    cardForm.elements.card.value = sample.dataset.cardPreset
    pan.value = expiry.value = cvv.value = ''
  })
}
const refillTimers = document.querySelectorAll('[data-refill-time]')
if (refillTimers.length) {
  const refreshRefills = () => {
    const now = Date.now()
    for (const timer of refillTimers) {
      const hours = Math.ceil((Number(timer.dataset.refillTime) - now) / 3600000)
      timer.textContent = hours <= 0 ? 'Đã đến lịch dự kiến' :
        'Còn ' + (hours >= 24 ? Math.floor(hours / 24) + ' ngày ' : '') + (hours % 24) + ' giờ'
    }
  }
  refreshRefills()
  setInterval(refreshRefills, 60000)
}
const carousel = document.querySelector('[data-promotions]')
if (carousel) {
  const slides = [...carousel.querySelectorAll('.promotion-slide')]
  const controls = carousel.querySelector('.promotion-controls')
  const dots = [...controls.querySelectorAll('[data-slide]')]
  const pause = controls.querySelector('[data-pause]')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let current = 0
  let paused = motion.matches
  let pointerInside = false
  let timer
  const schedule = () => {
    clearTimeout(timer)
    if (!paused && !pointerInside && !carousel.contains(document.activeElement) && !document.hidden) {
      timer = setTimeout(() => { show(current + 1); schedule() }, 6000)
    }
  }
  const show = index => {
    current = (index + slides.length) % slides.length
    slides.forEach((slide, i) => {
      slide.toggleAttribute('data-active', i === current)
      slide.inert = i !== current
      dots[i].setAttribute('aria-pressed', String(i === current))
    })
  }
  const updatePause = () => {
    pause.textContent = paused ? '▶' : 'Ⅱ'
    pause.setAttribute('aria-label', paused ? 'Bật tự động trượt' : 'Tạm dừng tự động trượt')
    schedule()
  }
  const move = index => { show(index); schedule() }
  dots.forEach((dot, i) => dot.addEventListener('click', () => move(i)))
  controls.querySelector('[data-prev]').addEventListener('click', () => move(current - 1))
  controls.querySelector('[data-next]').addEventListener('click', () => move(current + 1))
  pause.addEventListener('click', () => { paused = !paused; updatePause() })
  carousel.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { pointerInside = true; schedule() } })
  carousel.addEventListener('pointerleave', () => { pointerInside = false; schedule() })
  carousel.addEventListener('focusin', schedule)
  carousel.addEventListener('focusout', () => setTimeout(schedule, 0))
  document.addEventListener('visibilitychange', schedule)
  motion.addEventListener('change', () => { paused = motion.matches; updatePause() })
  controls.hidden = false
  updatePause()
}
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
