import multer from 'multer'
import express from 'express'
import QRCode from 'qrcode'
import { openMongoStore } from './mongo-store.js'
import { loadEnvFile } from 'node:process'
import { createCipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { needs, catalogGroups, foodStages, groupOf, intervals, isRecurring } from './catalog.js'
import { campaignPrice, christmas, christmasProduct, christmasStatus } from './campaigns.js'
import { accountLoginURL, createAccounts } from './accounts.js'
import * as ui from './views.js'

const root = dirname(fileURLToPath(import.meta.url))
const railway = Boolean(process.env.RAILWAY_ENVIRONMENT_ID)
const data = resolve(process.env.PAWBOX_DATA || process.env.RAILWAY_VOLUME_MOUNT_PATH || resolve(root, 'data'))
const envPath = resolve(data, '.env')
if (existsSync(envPath)) loadEnvFile(envPath)
const port = Number(process.env.PORT || (railway ? '8080' : '3000'))
const host = process.env.HOST || (railway ? '0.0.0.0' : '127.0.0.1')
const publicDomain = process.env.RAILWAY_PUBLIC_DOMAIN
const publicUrl = process.env.PUBLIC_URL || (railway && publicDomain ? 'https://' + publicDomain : '')
const publicOrigin = publicUrl ? new URL(publicUrl).origin : ''
mkdirSync(data, { recursive: true })
const db = await openMongoStore({ uri: process.env.MONGODB_URI, database: process.env.MONGODB_DB || 'pawbox' }).catch(error => {
  console.error('MongoDB startup failed:', error.name, error.code ?? '')
  process.exit(1)
})
const { transaction } = db
const saveProduct = ({ stock, ...document }) => db.update('catalog', { slug: document.slug }, { $set: { stock, document } }, { upsert: true })
const saveGuide = document => db.update('guides', { slug: document.slug }, { $set: { document } }, { upsert: true })
const accounts = createAccounts(db, transaction, publicOrigin)
const passFile = resolve(data, 'admin-password.txt')
let password = process.env.ADMIN_PASSWORD
if (!password) {
  try { writeFileSync(passFile, randomBytes(15).toString('base64url'), { flag: 'wx', mode: 0o600 }) }
  catch (error) { if (error.code !== 'EEXIST') throw error }
  password = readFileSync(passFile, 'utf8').trim()
}
const secret = randomBytes(32)
const app = express()
app.disable('x-powered-by')
if (railway) app.set('trust proxy', 1)
app.get('/health', (_req, res) => res.set('Cache-Control', 'no-store').type('text').send('ok'))
app.use('/images/uploads', express.static(resolve(data, 'uploads'), { maxAge: '1h', setHeaders: res => res.setHeader('X-Content-Type-Options', 'nosniff') }))
app.use(express.static(resolve(root, 'public'), {
  maxAge: '1h',
  setHeaders(res, filename) {
    if (filename.endsWith('.css')) res.setHeader('Cache-Control', 'no-cache')
  }
}))
app.use(async (req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY', 'Cache-Control': 'no-store' })
  const origin = req.get('origin')
  if (req.method === 'POST' && (req.get('sec-fetch-site') === 'cross-site' ||
      (origin && origin !== (publicOrigin || req.protocol + '://' + req.get('host'))))) {
    return res.sendStatus(403)
  }
  const cookies = Object.fromEntries((req.headers.cookie || '').split(';').map(value => value.trim().split('=')))
  req.sid = /^[a-f0-9]{48}$/.test(cookies.paw_cart || '') ? cookies.paw_cart : randomBytes(24).toString('hex')
  const secure = req.secure || publicOrigin.startsWith('https:')
  req.secureCookie = Boolean(secure)
  if (req.sid !== cookies.paw_cart) res.cookie('paw_cart', req.sid, { httpOnly: true, sameSite: 'lax', secure, maxAge: 30 * 86400000 })
  req.adminToken = cookies.paw_admin || ''
  await accounts.identify(req, cookies)
  next()
})
app.use(express.urlencoded({ extended: false, limit: '64kb' }))

const fromRow = row => ({ ...row.document, ...('stock' in row ? { stock: row.stock } : {}) })
const allProducts = async () => (await db.all('catalog')).map(fromRow)
const allGuides = async () => (await db.all('guides')).map(fromRow)
const list = async (now = Date.now()) => (await allProducts()).filter(p => p.active).map(p => campaignPrice(p, now))
const articles = async () => (await allGuides()).filter(g => g.active).reverse()
const storedProduct = async slug => {
  const row = await db.find('catalog', { slug })
  return row && fromRow(row)
}
const product = async slug => {
  const p = await storedProduct(slug)
  return p?.active ? campaignPrice(p) : undefined
}
const guidedProduct = async slug => {
  const p = await storedProduct(slug)
  return p?.active || p?.legacy ? p : undefined
}
const getCart = async (sid, now = Date.now()) => {
  const cart = await db.all('carts', { sid })
  const rows = await db.all('catalog', { slug: { $in: cart.map(item => item.slug) } })
  const bySlug = new Map(rows.map(row => [row.slug, row]))
  return cart.filter(item => bySlug.has(item.slug)).map(({ slug, quantity }) => ({
    ...campaignPrice(fromRow(bySlug.get(slug)), now), quantity
  }))
}
const count = async sid => (await db.all('carts', { sid })).reduce((sum, item) => sum + item.quantity, 0)
const totals = cart => {
  const subtotal = cart.reduce((sum, p) => sum + p.price * p.quantity, 0)
  const shipping = subtotal === 0 || subtotal >= 350000 ? 0 : 30000
  return { subtotal, shipping, total: subtotal + shipping }
}
const available = p => p.active && p.quantity <= p.stock
const page = async (req, res, title, main, status = 200) => res.status(status).send(ui.layout(title, main, req.path, await count(req.sid), req.user))
const missing = async (req, res) => page(req, res, 'Trang chưa tìm thấy', ui.notFound(), 404)
const str = (value, max = 200) => typeof value === 'string' ? value.trim().slice(0, max) : ''
const int = (value, max) => typeof value === 'string' && /^\d+$/.test(value) && Number(value) <= max ? Number(value) : null
const validSlug = value => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
const validImage = value => /^\/images\/(?:[a-z0-9-]+\/)*[\w-]+\.(jpg|png|webp)$/.test(value)
const fields = (body, keys, max = 200) => Object.fromEntries(keys.split(' ').map(key => [key, str(body[key], max)]))

app.get('/', async (req, res) => {
  const now = Date.now()
  const catalog = (await list(now))
  const featured = catalog.filter(p => (p.kind === 'box' && groupOf(p) === 'food') || (p.kind === 'refill' && p.stage))
  const retail = catalog.filter(p => p.kind === 'item' && groupOf(p) === 'food')
  return page(req, res, '', ui.home(featured, retail, (await articles()).slice(0, 3),
    christmasStatus(now) !== 'ended' && catalog.some(christmasProduct) ? christmasStatus(now) : ''))
})
app.get(christmas.path, async (req, res) => {
  const now = Date.now()
  return page(req, res, 'Giáng sinh Paw&Box', ui.christmasPage((await list(now)).filter(christmasProduct), christmasStatus(now)))
})
app.get('/shop', async (req, res) => {
  const f = fields(req.query, 'group species kind need price q', 80)
  const norm = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')
  const options = (await list()).filter(p =>
    (!f.group || groupOf(p) === f.group) && (!f.species || p.species === f.species || p.species === 'all') && (!f.kind || p.kind === f.kind) &&
    (!f.need || p.need === f.need) && (!f.price || (f.price === 'under' ? p.price < 150000 : p.price >= 150000)) &&
    (!f.q || norm(p.name + ' ' + p.description).includes(norm(f.q))))
  return page(req, res, 'Cửa hàng', ui.shop(options, f))
})
const related = async p => (await Promise.all(p.related.map(product))).filter(Boolean)
app.get('/shop/:slug', async (req, res) => {
  const p = (await product(req.params.slug))
  if (!p && (await guidedProduct(req.params.slug))?.legacy) return res.redirect('/product-guide/' + req.params.slug)
  return p ? page(req, res, p.name, ui.product(p, (await related(p)))) : missing(req, res)
})
app.get('/starter-box', async (req, res) => page(req, res, 'Starter Food Box', ui.campaign((await list()).filter(p => p.kind === 'box' && p.need === 'starter' && groupOf(p) === 'food'))))
app.get('/find-your-box', async (req, res) => {
  const profile = fields(req.query, 'species age size need sensitivity')
  const valid = Object.entries(profile).every(([key, value]) => Object.hasOwn(ui.profileOptions[key], value))
  const stage = profile.age === 'young' ? 'young' : 'adult'
  const suitable = p => p.kind === 'box' && p.stock > 0 && [profile.species, 'all'].includes(p.species) &&
    (!p.stage || (p.stage === stage && profile.sensitivity === 'no')) &&
    !(p.need === 'combo' && profile.size === 'small')
  const options = valid ? (await list()).filter(suitable) : []
  const backup = { starter: 'daily', daily: 'starter', combo: 'daily' }
  const match = options.find(p => p.need === profile.need) || options.find(p => p.need === backup[profile.need])
  return page(req, res, 'Tìm box phù hợp', ui.find(profile, valid, match))
})
app.get('/guides', async (req, res) => page(req, res, 'Cẩm nang', ui.guidesPage((await articles()))))
app.get('/guides/:slug', async (req, res) => {
  const published = (await articles())
  const guide = published.find(g => g.slug === req.params.slug)
  if (!guide) return missing(req, res)
  const others = published.filter(g => g.slug !== guide.slug)
  const related = [...others.filter(g => g.tag === guide.tag), ...others.filter(g => g.tag !== guide.tag)].slice(0, 3)
  return page(req, res, guide.title, ui.article(guide, related))
})
app.get('/product-guide/:slug', async (req, res) => {
  const p = (await guidedProduct(req.params.slug))
  return p ? page(req, res, 'Hướng dẫn ' + p.name, ui.productGuide(p, (await related(p)))) : missing(req, res)
})
app.get('/qr/:slug', async (req, res) => {
  const p = (await guidedProduct(req.params.slug))
  if (!p) return missing(req, res)
  const base = publicOrigin || (host === '127.0.0.1' ? 'http://127.0.0.1:' + port : req.protocol + '://' + req.get('host'))
  const url = new URL('/product-guide/' + p.slug, base)
  return res.type('png').send(await QRCode.toBuffer(url.href, { width: 280, margin: 2 }))
})
app.get('/about', async (req, res) => page(req, res, 'Về Paw&Box', ui.about(req.query.sent === '1')))
app.post('/contact', async (req, res) => {
  const form = fields(req.body || {}, 'name email message', 3000)
  if (!form.name || form.name.length > 120 || form.email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) || !form.message) {
    return page(req, res, 'Liên hệ', ui.about(false, 'Hãy nhập tên, email hợp lệ và nội dung.', form), 400)
  }
  await db.insert('messages', { ...form, created: new Date() })
  return res.redirect(303, '/about?sent=1#lien-he')
})
app.get('/policies', async (req, res) => page(req, res, 'Chính sách', ui.policies()))

const wallet = async req => req.user ? db.all('refill_demo_wallet', { user_id: req.user.id }) : []
const payment = async (req, body) => {
  const method = str(body?.payment_method) || 'cod'
  const card = str(body?.payment_card)
  if (method === 'cod') return { payment_method: 'cod', payment_status: 'pending' }
  if (method !== 'card' || !Object.hasOwn(ui.demoCardTypes, card)) return null
  if (req.user && !await db.find('refill_demo_wallet', { user_id: req.user.id, card_id: card })) return null
  return { payment_method: 'card', payment_status: 'pending', card_label: ui.demoCardTypes[card].label }
}
const owned = (user_id, sid) => ({ $or: [...(user_id == null ? [] : [{ user_id }]), { user_id: null, sid }] })
const newest = { created: -1, sequence: -1, _id: -1 }
const subscriptions = async filter => {
  const rows = await db.all('subscriptions', filter, newest)
  const catalog = await db.all('catalog', { slug: { $in: rows.map(row => row.slug) } })
  const bySlug = new Map(catalog.map(row => [row.slug, row.document]))
  return rows.filter(row => bySlug.has(row.slug)).map(row => ({
    ...row, product_name: bySlug.get(row.slug).name, species: bySlug.get(row.slug).species
  }))
}
const subscriptionPath = slug => '/subscription' + (validSlug(slug) ? '?product=' + slug : '')
const latestOrder = async user_id => (await db.find('orders', { user_id }, newest))?.document ?? {}
const renderSubscriptions = async (req, res, form = {}, error = '', status = 200) => page(req, res, 'Giao định kỳ',
  ui.subscriptions((await list()).filter(isRecurring), await subscriptions(owned(req.user?.id, req.sid)), form, req.query.status, error,
    req.user, accountLoginURL(subscriptionPath(form.slug || '')), await wallet(req)), status)
app.get('/subscription', async (req, res) => {
  const previous = req.user && (await latestOrder(req.user.id))
  return renderSubscriptions(req, res, { name: req.user?.name, phone: previous?.phone, address: previous?.address, slug: str(req.query.product, 80) })
})
const validRefillPhone = phone => /^(?:\+84|0)\d{9}$/.test(phone.replace(/[ .-]/g, ''))
const refillDayMs = 86400000
app.post('/subscription/demo-card', async (req, res) => {
  if (!req.user) return res.redirect(303, accountLoginURL('/subscription'))
  const card = str(req.body?.card, 40)
  const user = req.user.id
  if (!Object.hasOwn(ui.demoCardTypes, card)) return res.sendStatus(400)
  const filter = { user_id: user, card_id: card }
  const status = async result => req.get('accept') === 'application/json'
    ? res.json({ cards: (await wallet(req)) }) : res.redirect(303, '/account/settings?saved=' + result + '#the-mau')
  if (req.body?.action === 'select') {
    const selected = await transaction(async () => {
      if (!await db.find('refill_demo_wallet', filter)) return false
      await db.updateMany('refill_demo_wallet', { user_id: user, selected: 1 }, { $set: { selected: 0 } })
      await db.update('refill_demo_wallet', filter, { $set: { selected: 1 } })
      return true
    })
    return selected ? status('card-selected') : missing(req, res)
  }
  if (req.body?.action === 'remove') {
    await transaction(async () => {
      const saved = await db.find('refill_demo_wallet', filter)
      if (!saved) return
      await db.remove('refill_demo_wallet', filter)
      if (saved.selected) {
        const first = await db.find('refill_demo_wallet', { user_id: user }, { sequence: 1, _id: 1 })
        if (first) await db.update('refill_demo_wallet', { _id: first._id }, { $set: { selected: 1 } })
      }
    })
    return status('card-removed')
  }
  if (req.body?.action !== 'add') return res.sendStatus(400)
  const keyFile = resolve(data, 'demo-card-key')
  try { writeFileSync(keyFile, randomBytes(32), { flag: 'wx', mode: 0o600 }) }
  catch (error) { if (error.code !== 'EEXIST') throw error }
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', readFileSync(keyFile), iv)
  cipher.setAAD(Buffer.from(String(req.user.id)))
  const token = Buffer.concat([cipher.update(randomBytes(32)), cipher.final()])
  const encrypted = Buffer.concat([iv, cipher.getAuthTag(), token]).toString('base64url')
  await transaction(async () => {
    const first = !await db.find('refill_demo_wallet', { user_id: user })
    await db.update('refill_demo_wallet', filter, { $setOnInsert: { ...filter, token: encrypted, selected: Number(first), sequence: Date.now() } }, { upsert: true })
  })
  return status('card-added')
})
app.post('/subscription', async (req, res) => {
  const form = fields(req.body || {}, 'slug name phone interval policy address', 351)
  if (!req.user) return res.redirect(303, accountLoginURL(subscriptionPath(form.slug)))
  const pay = (await payment(req, req.body))
  if (!pay) return renderSubscriptions(req, res, form, 'Hãy chọn phương thức thanh toán và thẻ hợp lệ.', 400)
  if (!form.name || form.name.length > 120 || form.phone.length > 20 || !validRefillPhone(form.phone) || !form.address || form.address.length > 350 ||
    !Object.hasOwn(intervals, form.interval) || form.policy !== 'yes') {
    return renderSubscriptions(req, res, form, 'Hãy kiểm tra tên, số điện thoại, địa chỉ giao, chu kỳ và xác nhận điều kiện đăng ký.', 400)
  }
  const result = await transaction(async () => {
    if (!isRecurring((await product(form.slug)))) return 'Chọn một sản phẩm đang có tùy chọn giao định kỳ.'
    const existing = await db.find('subscriptions', { user_id: req.user.id, slug: form.slug, status: 'requested' })
    if (existing) return 'Bạn đã có một đăng ký cho sản phẩm này. Hãy xem danh sách bên dưới để quản lý.'
    const code = 'SUB-' + randomBytes(6).toString('hex').toUpperCase()
    const interval = Number(form.interval)
    await db.insert('subscriptions', { code, sid: req.sid, slug: form.slug, name: form.name, email: '',
      interval_days: interval, user_id: req.user.id, address: form.address, phone: form.phone,
      next_at: Date.now() + interval * refillDayMs, status: 'requested', created: new Date().toISOString(), ...pay })
    return ''
  })
  if (result) return renderSubscriptions(req, res, form, result, 400)
  return res.redirect(303, '/subscription?status=created#dang-ky-cua-ban')
})
app.post('/subscription/cancel', async (req, res) => {
  if (!req.user) return res.redirect(303, accountLoginURL('/subscription'))
  const updated = await db.update('subscriptions', { code: str(req.body?.code), user_id: req.user.id, status: 'requested' }, { $set: { status: 'cancelled' } })
  if (!updated.matchedCount) return missing(req, res)
  return res.redirect(303, '/subscription?status=cancelled#dang-ky-cua-ban')
})
app.post('/subscription/edit', async (req, res) => {
  if (!req.user) return res.redirect(303, accountLoginURL('/subscription'))
  const { code, address, interval, phone } = fields(req.body || {}, 'code address interval phone', 351)
  if (!address || address.length > 350 || !Object.hasOwn(intervals, interval) || phone.length > 20 || !validRefillPhone(phone)) {
    return renderSubscriptions(req, res, {}, 'Kiểm tra số điện thoại, địa chỉ giao và chu kỳ.', 400)
  }
  const days = Number(interval)
  const updated = await db.update('subscriptions', { code, user_id: req.user.id, status: 'requested' }, [
    { $set: { address: { $literal: address }, phone: { $literal: phone }, interval_days: days,
      next_at: { $cond: [{ $or: [{ $ne: ['$interval_days', days] }, { $eq: [{ $ifNull: ['$next_at', null] }, null] }] }, Date.now() + days * refillDayMs, '$next_at'] } } }
  ])
  if (!updated.matchedCount) return missing(req, res)
  return res.redirect(303, '/subscription?status=updated#dang-ky-cua-ban')
})

app.get('/cart', async (req, res) => {
  const cart = (await getCart(req.sid))
  return page(req, res, 'Giỏ hàng', ui.cart(cart, totals(cart)))
})
app.post('/cart', async (req, res) => {
  const { slug, action } = fields(req.body || {}, 'slug action')
  const quantity = int(req.body?.quantity, 99)
  let p
  const error = await transaction(async () => {
    p = (await product(slug))
    const previous = await db.find('carts', { sid: req.sid, slug })
    const next = action === 'add' ? (previous?.quantity || 0) + quantity : quantity
    if (!['add','set','remove'].includes(action)) return 'Thao tác chưa hợp lệ.'
    if (action === 'remove' || (action === 'set' && quantity === 0)) {
      await db.remove('carts', { sid: req.sid, slug })
    } else if (quantity === null || quantity < 1 || !p || next > p.stock || next > 99) {
      return 'Số lượng vượt quá tồn kho hoặc sản phẩm đã ngừng bán.'
    } else {
      await db.update('carts', { sid: req.sid, slug }, { $set: { quantity: next }, $setOnInsert: { sequence: Date.now() } }, { upsert: true })
    }
    return ''
  })
  if (req.get('accept') === 'application/json') return res.status(error ? 400 : 200).json({ error, count: (await count(req.sid)), name: p?.name })
  if (!error) return res.redirect(303, '/cart')
  const cart = (await getCart(req.sid))
  return page(req, res, 'Giỏ hàng', ui.cart(cart, totals(cart), error), 400)
})
app.get('/checkout', async (req, res) => {
  const cart = (await getCart(req.sid))
  if (!cart.length || !cart.every(available)) return res.redirect('/cart')
  const previous = req.user && (await latestOrder(req.user.id))
  const form = { name: previous?.name || req.user?.name, phone: previous?.phone, address: previous?.address }
  return page(req, res, 'Đặt hàng', ui.checkout(cart, totals(cart), form, '', req.user, (await wallet(req))))
})
app.post('/checkout', async (req, res) => {
  const form = fields(req.body || {}, 'name phone address note policy', 1000)
  const pay = (await payment(req, req.body))
  const valid = pay && form.name && form.name.length <= 120 && /^\+?[\d .()-]{8,20}$/.test(form.phone) &&
    form.phone.replace(/\D/g, '').length >= 8 && form.address && form.address.length <= 350 && form.policy === 'yes'
  const result = await transaction(async () => {
    const cart = (await getCart(req.sid))
    if (!cart.length || !cart.every(available)) return {}
    const summary = totals(cart)
    if (!valid) return { cart, summary }
    const code = 'PB-' + randomBytes(6).toString('hex').toUpperCase()
    const { name, phone, address, note } = form
    const items = cart.map(({ slug, name, price, quantity }) => ({ slug, name, price, quantity }))
    await db.insert('orders', { code, sid: req.sid, user_id: req.user?.id ?? null, created: new Date().toISOString().slice(0,19).replace('T',' '), status: 'received',
      document: { name, phone, address, note, ...summary, items, ...pay } })
    for (const item of cart) {
      const result = await db.update('catalog', { slug: item.slug, stock: { $gte: item.quantity } }, { $inc: { stock: -item.quantity } })
      if (!result.matchedCount) throw new Error('Stock changed during checkout')
    }
    await db.remove('carts', { sid: req.sid })
    return { code }
  })
  if (result.code) return res.redirect(303, '/order/' + result.code)
  if (!result.cart) return res.redirect(303, '/cart')
  return page(req, res, 'Đặt hàng', ui.checkout(result.cart, result.summary, form, 'Hãy kiểm tra thông tin và xác nhận đã đọc chính sách.', req.user, (await wallet(req))), 400)
})
const readOrder = ({ code, document, status, created }) => ({ ...document, code, status, created })
app.get('/order/:code', async (req, res) => {
  const row = await db.find('orders', { code: req.params.code, ...owned(req.user?.id, req.sid) })
  return row ? page(req, res, 'Đã ghi nhận đơn', ui.order(readOrder(row), req.user)) : missing(req, res)
})
accounts.mount(app, { page, ui, readOrder })

const digest = value => createHmac('sha256', secret).update(value).digest('hex')
const equal = (a, b) => timingSafeEqual(Buffer.from(digest(a), 'hex'), Buffer.from(digest(b), 'hex'))
const authenticated = req => {
  const [expires, token] = req.adminToken.split('.')
  return !!token && /^\d+$/.test(expires) && Number(expires) > Date.now() && equal(token, digest(expires))
}
const guard = (req, res, next) => authenticated(req) ? next() : res.redirect(303, '/admin/login')
app.get('/admin/login', async (req, res) => authenticated(req) ? res.redirect('/admin') : page(req, res, 'Đăng nhập quản trị', ui.login()))
const loginAttempts = new Map()
app.post('/admin/login', async (req, res) => {
  const now = Date.now()
  for (const [ip, attempt] of loginAttempts) if (attempt.until <= now) loginAttempts.delete(ip)
  const attempt = loginAttempts.get(req.ip) || { count: 0, until: now + 600000 }
  if (attempt.count >= 12) return page(req, res, 'Đăng nhập quản trị', ui.login('Vui lòng thử lại sau 10 phút.'), 429)
  if (!equal(str(req.body?.password, 300), password)) {
    loginAttempts.set(req.ip, { ...attempt, count: attempt.count + 1 })
    return page(req, res, 'Đăng nhập quản trị', ui.login('Mật khẩu chưa đúng.'), 401)
  }
  loginAttempts.delete(req.ip)
  const expires = String(now + 8 * 3600000)
  res.cookie('paw_admin', expires + '.' + digest(expires), { httpOnly: true, sameSite: 'strict', secure: req.secureCookie, maxAge: 8 * 3600000 })
  return res.redirect(303, '/admin')
})
app.post('/admin/logout', async (req, res) => {
  res.clearCookie('paw_admin', { httpOnly: true, sameSite: 'strict', secure: req.secureCookie })
  return res.redirect(303, '/admin/login')
})
const receiveImage = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 25, fieldSize: 64000 } }).single('imageFile')
const imageUpload = (req, res, next) => receiveImage(req, res, error => {
  const file = req.file
  if (error) return page(req, res, 'Ảnh chưa hợp lệ', ui.notFound('Không tải được ảnh. Chọn một ảnh JPG, PNG hoặc WebP tối đa 5 MB rồi thử lại.'), 400).catch(next)
  if (file) {
    const b = file.buffer
    const extension = b.length >= 3 && b[0] === 255 && b[1] === 216 && b[2] === 255 ? 'jpg'
      : b.length >= 8 && b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'png'
      : b.length >= 12 && b.toString('ascii',0,4) === 'RIFF' && b.toString('ascii',8,12) === 'WEBP' ? 'webp' : ''
    if (!extension || !['image/jpeg','image/png','image/webp'].includes(file.mimetype)) return page(req, res, 'Ảnh chưa hợp lệ', ui.notFound('Chỉ nhận ảnh JPG, PNG hoặc WebP tối đa 5 MB.'), 400).catch(next)
    file.extension = extension
  }
  next()
})
const storeImage = (file, folder) => {
  const directory = resolve(data, 'uploads', folder)
  mkdirSync(directory, { recursive: true })
  const filename = randomBytes(16).toString('hex') + '.' + file.extension
  writeFileSync(resolve(directory, filename), file.buffer, { flag: 'wx' })
  return '/images/uploads/' + folder + '/' + filename
}

const adminTabs = {
  products: async req => {
    const filters = fields(req.query, 'q group', 100)
    const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')
    const products = (await allProducts()).filter(p => (!filters.group || groupOf(p) === filters.group) &&
      normalize(p.name + ' ' + p.slug).includes(normalize(filters.q)))
    return ui.adminProducts(products, filters)
  },
  guides: async () => ui.adminGuides(await allGuides()),
  orders: async () => ui.adminOrders((await db.all('orders', {}, newest)).map(readOrder), await db.all('messages', {}, newest)),
  refills: async () => ui.adminRefills(await subscriptions({}))
}
const admin = async (req, res, tab, error = '', status = 200) => page(req, res, ui.adminTitles[tab],
  ui.adminShell(tab, await adminTabs[tab](req), req.query.saved === '1', error), status)
app.get('/admin', guard, (_req, res) => res.redirect('/admin/products'))
for (const tab of Object.keys(adminTabs)) app.get('/admin/' + tab, guard, async (req, res) => admin(req, res, tab))
const editProduct = (req, res, product, editing, error = '', status = 200) => page(req, res,
  editing ? 'Sửa sản phẩm' : 'Thêm sản phẩm', ui.adminShell('products', ui.adminEditProduct(product, editing), false, error), status)
app.get('/admin/products/new', guard, async (req, res) => editProduct(req, res, {}, false))
app.post('/admin/payment', guard, async (req, res) => {
  const { type, code, state } = fields(req.body || {}, 'type code state')
  if (!['paid','pending'].includes(state)) return res.sendStatus(400)
  let updated
  if (type === 'order') updated = await db.update('orders', { code }, { $set: { 'document.payment_status': state } })
  else if (type === 'refill') updated = await db.update('subscriptions', { code }, { $set: { payment_status: state } })
  else return res.sendStatus(400)
  if (!updated.matchedCount) return missing(req, res)
  return res.redirect(303, type === 'order' ? '/admin/orders?saved=1' : '/admin/refills?saved=1')
})
app.get('/admin/guides/new', guard, async (req, res) => page(req, res, 'Thêm bài viết',
  ui.adminShell('guides', ui.adminNewGuide(), false, '')))
app.get('/admin/products/edit/:slug', guard, async (req, res) => {
  const product = (await storedProduct(req.params.slug))
  return product ? editProduct(req, res, product, true) : missing(req, res)
})
app.post('/admin/products', guard, imageUpload, async (req, res) => {
  const b = req.body || {}
  const p = fields(b, 'slug name species kind group need stage image badge description usage caution', 2000)
  const previous = await storedProduct(p.slug)
  p.image = previous?.image || ''
  const detailFields = ['detail_description', 'detail_ingredients', 'detail_care']
  if (detailFields.some(key => Object.hasOwn(b, key))) {
    const description = str(b.detail_description, 4000)
    const care = str(b.detail_care, 4000)
    const ingredients = str(b.detail_ingredients, 4000).split(/\r?\n/).map(value => value.trim()).filter(Boolean)
    if (description || care || ingredients.length) p.details = { description, care, ingredients }
  } else if (previous?.details) {
    p.details = previous.details
  }
  const price = int(b.price, 100000000), stock = int(b.stock, 100000)
  const items = str(b.items, 16000).split(/\r?\n/).map(line => line.split('|').map(part => part.trim())).filter(parts => parts.some(Boolean))
  const related = [...new Set(str(b.related, 2000).split(',').map(value => value.trim()).filter(Boolean))]
  const relatedRows = await db.all('catalog', { slug: { $in: related } })
  if (!validSlug(p.slug) || !p.name || !['all','dog','cat'].includes(p.species) || !['box','item','refill'].includes(p.kind) ||
    !Object.hasOwn(catalogGroups, p.group) || !Object.hasOwn(foodStages, p.stage) || ((p.group === 'food' || p.need === 'combo') && !p.stage) ||
    !Object.hasOwn(needs, p.need) || (!req.file && !validImage(p.image)) || !p.description || !p.usage || !p.caution || price === null || stock === null ||
    !items.length || items.some(parts => parts.length !== 4 || parts.some(part => !part)) ||
    (related.includes(p.slug) || relatedRows.length !== related.length)) {
    return editProduct(req, res, { ...p, price: b.price, stock: b.stock, items, related, active: b.active === 'yes', recurring: b.recurring === 'yes' },
      Boolean(previous), 'Kiểm tra nhóm, giai đoạn sử dụng cho đồ ăn, ảnh JPG/PNG/WebP, mã liên quan và bốn cột cho mỗi món.', 400)
  }
  if (req.file) p.image = storeImage(req.file, 'products/' + p.group)
  await saveProduct({ ...p, price, stock, items, related, active: b.active === 'yes', recurring: b.recurring === 'yes',
    legacy: previous?.legacy === true, extraImage: previous?.extraImage })
  return res.redirect(303, '/admin/products?saved=1')
})
app.post('/admin/guides', guard, imageUpload, async (req, res) => {
  const b = req.body || {}
  const g = { ...fields(b, 'slug title tag image summary', 600), content: str(b.content, 16000) }
  const previous = await db.find('guides', { slug: g.slug })
  g.image = previous?.document.image ?? ''
  if (!validSlug(g.slug) || Object.entries(g).some(([key,value]) => key !== 'image' && !value) || (!req.file && !validImage(g.image))) return admin(req, res, 'guides', 'Kiểm tra nội dung bài viết và ảnh JPG/PNG/WebP (bắt buộc khi thêm mới).', 400)
  if (req.file) g.image = storeImage(req.file, 'guides')
  await saveGuide({ ...g, active: b.active === 'yes' })
  return res.redirect(303, '/admin/guides?saved=1')
})
app.post('/admin/orders', guard, async (req, res) => {
  const b = fields(req.body || {}, 'code status')
  if (!Object.hasOwn(ui.orderStates, b.status) || !(await db.update('orders', { code: b.code }, { $set: { status: b.status } })).matchedCount) {
    return admin(req, res, 'orders', 'Không tìm thấy đơn hoặc trạng thái chưa hợp lệ.', 400)
  }
  return res.redirect(303, '/admin/orders?saved=1')
})
app.use(async (req, res) => missing(req, res))
app.use((error, req, res, next) => {
  console.error(error)
  if (res.headersSent) return next(error)
  return res.status(error.status || 500).send(ui.layout('Có lỗi xảy ra', ui.notFound('Trang gặp sự cố. Vui lòng thử lại.'), req.path, 0, req.user))
})
app.listen(port, host, () => {
  console.log('Paw&Box: http://' + host + ':' + port)
  if (!process.env.ADMIN_PASSWORD) console.log('Admin password file: ' + passFile)
})
