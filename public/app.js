const menu = document.querySelector('.menu-toggle')
const cardForm = document.querySelector('[data-demo-card]')
if (cardForm) {
  const validation = import('/card-validation.js?v=1')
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
    if (choices) {
      choices.querySelector('[data-payment-cards]').hidden = !card
      const bank = choices.querySelector('[data-payment-bank]')
      if (bank) bank.hidden = choices.querySelector('[name="payment_method"]:checked')?.value !== 'bank'
    }
  }
  choices?.addEventListener('change', event => {
    showCards()
    if (event.target.value === 'card') dialog.showModal()
  })
  for (const field of [pan, cvv]) field.addEventListener('input', async () => {
    const before = field.value
    const digitPosition = before.slice(0, field.selectionStart).replace(/\D/g, '').length
    const digits = before.replace(/\D/g, '').slice(0, field === pan ? 19 : 3)
    field.value = field === pan ? digits.replace(/(\d{4})(?=\d)/g, '$1 ') : digits
    const caret = field === pan ? Math.min(field.value.length, digitPosition + Math.floor(Math.max(0, digitPosition - 1) / 4)) : digits.length
    field.setSelectionRange(caret, caret)
    const id = (await validation).cardBrand(pan.value.replace(/\D/g, ''))
    const brand = id === 'visa' ? 'Visa' : id === 'mastercard' ? 'Mastercard' : ''
    const mark = cardForm.querySelector('[data-card-brand]')
    mark.textContent = brand
    mark.className = brand ? 'card-logo ' + brand.toLowerCase() : ''
    error.hidden = true
  })
  cardForm.querySelector('[data-save-demo-card]').disabled = false
  cardForm.addEventListener('submit', async event => {
    event.preventDefault()
    const checked = (await validation).validateCard(pan.value.replace(/\D/g, ''), expiry.value, cvv.value)
    const message = checked.error || ''
    if (message) {
      event.preventDefault()
      error.textContent = message
      error.hidden = false
      return
    }
    cardForm.elements.card.value = checked.brand
    cardForm.elements.last4.value = checked.last4
    if (!choices) { pan.value = expiry.value = cvv.value = ''; cardForm.submit(); return }
    try {
      const signedIn = document.querySelector('.account-link.signed-in')
      if (signedIn) {
        const response = await fetch(cardForm.getAttribute('action'), { method: 'POST', headers: { Accept: 'application/json' }, body: new URLSearchParams(new FormData(cardForm)) })
        if (!response.ok || !(response.headers.get('content-type') || '').includes('application/json')) throw new Error()
      }
      const options = choices.querySelector('[data-card-options]')
      let input = [...options.querySelectorAll('input')].find(input => input.value === checked.brand)
      if (!input) {
        const label = document.createElement('label')
        label.className = 'payment-card-option'
        input = document.createElement('input')
        input.type = 'radio'; input.name = 'payment_card'; input.value = checked.brand
        const brand = document.createElement('span')
        brand.className = 'card-logo ' + checked.brand
        brand.textContent = checked.brand === 'visa' ? 'VISA' : 'Mastercard'
        label.append(input, brand, document.createTextNode(' •••• ' + checked.last4))
        options.append(label)
      }
      const optionLabel = input.closest('label')
      if (optionLabel) {
        const mask = optionLabel.querySelector('[data-card-last4]')
        if (mask) mask.textContent = ' ???? ' + checked.last4
      }
      input.checked = true
      pan.value = expiry.value = cvv.value = ''
      error.hidden = true
      dialog.close()
      showCards()
    } catch {
      error.textContent = "The card cannot be saved. Please try again."
      error.hidden = false
    }
  })
}
const refillTimers = document.querySelectorAll('[data-refill-time]')
if (refillTimers.length) {
  const refreshRefills = () => {
    const now = Date.now()
    for (const block of document.querySelectorAll('[data-refill-progress]')) {
      const remaining = Number(block.dataset.refillProgress) - now
      const duration = Number(block.dataset.cycleDays) * 86400000
      const percent = Math.round(Math.max(0, Math.min(100, (1 - remaining / duration) * 100)))
      const days = Math.ceil(Math.abs(remaining) / 86400000)
      const label = remaining <= 0 ? `Overdue by ${days} day${days === 1 ? '' : 's'}` : remaining < 86400000 ? 'Due within 24 hours' : `${days} days until refill`
      block.classList.toggle('overdue', remaining <= 0)
      block.classList.toggle('due-soon', remaining > 0 && remaining < 3 * 86400000)
      block.querySelector('strong').textContent = label
      block.querySelector('.refill-progress-label span').textContent = percent + '%'
      const progress = block.querySelector('progress')
      progress.value = percent
      progress.setAttribute('aria-label', 'Refill cycle elapsed: ' + label)
    }
    for (const timer of refillTimers) {
      const hours = Math.ceil((Number(timer.dataset.refillTime) - now) / 3600000)
      timer.textContent = hours <= 0 ? "The scheduled date has arrived" :
        "Also " + (hours >= 24 ? Math.floor(hours / 24) + " day " : '') + (hours % 24) + " hour"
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
    pause.setAttribute('aria-label', paused ? "Turn on auto-slide" : "Pause auto slide")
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
  menu.setAttribute('aria-label', open ? "Close the menu" : "Open the menu")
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
    link.textContent = "View basket"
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
      if (!response.ok) announce(result.error || "No products added yet.")
      else announce("Added " + result.name + " into the basket.", true)
    } catch {
      announce("No response received yet. You can check your shopping cart.", true)
    } finally {
      control.disabled = false
    }
  })
}

for (const input of document.querySelectorAll('[data-image-upload]')) {
  let previewURL
  input.addEventListener('change', () => {
    const file = input.files[0]
    input.setCustomValidity(file && (file.size > 5 * 1024 * 1024 || !['image/jpeg','image/png','image/webp'].includes(file.type)) ? "Choose JPG, PNG or WebP images up to 5 MB." : '')
    if (!input.checkValidity()) { input.reportValidity(); return }
    const preview = input.closest('label').querySelector('[data-image-preview]')
    if (!preview.dataset.original) preview.dataset.original = preview.getAttribute('src') || ''
    if (previewURL) URL.revokeObjectURL(previewURL)
    previewURL = file ? URL.createObjectURL(file) : ''
    preview.src = previewURL || preview.dataset.original
    preview.hidden = !preview.getAttribute('src')
  })
}

const shopChat = document.querySelector('#shop-chat')
if (shopChat) {
  const toggle = document.querySelector('[data-chat-toggle]')
  const form = shopChat.querySelector('[data-chat-form]')
  const input = form.elements.message
  const log = shopChat.querySelector('[data-chat-messages]')
  let busy = false
  const setOpen = open => {
    shopChat.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
    if (open) input.focus()
    else toggle.focus()
  }
  toggle.addEventListener('click', () => setOpen(shopChat.hidden))
  shopChat.querySelector('[data-chat-close]').addEventListener('click', () => setOpen(false))
  shopChat.addEventListener('keydown', event => { if (event.key === 'Escape') setOpen(false) })
  const addMessage = (text, customer = false) => {
    const bubble = document.createElement('div')
    bubble.className = 'chat-bubble' + (customer ? ' chat-customer' : '')
    bubble.textContent = text
    log.append(bubble)
    while (log.children.length > 24) log.firstElementChild.remove()
    log.scrollTop = log.scrollHeight
    return bubble
  }
  async function send(message) {
    if (busy || !message.trim()) return
    busy = true
    addMessage(message, true)
    input.value = ''
    form.querySelector('button').disabled = true
    const pending = addMessage('Thinking…')
    try {
      const response = await fetch('/api/chat', {
        method: 'POST', body: new URLSearchParams({ message }),
        headers: { Accept: 'text/event-stream' }, signal: AbortSignal.timeout(65000)
      })
      let result
      if (!response.ok) {
        result = await response.json()
        pending.textContent = result.error || 'Please try again shortly.'
      } else {
        const { readEvents } = await import('/chat-stream.js?v=1')
        let completed = false
        for await (const data of readEvents(response.body)) {
          const event = JSON.parse(data)
          if (event.type === 'text') pending.textContent = event.text
          if (event.type === 'error') { pending.textContent = event.error || 'The response was interrupted. Please try again.'; return }
          if (event.type === 'done') {
            result = event
            pending.textContent = event.answer
            completed = true
          }
          log.scrollTop = log.scrollHeight
        }
        if (!completed) throw new Error('Chat interrupted')
      }
      if (response.ok && Array.isArray(result.sources)) {
        for (const source of result.sources) {
          if (typeof source.href !== 'string' || !/^\/(shop\/[a-z0-9-]+|policies|subscription|about#lien-he)$/.test(source.href)) continue
          const link = document.createElement('a')
          link.href = source.href
          link.className = 'chat-source'
          if (source.href.startsWith('/shop/')) {
            link.classList.add('chat-product')
            if (typeof source.image === 'string' && /^\/images\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:jpg|jpeg|png|webp)$/i.test(source.image)) {
              const image = document.createElement('img')
              image.src = source.image
              image.alt = ''
              image.width = 48
              image.height = 48
              image.loading = 'lazy'
              image.addEventListener('error', () => image.remove(), { once: true })
              link.append(image)
            }
          }
          const details = document.createElement('span')
          const title = document.createElement('strong')
          title.textContent = source.title
          details.append(title)
          if (Number.isFinite(source.price)) {
            const price = document.createElement('small')
            price.textContent = new Intl.NumberFormat('en-GB').format(source.price) + ' VND'
            details.append(price)
          }
          link.append(details)
          pending.append(link)
        }
      }
    } catch {
      pending.textContent = 'Unable to connect. Please try again or contact the store.'
    } finally {
      busy = false
      form.querySelector('button').disabled = false
      log.scrollTop = log.scrollHeight
      if (!shopChat.hidden) input.focus()
    }
  }
  form.addEventListener('submit', event => { event.preventDefault(); void send(input.value) })
  shopChat.querySelectorAll('[data-chat-prompt]').forEach(button => {
    button.addEventListener('click', () => { void send(button.dataset.chatPrompt) })
  })
}

const aboutPage = document.querySelector('.about-page')
if (aboutPage && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  aboutPage.classList.add('about-motion')
  const targets = aboutPage.querySelectorAll('[data-about-reveal] > div, [data-about-reveal] > h2, [data-about-reveal] > p, [data-about-reveal] > span, .about-contact form')
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('motion-visible', entry.isIntersecting)
  }, { threshold: 0.05 })
  for (const target of targets) {
    if (target.querySelector('article')) {
      for (const [index, card] of [...target.querySelectorAll('article')].entries()) {
        card.classList.add('about-motion-item')
        card.style.setProperty('--reveal-delay', (index % 3) * 110 + 'ms')
        observer.observe(card)
      }
    } else {
      target.classList.add('about-motion-item')
      observer.observe(target)
    }
  }
  const heroImage = aboutPage.querySelector('.about-hero-image img')
  let scheduled = false
  const updateScroll = () => {
    scheduled = false
    const rect = aboutPage.querySelector('.about-hero').getBoundingClientRect()
    if (rect.bottom > 0 && rect.top < innerHeight) heroImage.style.setProperty('--hero-drift', Math.max(-22, Math.min(22, -rect.top * 0.06)) + 'px')
  }
  addEventListener('scroll', () => {
    if (!scheduled) { scheduled = true; requestAnimationFrame(updateScroll) }
  }, { passive: true })
  updateScroll()
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    for (const card of aboutPage.querySelectorAll('.about-promise-grid article, .about-service-grid article')) {
      card.classList.add('about-tilt-card')
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect()
        card.style.setProperty('--tilt-x', ((0.5 - (event.clientY - rect.top) / rect.height) * 5) + 'deg')
        card.style.setProperty('--tilt-y', (((event.clientX - rect.left) / rect.width - 0.5) * 5) + 'deg')
      })
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--tilt-x', '0deg')
        card.style.setProperty('--tilt-y', '0deg')
      })
    }
  }
}
