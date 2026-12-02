const menu = document.querySelector('.menu-toggle')
const cardForm = document.querySelector('[data-demo-card]')
if (cardForm) {
  const samples = [{ id: 'visa', number: '4242424242424242' }, { id: 'mastercard', number: '5555555555554444' }]
  const pan = cardForm.querySelector('[data-pan]')
  const expiry = cardForm.querySelector('[data-expiry]')
  const cvv = cardForm.querySelector('[data-cvv]')
  const error = cardForm.querySelector('[data-demo-card-error]')
  const formatExpiry = () => {
    const digits = expiry.value.replace(/\D/g, '').slice(0, 4)
    expiry.value = digits.length > 2 ? digits.slice(0, 2) + '/' + digits.slice(2) : digits
  }
  let expiryComposing = false
  expiry.addEventListener('compositionstart', () => { expiryComposing = true })
  expiry.addEventListener('compositionend', () => { expiryComposing = false; formatExpiry() })
  expiry.addEventListener('input', event => {
    if (!expiryComposing && !event.isComposing) formatExpiry()
  })
  const dialog = cardForm.closest('dialog')
  for (const button of document.querySelectorAll('[data-open-card], [data-payment-add]')) {
    button.addEventListener('click', () => dialog.showModal())
  }
  dialog.querySelector('[data-close-card]').addEventListener('click', () => dialog.close())
  const choices = document.querySelector('.payment-choice')
  if (choices) {
    const saved = choices.querySelector('[data-card-options]').cloneNode(true)
    saved.removeAttribute('data-card-options')
    for (const radio of saved.querySelectorAll('input')) {
      radio.name = 'dialog_card'
      radio.addEventListener('click', () => {
        const original = [...choices.querySelectorAll('[name="payment_card"]')].find(input => input.value === radio.value)
        if (original) original.checked = true
        dialog.close()
      })
    }
    dialog.insertBefore(saved, cardForm)
  }
  const showCards = () => {
    const card = choices?.querySelector('[name="payment_method"]:checked')?.value === 'card'
    if (choices) choices.querySelector('[data-payment-cards]').hidden = !card
  }
  choices?.addEventListener('change', event => {
    showCards()
    if (event.target.value === 'card') dialog.showModal()
  })
  for (const field of [pan, cvv]) field.addEventListener('input', () => {
    const before = field.value
    const digitPosition = before.slice(0, field.selectionStart).replace(/\D/g, '').length
    const digits = before.replace(/\D/g, '').slice(0, field === pan ? 16 : 3)
    field.value = field === pan ? digits.replace(/(\d{4})(?=\d)/g, '$1 ') : digits
    const caret = field === pan ? Math.min(field.value.length, digitPosition + Math.floor(Math.max(0, digitPosition - 1) / 4)) : digits.length
    field.setSelectionRange(caret, caret)
    const brand = pan.value.startsWith('4') ? 'Visa' : /^5[1-5]/.test(pan.value) ? 'Mastercard' : ''
    const mark = cardForm.querySelector('[data-card-brand]')
    mark.textContent = brand
    mark.className = brand ? 'card-logo ' + brand.toLowerCase() : ''
    error.hidden = true
  })
  cardForm.querySelector('[data-save-demo-card]').disabled = false
  cardForm.addEventListener('submit', async event => {
    event.preventDefault()
    const sample = samples.find(option => option.number === pan.value.replace(/[ -]/g, ''))
    let message = ''
    const digits = pan.value.replace(/\D/g, '')
    if (digits.length !== 16) message = 'Số thẻ cần đủ 16 chữ số. Bạn đang nhập ' + digits.length + ' chữ số.'
    else if (!sample) message = 'Số thẻ được hỗ trợ: Visa 4242 4242 4242 4242 hoặc Mastercard 5555 5555 5555 4444.'
    else if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry.value)) message = 'Nhập hạn dùng theo MM/YY, ví dụ 12/29.'
    else if (new Date(2000 + Number(expiry.value.slice(3)), Number(expiry.value.slice(0,2)), 1) <= new Date()) message = 'Thẻ đã hết hạn. Nhập hạn dùng trong tương lai, ví dụ 12/29.'
    else if (cvv.value !== '123') message = 'Dùng CVV 123 cho thẻ này.'
    if (message) {
      event.preventDefault()
      error.textContent = message
      error.hidden = false
      return
    }
    cardForm.elements.card.value = sample.id
    if (!choices) { pan.value = expiry.value = cvv.value = ''; cardForm.submit(); return }
    try {
      const signedIn = document.querySelector('.account-link.signed-in')
      if (signedIn) {
        const response = await fetch(cardForm.getAttribute('action'), { method: 'POST', headers: { Accept: 'application/json' }, body: new URLSearchParams(new FormData(cardForm)) })
        if (!response.ok || !(response.headers.get('content-type') || '').includes('application/json')) throw new Error()
      }
      const options = choices.querySelector('[data-card-options]')
      let input = [...options.querySelectorAll('input')].find(input => input.value === sample.id)
      if (!input) {
        const label = document.createElement('label')
        label.className = 'payment-card-option'
        input = document.createElement('input')
        input.type = 'radio'; input.name = 'payment_card'; input.value = sample.id
        const brand = document.createElement('span')
        brand.className = 'card-logo ' + sample.id
        brand.textContent = sample.id === 'visa' ? 'VISA' : 'Mastercard'
        label.append(input, brand, document.createTextNode(' •••• ' + sample.number.slice(-4)))
        options.append(label)
      }
      input.checked = true
      pan.value = expiry.value = cvv.value = ''
      error.hidden = true
      dialog.close()
      showCards()
    } catch {
      error.textContent = 'Chưa lưu được thẻ. Vui lòng thử lại.'
      error.hidden = false
    }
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

for (const input of document.querySelectorAll('[data-image-upload]')) {
  let previewURL
  input.addEventListener('change', () => {
    const file = input.files[0]
    input.setCustomValidity(file && (file.size > 5 * 1024 * 1024 || !['image/jpeg','image/png','image/webp'].includes(file.type)) ? 'Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB.' : '')
    if (!input.checkValidity()) { input.reportValidity(); return }
    const preview = input.closest('label').querySelector('[data-image-preview]')
    if (!preview.dataset.original) preview.dataset.original = preview.getAttribute('src') || ''
    if (previewURL) URL.revokeObjectURL(previewURL)
    previewURL = file ? URL.createObjectURL(file) : ''
    preview.src = previewURL || preview.dataset.original
    preview.hidden = !preview.getAttribute('src')
  })
}
