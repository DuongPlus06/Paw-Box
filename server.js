import { managementReport } from './reports.js'
import multer from 'multer'
import { imagePaths } from './image-paths.js'
import express from 'express'
import QRCode from 'qrcode'
import { DatabaseSync } from 'node:sqlite'
import { createCipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { needs, catalogGroups, foodStages, groupOf, intervals, isRecurring } from './catalog.js'
import { campaignPrice, christmas, christmasProduct, christmasStatus } from './campaigns.js'
import { accountLoginURL, createAccounts, migrateAccounts } from './accounts.js'
import * as ui from './views.js'
import { mountChat } from './chatbot.js'

const root = dirname(fileURLToPath(import.meta.url))
const railway = Boolean(process.env.RAILWAY_ENVIRONMENT_ID)
const data = resolve(process.env.PAWBOX_DATA || process.env.RAILWAY_VOLUME_MOUNT_PATH || resolve(root, 'data'))
if (existsSync(resolve(data, '.env'))) loadEnvFile(resolve(data, '.env'))
const port = Number(process.env.PORT || (railway ? '8080' : '3000'))
const host = process.env.HOST || (railway ? '0.0.0.0' : '127.0.0.1')
const publicDomain = process.env.RAILWAY_PUBLIC_DOMAIN
const publicUrl = process.env.PUBLIC_URL || (railway && publicDomain ? 'https://' + publicDomain : '')
const publicOrigin = publicUrl ? new URL(publicUrl).origin : ''
mkdirSync(data, { recursive: true })
const db = new DatabaseSync(resolve(data, 'pawbox.sqlite'))
db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS catalog (slug TEXT PRIMARY KEY, document TEXT NOT NULL, stock INTEGER NOT NULL CHECK(stock>=0));
  CREATE TABLE IF NOT EXISTS guides (slug TEXT PRIMARY KEY, document TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS carts (sid TEXT NOT NULL, slug TEXT NOT NULL REFERENCES catalog(slug), quantity INTEGER NOT NULL, PRIMARY KEY(sid,slug));
  CREATE TABLE IF NOT EXISTS orders (code TEXT PRIMARY KEY, sid TEXT NOT NULL, document TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'received', created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, name TEXT, email TEXT, message TEXT, created TEXT DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS subscriptions (
    code TEXT PRIMARY KEY, sid TEXT NOT NULL, slug TEXT NOT NULL REFERENCES catalog(slug),
    name TEXT NOT NULL, email TEXT NOT NULL, interval_days INTEGER NOT NULL CHECK(interval_days IN (14,28)),
    status TEXT NOT NULL DEFAULT 'requested' CHECK(status IN ('requested','cancelled')),
    created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE UNIQUE INDEX IF NOT EXISTS active_subscription ON subscriptions(sid,slug) WHERE status='requested';
  CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY);
`)
const writeProduct = db.prepare('INSERT INTO catalog VALUES(?,?,?) ON CONFLICT(slug) DO UPDATE SET document=excluded.document,stock=excluded.stock')
const writeGuide = db.prepare('INSERT INTO guides VALUES(?,?) ON CONFLICT(slug) DO UPDATE SET document=excluded.document')
const saveProduct = (p) => { const { stock, ...doc } = p; writeProduct.run(p.slug, JSON.stringify(doc), stock) }
const saveGuide = g => writeGuide.run(g.slug, JSON.stringify(g))
const transaction = fn => {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
transaction(() => {
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('organized-images-1')").run().changes) {
    for (const [table, key] of [['catalog','slug'], ['guides','slug'], ['orders','code']]) {
      const update = db.prepare('UPDATE ' + table + ' SET document=? WHERE ' + key + '=?')
      const migrate = value => {
        if (typeof value === 'string') return imagePaths[value] || value
        if (Array.isArray(value)) return value.map(migrate)
        if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k,v]) => [k,migrate(v)]))
        return value
      }
      for (const row of db.prepare('SELECT * FROM ' + table).all()) update.run(JSON.stringify(migrate(JSON.parse(row.document))), row[key])
    }
  }
  migrateAccounts(db)
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('refill-schedule-1')").run().changes) {
    db.exec(`
      ALTER TABLE subscriptions ADD COLUMN phone TEXT NOT NULL DEFAULT '';
      ALTER TABLE subscriptions ADD COLUMN next_at INTEGER;
      UPDATE subscriptions SET next_at=(unixepoch(created) + interval_days * 86400) * 1000;
    `)
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('refill-demo-wallet-1')").run().changes) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS refill_demo_cards (user_id INTEGER PRIMARY KEY REFERENCES accounts(id), token TEXT NOT NULL);
      CREATE TABLE refill_demo_wallet (
        user_id INTEGER NOT NULL REFERENCES accounts(id), card_id TEXT NOT NULL, token TEXT NOT NULL,
        selected INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user_id,card_id)
      );
      CREATE UNIQUE INDEX refill_demo_wallet_selected ON refill_demo_wallet(user_id) WHERE selected=1;
      INSERT INTO refill_demo_wallet(user_id,card_id,token,selected)
        SELECT user_id,'visa',token,1 FROM refill_demo_cards;
      DROP TABLE refill_demo_cards;
    `)
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('payment-methods-1')").run().changes) {
    db.exec("ALTER TABLE subscriptions ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'cod'; ALTER TABLE subscriptions ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'pending';")
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('catalog-and-guides-import-1')").run().changes) {
    db.exec(readFileSync(resolve(root, 'migrations', 'import-catalog-and-guides.sql'), 'utf8'))
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('english-storefront-1')").run().changes) {
    db.exec(readFileSync(resolve(root, 'migrations', 'english-storefront.sql'), 'utf8'))
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('storefront-copy-1')").run().changes) {
    db.exec(readFileSync(resolve(root, 'migrations', 'storefront-copy.sql'), 'utf8'))
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('new-product-details-1')").run().changes) {
    db.exec(readFileSync(resolve(root, 'migrations', 'new-product-details.sql'), 'utf8'))
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('nutrition-products-1')").run().changes) {
    db.exec(readFileSync(resolve(root, 'migrations', 'nutrition-products.sql'), 'utf8'))
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('management-orders-import-1')").run().changes) {
    db.exec(readFileSync(resolve(root, 'migrations', 'management-orders.sql'), 'utf8'))
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('hygiene-products-1')").run().changes) {
    db.exec(readFileSync(resolve(root, 'migrations', 'hygiene-products.sql'), 'utf8'))
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('expanded-product-details-1')").run().changes) {
    db.exec(readFileSync(resolve(root, 'migrations', 'expanded-product-details.sql'), 'utf8'))
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('wallet-last4-1')").run().changes) {
    db.exec("ALTER TABLE refill_demo_wallet ADD COLUMN last4 TEXT;")
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('refill-delivery-status-1')").run().changes) {
    db.exec("ALTER TABLE subscriptions ADD COLUMN delivery_status TEXT NOT NULL DEFAULT 'pending' CHECK(delivery_status IN ('pending','delivered'));")
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('refill-fulfillment-cycle-1')").run().changes) {
    db.exec("ALTER TABLE subscriptions ADD COLUMN fulfillment_status TEXT NOT NULL DEFAULT 'pending' CHECK(fulfillment_status IN ('pending','shipping','completed')); UPDATE subscriptions SET fulfillment_status='completed' WHERE delivery_status='delivered';")
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('refill-skipped-cycle-1')").run().changes) {
    db.exec('ALTER TABLE subscriptions ADD COLUMN skipped_at INTEGER; ALTER TABLE subscriptions ADD COLUMN skipped_delivery_at INTEGER;')
  }
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('refill-card-cycle-result-1')").run().changes) {
    db.exec("ALTER TABLE subscriptions ADD COLUMN payment_cycle_at INTEGER; UPDATE subscriptions SET payment_status='pending' WHERE payment_method='card';")
  }
})

transaction(() => {
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('restock-active-products-20261216-1')").run().changes) {
    db.prepare("UPDATE catalog SET stock=30 WHERE stock=0 AND json_extract(document,'$.active')=1").run()
  }
})

transaction(() => {
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('refill-management-data-1')").run().changes) {
    db.exec(readFileSync(resolve(root, 'migrations', 'refill-management-data.sql'), 'utf8'))
  }
})

transaction(() => {
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('remove-cancelled-refills-1')").run().changes) {
    db.prepare("DELETE FROM subscriptions WHERE status='cancelled'").run()
  }
})

transaction(() => {
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('refill-cod-card-only-1')").run().changes) {
    db.prepare("UPDATE subscriptions SET payment_method='cod' WHERE payment_method NOT IN ('cod','card')").run()
  }
})
transaction(() => {
  if (db.prepare("INSERT OR IGNORE INTO metadata VALUES ('custom-refill-interval-1')").run().changes) {
    const schema = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='subscriptions'").get().sql
    const indexes = db.prepare("SELECT sql FROM sqlite_master WHERE type='index' AND tbl_name='subscriptions' AND sql IS NOT NULL").all()
    const nextSchema = schema.replace(/CREATE TABLE subscriptions/i, 'CREATE TABLE subscriptions_custom').replace(/CHECK\(interval_days IN \(14,28\)\)/i, 'CHECK(interval_days BETWEEN 1 AND 365)')
    db.exec(nextSchema)
    db.exec('INSERT INTO subscriptions_custom SELECT * FROM subscriptions; DROP TABLE subscriptions; ALTER TABLE subscriptions_custom RENAME TO subscriptions;')
    for (const index of indexes) db.exec(index.sql)
  }
})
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
app.use((req, res, next) => {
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
  accounts.identify(req, cookies)
  next()
})
app.use(express.urlencoded({ extended: false, limit: '64kb' }))

const fromRow = row => ({ ...JSON.parse(row.document), ...('stock' in row ? { stock: row.stock } : {}) })
const allProducts = () => db.prepare('SELECT * FROM catalog ORDER BY rowid').all().map(fromRow)
const allGuides = () => db.prepare('SELECT * FROM guides ORDER BY rowid').all().map(fromRow)
const list = (now = Date.now()) => allProducts().filter(p => p.active).map(p => campaignPrice(p, now))
const articles = () => allGuides().filter(g => g.active).reverse()
const storedProduct = slug => {
  const row = db.prepare('SELECT * FROM catalog WHERE slug=?').get(slug)
  return row && fromRow(row)
}
const product = slug => {
  const p = storedProduct(slug)
  return p?.active ? campaignPrice(p) : undefined
}
const guidedProduct = slug => {
  const p = storedProduct(slug)
  return p?.active || p?.legacy ? p : undefined
}
const getCart = (id, now = Date.now()) => db.prepare('SELECT p.*,c.quantity FROM carts c JOIN catalog p USING(slug) WHERE sid=? ORDER BY c.rowid').all(id)
  .map(row => ({ ...campaignPrice(fromRow(row), now), quantity: row.quantity }))
const count = id => db.prepare('SELECT COALESCE(SUM(quantity),0) AS n FROM carts WHERE sid=?').get(id).n
const totals = cart => {
  const subtotal = cart.reduce((sum, p) => sum + p.price * p.quantity, 0)
  const shipping = subtotal === 0 || subtotal >= 350000 ? 0 : 30000
  return { subtotal, shipping, total: subtotal + shipping }
}
const available = p => p.active && p.quantity <= p.stock
const page = (req, res, title, main, status = 200) => res.status(status).send(ui.layout(title, main, req.path, count(req.sid), req.user))
const missing = (req, res) => page(req, res, "Page not found", ui.notFound(), 404)
const str = (value, max = 200) => typeof value === 'string' ? value.trim().slice(0, max) : ''
const int = (value, max) => typeof value === 'string' && /^\d+$/.test(value) && Number(value) <= max ? Number(value) : null
const validSlug = value => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
const validImage = value => /^\/images\/(?:[a-z0-9-]+\/)*[\w-]+\.(jpg|png|webp)$/.test(value)
const fields = (body, keys, max = 200) => Object.fromEntries(keys.split(' ').map(key => [key, str(body[key], max)]))

mountChat(app, { products: list, policies: {
  published_policy_text: ui.policies().replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 10000),
  shipping: { fee_VND: 30000, free_from_VND: 350000 },
  payments: 'COD is paid on receipt. Bank transfer uses Techcombank QR with the order total and order code. The store manually confirms receipt. Card payments are demo only.',
  subscriptions: 'Eligible products offer customer-selected delivery cycles from 1 to 365 days. Sign in to create, edit or cancel a subscription.',
  account: 'Register or sign in via /account/login. Use /account/settings for account settings. View purchase history at /account.'
} })

app.get('/', (req, res) => {
  const now = Date.now()
  const catalog = list(now)
  const featured = catalog.filter(p => (p.kind === 'box' && groupOf(p) === 'food') || (p.kind === 'refill' && p.stage))
  const retail = catalog.filter(p => p.kind === 'item' && groupOf(p) === 'food')
  return page(req, res, '', ui.home(featured, retail, articles().slice(0, 3),
    christmasStatus(now) !== 'ended' && catalog.some(christmasProduct) ? christmasStatus(now) : ''))
})
app.get(christmas.path, (req, res) => {
  const now = Date.now()
  return page(req, res, "Christmas Paw&Box", ui.christmasPage(list(now).filter(christmasProduct), christmasStatus(now)))
})
app.get('/shop', (req, res) => {
  const f = fields(req.query, 'group species kind need price q', 80)
  const norm = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')
  const options = list().filter(p =>
    (!f.group || groupOf(p) === f.group) && (!f.species || p.species === f.species || p.species === 'all') && (!f.kind || p.kind === f.kind) &&
    (!f.need || p.need === f.need) && (!f.price || (f.price === 'under' ? p.price < 150000 : p.price >= 150000)) &&
    (!f.q || norm(p.name + ' ' + p.description).includes(norm(f.q))))
  return page(req, res, "Store", ui.shop(options, f))
})
const related = p => p.related.map(product).filter(Boolean)
app.get('/shop/:slug', (req, res) => {
  const p = product(req.params.slug)
  if (!p && guidedProduct(req.params.slug)?.legacy) return res.redirect('/product-guide/' + req.params.slug)
  return p ? page(req, res, p.name, ui.product(p, related(p))) : missing(req, res)
})
app.get('/starter-box', (req, res) => page(req, res, 'Starter Food Box', ui.campaign(list().filter(p => p.kind === 'box' && p.need === 'starter' && groupOf(p) === 'food'))))
app.get('/find-your-box', (req, res) => {
  const profile = fields(req.query, 'species age size need sensitivity')
  const valid = Object.entries(profile).every(([key, value]) => Object.hasOwn(ui.profileOptions[key], value))
  const stage = profile.age === 'young' ? 'young' : 'adult'
  const suitable = p => p.kind === 'box' && p.stock > 0 && [profile.species, 'all'].includes(p.species) &&
    (!p.stage || (p.stage === stage && profile.sensitivity === 'no')) &&
    !(p.need === 'combo' && profile.size === 'small')
  const options = valid ? list().filter(suitable) : []
  const backup = { starter: 'daily', daily: 'starter', combo: 'daily' }
  const match = options.find(p => p.need === profile.need) || options.find(p => p.need === backup[profile.need])
  return page(req, res, "Find your box", ui.find(profile, valid, match))
})
app.get('/guides', (req, res) => page(req, res, "Pet care guides", ui.guidesPage(articles())))
app.get('/guides/:slug', (req, res) => {
  const published = articles()
  const guide = published.find(g => g.slug === req.params.slug)
  if (!guide) return missing(req, res)
  const others = published.filter(g => g.slug !== guide.slug)
  const related = [...others.filter(g => g.tag === guide.tag), ...others.filter(g => g.tag !== guide.tag)].slice(0, 3)
  return page(req, res, guide.title, ui.article(guide, related))
})
app.get('/product-guide/:slug', (req, res) => {
  const p = guidedProduct(req.params.slug)
  return p ? page(req, res, "Instructions " + p.name, ui.productGuide(p, related(p))) : missing(req, res)
})
app.get('/qr/:slug', async (req, res) => {
  const p = guidedProduct(req.params.slug)
  if (!p) return missing(req, res)
  const base = publicOrigin || (host === '127.0.0.1' ? 'http://127.0.0.1:' + port : req.protocol + '://' + req.get('host'))
  const url = new URL('/product-guide/' + p.slug, base)
  return res.type('png').send(await QRCode.toBuffer(url.href, { width: 280, margin: 2 }))
})
app.get('/about', (req, res) => page(req, res, "About Paw&Box", ui.about(req.query.sent === '1')))
app.post('/contact', (req, res) => {
  const form = fields(req.body || {}, 'name email message', 3000)
  if (!form.name || form.name.length > 120 || form.email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) || !form.message) {
    return page(req, res, "Contact", ui.about(false, "Please enter your name, valid email, and content.", form), 400)
  }
  db.prepare('INSERT INTO messages(name,email,message) VALUES (?,?,?)').run(form.name, form.email, form.message)
  return res.redirect(303, '/about?sent=1#lien-he')
})
app.get('/policies', (req, res) => page(req, res, "Policy", ui.policies()))

const wallet = req => req.user ? db.prepare('SELECT card_id,selected,last4 FROM refill_demo_wallet WHERE user_id=? ORDER BY rowid').all(req.user.id) : []
const payment = (req, body) => {
  const method = str(body?.payment_method) || 'cod'
  const card = str(body?.payment_card)
  if (method === 'cod') return { payment_method: 'cod', payment_status: 'pending' }
  if (method === 'bank') return { payment_method: 'bank', payment_status: 'pending' }
  if (method !== 'card' || !Object.hasOwn(ui.demoCardTypes, card)) return null
  if (req.user && !db.prepare('SELECT 1 FROM refill_demo_wallet WHERE user_id=? AND card_id=?').get(req.user.id, card)) return null
  return { payment_method: 'card', payment_status: 'pending', card_label: ui.demoCardTypes[card].label }
}
const subscriptionRows = db.prepare(`SELECT s.code,s.status,s.interval_days,s.address,s.phone,s.next_at,s.payment_method,s.payment_status,s.fulfillment_status, json_extract(c.document,'$.name') AS product_name,
    json_extract(c.document,'$.species') AS species FROM subscriptions s JOIN catalog c USING(slug)
    WHERE s.user_id=? OR (s.user_id IS NULL AND s.sid=?) ORDER BY s.created DESC, s.rowid DESC`)
const subscriptionPath = slug => '/subscription' + (validSlug(slug) ? '?product=' + slug : '')
const latestOrder = id => {
  const row = db.prepare('SELECT document FROM orders WHERE user_id=? ORDER BY rowid DESC LIMIT 1').get(id)
  return row ? JSON.parse(row.document) : {}
}
const processRefillPayments = () => {
  const now = Date.now()
  db.prepare("UPDATE subscriptions SET fulfillment_status='pending' WHERE status='requested' AND fulfillment_status='completed' AND next_at<=?").run(now)
  // Persist one simulated outcome per scheduled cycle; no payment provider is called.
  db.prepare(`UPDATE subscriptions SET payment_status=CASE
    WHEN substr(code,-1) IN ('0','5','A') THEN 'failed' ELSE 'paid' END,
    payment_cycle_at=next_at
    WHERE status='requested' AND payment_method='card' AND next_at<=?
    AND (payment_cycle_at IS NULL OR payment_cycle_at<>next_at)`).run(now)
}
const refillPaymentTimer = setInterval(processRefillPayments, 60000)
refillPaymentTimer.unref()
processRefillPayments()
app.use((req, _res, next) => {
  if (req.path.startsWith('/admin') || req.path.startsWith('/subscription')) processRefillPayments()
  next()
})
const renderSubscriptions = (req, res, form = {}, error = '', status = 200) => page(req, res, "Subscriptions",
  ui.subscriptions(list().filter(isRecurring), subscriptionRows.all(req.user?.id ?? null, req.sid), form, req.query.status, error,
    req.user, accountLoginURL(subscriptionPath(form.slug || '')),
    wallet(req)), status)
app.get('/subscription', (req, res) => {
  const previous = req.user && latestOrder(req.user.id)
  return renderSubscriptions(req, res, { name: req.user?.name, phone: previous?.phone, address: previous?.address, slug: str(req.query.product, 80) })
})
const validRefillPhone = phone => /^(?:\+84|0)\d{9}$/.test(phone.replace(/[ .-]/g, ''))
const refillDayMs = 86400000
app.post('/subscription/demo-card', (req, res) => {
  if (!req.user) return res.redirect(303, accountLoginURL('/subscription'))
  const card = str(req.body?.card, 40)
  const user = req.user.id
  if (!Object.hasOwn(ui.demoCardTypes, card)) return res.sendStatus(400)
  const find = db.prepare('SELECT selected FROM refill_demo_wallet WHERE user_id=? AND card_id=?')
  const status = result => req.get('accept') === 'application/json'
    ? res.json({ cards: wallet(req) }) : res.redirect(303, '/account/settings?saved=' + result + '#the-mau')
  if (req.body?.action === 'select') {
    const selected = transaction(() => {
      if (!find.get(user, card)) return false
      db.prepare('UPDATE refill_demo_wallet SET selected=0 WHERE user_id=? AND selected=1').run(user)
      db.prepare('UPDATE refill_demo_wallet SET selected=1 WHERE user_id=? AND card_id=?').run(user, card)
      return true
    })
    return selected ? status('card-selected') : missing(req, res)
  }
  if (req.body?.action === 'remove') {
    transaction(() => {
      const saved = find.get(user, card)
      if (!saved) return
      db.prepare('DELETE FROM refill_demo_wallet WHERE user_id=? AND card_id=?').run(user, card)
      if (saved.selected) db.prepare('UPDATE refill_demo_wallet SET selected=1 WHERE rowid=(SELECT MIN(rowid) FROM refill_demo_wallet WHERE user_id=?)').run(user)
    })
    return status('card-removed')
  }
  if (req.body?.action !== 'add') return res.sendStatus(400)
  const last4 = str(req.body?.last4, 4)
  if (!/^\d{4}$/.test(last4)) return res.sendStatus(400)
  const keyFile = resolve(data, 'demo-card-key')
  try { writeFileSync(keyFile, randomBytes(32), { flag: 'wx', mode: 0o600 }) }
  catch (error) { if (error.code !== 'EEXIST') throw error }
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', readFileSync(keyFile), iv)
  cipher.setAAD(Buffer.from(String(req.user.id)))
  const token = Buffer.concat([cipher.update(randomBytes(32)), cipher.final()])
  const encrypted = Buffer.concat([iv, cipher.getAuthTag(), token]).toString('base64url')
  transaction(() => {
    const first = !db.prepare('SELECT 1 FROM refill_demo_wallet WHERE user_id=?').get(user)
    db.prepare('INSERT INTO refill_demo_wallet(user_id,card_id,token,selected,last4) VALUES (?,?,?,?,?) ON CONFLICT(user_id,card_id) DO UPDATE SET token=excluded.token,last4=excluded.last4')
      .run(user, card, encrypted, Number(first), last4)
  })
  return status('card-added')
})
app.post('/subscription', (req, res) => {
  const form = fields(req.body || {}, 'slug name phone interval policy address', 351)
  if (!req.user) return res.redirect(303, accountLoginURL(subscriptionPath(form.slug)))
  const pay = ['cod','card'].includes(str(req.body?.payment_method) || 'cod') ? payment(req, req.body) : null
  if (!pay) return renderSubscriptions(req, res, form, "Please select a valid payment method and card.", 400)
  if (!form.name || form.name.length > 120 || form.phone.length > 20 || !validRefillPhone(form.phone) || !form.address || form.address.length > 350 ||
    !(int(form.interval, 365) >= 1) || form.policy !== 'yes') {
    return renderSubscriptions(req, res, form, "Please check your name, phone number, delivery address, period and confirm registration conditions.", 400)
  }
  const result = transaction(() => {
    if (!isRecurring(product(form.slug))) return "Choose a product that has a recurring delivery option."
    const existing = db.prepare("SELECT code FROM subscriptions WHERE user_id=? AND slug=? AND status='requested'").get(req.user.id, form.slug)
    if (existing) return "You already have a subscription for this product. See the list below for management."
    const code = 'SUB-' + randomBytes(6).toString('hex').toUpperCase()
    const interval = Number(form.interval)
    db.prepare("INSERT INTO subscriptions(code,sid,slug,name,email,interval_days,user_id,address,phone,next_at) VALUES (?,?,?,?,'',?,?,?,?,?)")
      .run(code, req.sid, form.slug, form.name, interval, req.user.id, form.address, form.phone, Date.now() + interval * refillDayMs)
    db.prepare('UPDATE subscriptions SET payment_method=?,payment_status=? WHERE code=?').run(pay.payment_method, pay.payment_status, code)
    return ''
  })
  if (result) return renderSubscriptions(req, res, form, result, 400)
  return res.redirect(303, '/subscription?status=created#dang-ky-cua-ban')
})
app.post('/subscription/skip', (req, res) => {
  if (!req.user) return res.redirect(303, accountLoginURL('/subscription'))
  const code = str(req.body?.code, 80)
  const expected = int(req.body?.next_at, Number.MAX_SAFE_INTEGER)
  if (expected === null) return res.sendStatus(400)
  const updated = db.prepare(`UPDATE subscriptions SET
    skipped_at=?,skipped_delivery_at=next_at,
    payment_status=CASE WHEN payment_method='card' THEN 'pending' ELSE payment_status END,
    payment_cycle_at=NULL,
    next_at=MAX(next_at,?)+interval_days*86400000,fulfillment_status='pending'
    WHERE code=? AND user_id=? AND status='requested' AND next_at=? AND fulfillment_status IN ('pending','completed')`)
    .run(Date.now(), Date.now(), code, req.user.id, expected)
  if (!updated.changes) return renderSubscriptions(req, res, {}, 'This delivery has already been updated or completed. Refresh the page to see your current schedule.', 409)
  return res.redirect(303, '/subscription?status=skipped#dang-ky-cua-ban')
})
app.post('/subscription/cancel', (req, res) => {
  if (!req.user) return res.redirect(303, accountLoginURL('/subscription'))
  const updated = db.prepare("DELETE FROM subscriptions WHERE code=? AND user_id=? AND status='requested'")
    .run(str(req.body?.code), req.user.id)
  if (!updated.changes) return missing(req, res)
  return res.redirect(303, '/subscription?status=cancelled#dang-ky-cua-ban')
})
app.post('/subscription/edit', (req, res) => {
  if (!req.user) return res.redirect(303, accountLoginURL('/subscription'))
  const { code, address, interval, phone } = fields(req.body || {}, 'code address interval phone', 351)
  if (!address || address.length > 350 || !(int(interval, 365) >= 1) || phone.length > 20 || !validRefillPhone(phone)) {
    return renderSubscriptions(req, res, {}, "Check phone number, delivery address and period.", 400)
  }
  const days = Number(interval)
  const updated = db.prepare(`UPDATE subscriptions SET address=?,phone=?,
    payment_status=CASE WHEN interval_days<>? AND payment_method='card' THEN 'pending' ELSE payment_status END,
    next_at=CASE WHEN interval_days<>? OR next_at IS NULL THEN ? ELSE next_at END,interval_days=?
    WHERE code=? AND user_id=? AND status='requested'`).run(address, phone, days, days, Date.now() + days * refillDayMs, days, code, req.user.id)
  if (!updated.changes) return missing(req, res)
  return res.redirect(303, '/subscription?status=updated#dang-ky-cua-ban')
})

app.get('/cart', (req, res) => {
  const cart = getCart(req.sid)
  return page(req, res, "Shopping cart", ui.cart(cart, totals(cart)))
})
app.post('/cart', (req, res) => {
  const { slug, action } = fields(req.body || {}, 'slug action')
  const quantity = int(req.body?.quantity, 99)
  let p
  const error = transaction(() => {
    p = product(slug)
    const previous = db.prepare('SELECT quantity FROM carts WHERE sid=? AND slug=?').get(req.sid, slug)
    const next = action === 'add' ? (previous?.quantity || 0) + quantity : quantity
    if (!['add','set','remove'].includes(action)) return "Invalid operation."
    if (action === 'remove' || (action === 'set' && quantity === 0)) {
      db.prepare('DELETE FROM carts WHERE sid=? AND slug=?').run(req.sid, slug)
    } else if (quantity === null || quantity < 1 || !p || next > p.stock || next > 99) {
      return "Quantity exceeds inventory or product has been discontinued."
    } else {
      db.prepare('INSERT INTO carts VALUES (?,?,?) ON CONFLICT(sid,slug) DO UPDATE SET quantity=excluded.quantity').run(req.sid, slug, next)
    }
    return ''
  })
  if (req.get('accept') === 'application/json') return res.status(error ? 400 : 200).json({ error, count: count(req.sid), name: p?.name })
  if (!error) return res.redirect(303, '/cart')
  const cart = getCart(req.sid)
  return page(req, res, "Shopping cart", ui.cart(cart, totals(cart), error), 400)
})
app.get('/checkout', (req, res) => {
  const cart = getCart(req.sid)
  if (!cart.length || !cart.every(available)) return res.redirect('/cart')
  const previous = req.user && latestOrder(req.user.id)
  const form = { name: previous?.name || req.user?.name, phone: previous?.phone, address: previous?.address }
  return page(req, res, "Order", ui.checkout(cart, totals(cart), form, '', req.user, wallet(req)))
})
app.post('/checkout', (req, res) => {
  const form = fields(req.body || {}, 'name phone address note policy', 1000)
  const pay = payment(req, req.body)
  const valid = pay && form.name && form.name.length <= 120 && /^\+?[\d .()-]{8,20}$/.test(form.phone) &&
    form.phone.replace(/\D/g, '').length >= 8 && form.address && form.address.length <= 350 && form.policy === 'yes'
  const result = transaction(() => {
    const cart = getCart(req.sid)
    if (!cart.length || !cart.every(available)) return {}
    const summary = totals(cart)
    if (!valid) return { cart, summary }
    const code = 'PB-' + randomBytes(6).toString('hex').toUpperCase()
    const { name, phone, address, note } = form
    const items = cart.map(({ slug, name, price, quantity }) => ({ slug, name, price, quantity }))
    db.prepare('INSERT INTO orders(code,sid,document,user_id) VALUES (?,?,?,?)')
      .run(code, req.sid, JSON.stringify({ name, phone, address, note, ...summary, items, ...pay }), req.user?.id ?? null)
    const reserve = db.prepare('UPDATE catalog SET stock=stock-? WHERE slug=? AND stock>=?')
    for (const item of cart) {
      if (!reserve.run(item.quantity, item.slug, item.quantity).changes) throw new Error('Stock changed during checkout')
    }
    db.prepare('DELETE FROM carts WHERE sid=?').run(req.sid)
    return { code }
  })
  if (result.code) return res.redirect(303, '/order/' + result.code)
  if (!result.cart) return res.redirect(303, '/cart')
  return page(req, res, "Order", ui.checkout(result.cart, result.summary, form, "Please check the information and confirm you have read the policy.", req.user, wallet(req)), 400)
})
const readOrder = ({ code, document, status, created }) => ({ ...JSON.parse(document), code, status, created })
const lookupAttempts = new Map()
const normalizePhone = value => {
  const digits = String(value || '').replace(/[\s().+-]/g, '')
  return /^84\d{9}$/.test(digits) ? '0' + digits.slice(2) : digits
}
app.get('/track-order', (req, res) => {
  res.set('Cache-Control', 'no-store')
  return page(req, res, 'Track your order', ui.trackOrder())
})
app.post('/track-order', (req, res) => {
  res.set('Cache-Control', 'no-store')
  const now = Date.now()
  for (const [key, value] of lookupAttempts) if (value.until <= now) lookupAttempts.delete(key)
  const attempt = lookupAttempts.get(req.ip) || { count: 0, until: now + 600000 }
  if (attempt.count >= 15) return page(req, res, 'Track your order', ui.trackOrder({}, null, 'Too many attempts. Please try again in 10 minutes.'), 429)
  if (lookupAttempts.size >= 5000 && !lookupAttempts.has(req.ip)) return res.sendStatus(429)
  lookupAttempts.set(req.ip, { ...attempt, count: attempt.count + 1 })
  const form = fields(req.body || {}, 'code phone', 80)
  form.code = form.code.toUpperCase()
  const phone = normalizePhone(form.phone)
  const row = /^PB-[A-F0-9]{12}$/.test(form.code) && /^\d{9,15}$/.test(phone)
    ? db.prepare('SELECT * FROM orders WHERE code=?').get(form.code) : null
  const order = row ? readOrder(row) : null
  if (!order || !equal(normalizePhone(order.phone), phone)) return page(req, res, 'Track your order', ui.trackOrder(form, null, 'No matching order found. Check the order code and phone number.'))
  return page(req, res, 'Track your order', ui.trackOrder(form, order))
})
app.get('/order/:code/payment-qr', async (req, res) => {
  const row = db.prepare('SELECT * FROM orders WHERE code=? AND (user_id=? OR (user_id IS NULL AND sid=?))')
    .get(req.params.code, req.user?.id ?? null, req.sid)
  if (!row) return missing(req, res)
  const order = readOrder(row)
  if (order.payment_method !== 'bank' || order.payment_status === 'paid') return res.sendStatus(404)
  const field = (id, value) => id + String(Buffer.byteLength(value)).padStart(2, '0') + value
  const recipient = field('00', '970407') + field('01', '19040109946012')
  const merchant = field('00', 'A000000727') + field('01', recipient) + field('02', 'QRIBFTTA')
  const payload = field('00', '01') + field('01', '12') + field('38', merchant) + field('53', '704') +
    field('54', String(order.total)) + field('58', 'VN') + field('62', field('08', order.code)) + '6304'
  let crc = 0xffff
  for (const byte of Buffer.from(payload)) {
    crc ^= byte << 8
    for (let bit = 0; bit < 8; bit++) crc = ((crc << 1) ^ ((crc & 0x8000) ? 0x1021 : 0)) & 0xffff
  }
  const image = await QRCode.toBuffer(payload + crc.toString(16).toUpperCase().padStart(4, '0'), { width: 480, margin: 4, errorCorrectionLevel: 'M' })
  res.set('Content-Disposition', (req.query.download === '1' ? 'attachment' : 'inline') + '; filename="' + order.code + '-payment.png"')
  return res.type('png').send(image)
})
app.get('/order/:code', (req, res) => {
  const row = db.prepare('SELECT * FROM orders WHERE code=? AND (user_id=? OR (user_id IS NULL AND sid=?))')
    .get(req.params.code, req.user?.id ?? null, req.sid)
  return row ? page(req, res, "Application received", ui.order(readOrder(row), req.user)) : missing(req, res)
})
accounts.mount(app, { page, ui, readOrder })

const digest = value => createHmac('sha256', secret).update(value).digest('hex')
const equal = (a, b) => timingSafeEqual(Buffer.from(digest(a), 'hex'), Buffer.from(digest(b), 'hex'))
const authenticated = req => {
  const [expires, token] = req.adminToken.split('.')
  return !!token && /^\d+$/.test(expires) && Number(expires) > Date.now() && equal(token, digest(expires))
}
const guard = (req, res, next) => authenticated(req) ? next() : res.redirect(303, '/admin/login')
app.get('/admin/login', (req, res) => authenticated(req) ? res.redirect('/admin') : page(req, res, "Login admin", ui.login()))
const loginAttempts = new Map()
app.post('/admin/login', (req, res) => {
  const now = Date.now()
  for (const [ip, attempt] of loginAttempts) if (attempt.until <= now) loginAttempts.delete(ip)
  const attempt = loginAttempts.get(req.ip) || { count: 0, until: now + 600000 }
  if (attempt.count >= 12) return page(req, res, "Login admin", ui.login("Please try again after 10 minutes."), 429)
  if (!equal(str(req.body?.password, 300), password)) {
    loginAttempts.set(req.ip, { ...attempt, count: attempt.count + 1 })
    return page(req, res, "Login admin", ui.login("Password is not correct."), 401)
  }
  loginAttempts.delete(req.ip)
  const expires = String(now + 8 * 3600000)
  res.cookie('paw_admin', expires + '.' + digest(expires), { httpOnly: true, sameSite: 'strict', secure: req.secureCookie, maxAge: 8 * 3600000 })
  return res.redirect(303, '/admin')
})
app.post('/admin/logout', (req, res) => {
  res.clearCookie('paw_admin', { httpOnly: true, sameSite: 'strict', secure: req.secureCookie })
  return res.redirect(303, '/admin/login')
})
const receiveImage = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 25, fieldSize: 64000 } }).single('imageFile')
const imageUpload = (req, res, next) => receiveImage(req, res, error => {
  const file = req.file
  if (error) return page(req, res, "Photo is not valid", ui.notFound("Unable to load photo. Select a JPG, PNG or WebP image up to 5 MB and try again."), 400)
  if (file) {
    const b = file.buffer
    const extension = b.length >= 3 && b[0] === 255 && b[1] === 216 && b[2] === 255 ? 'jpg'
      : b.length >= 8 && b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'png'
      : b.length >= 12 && b.toString('ascii',0,4) === 'RIFF' && b.toString('ascii',8,12) === 'WEBP' ? 'webp' : ''
    if (!extension || !['image/jpeg','image/png','image/webp'].includes(file.mimetype)) return page(req, res, "Photo is not valid", ui.notFound("Only JPG, PNG or WebP images up to 5 MB are accepted."), 400)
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
  reports: req => ui.adminReports(managementReport(db.prepare('SELECT * FROM orders').all().map(readOrder), req.query)),
  products: req => {
    const filters = fields(req.query, 'q group', 100)
    const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')
    const products = allProducts().filter(p => (!filters.group || groupOf(p) === filters.group) &&
      normalize(p.name + ' ' + p.slug).includes(normalize(filters.q)))
    return ui.adminProducts(products, filters)
  },
  guides: () => ui.adminGuides(allGuides()),
  orders: req => {
    const query = str(req.query.q, 80).toUpperCase()
    const status = Object.hasOwn(ui.orderStates, req.query.status || '') ? req.query.status : ''
    const rows = db.prepare("SELECT * FROM orders WHERE instr(upper(code),?)>0 ORDER BY created DESC,rowid DESC").all(query)
    const counts = Object.fromEntries(Object.keys(ui.orderStates).map(state => [state, 0]))
    for (const row of rows) if (Object.hasOwn(counts, row.status)) counts[row.status]++
    return ui.adminOrders(rows.filter(row => !status || row.status === status).map(readOrder),
      db.prepare('SELECT * FROM messages ORDER BY id DESC').all(), query, status, { ...counts, all: rows.length })
  },
  refills: () => ui.adminRefills(db.prepare(`SELECT s.code,s.name,s.phone,s.address,s.interval_days,s.status,s.next_at,s.payment_method,s.payment_status,s.fulfillment_status,s.skipped_at,s.skipped_delivery_at, json_extract(c.document,'$.name') AS product_name, json_extract(c.document,'$.species') AS species
    FROM subscriptions s JOIN catalog c USING(slug) ORDER BY s.created DESC,s.rowid DESC`).all())
}
const admin = (req, res, tab, error = '', status = 200) => page(req, res, ui.adminTitles[tab],
  ui.adminShell(tab, adminTabs[tab](req), req.query.saved === '1', error), status)
app.get('/admin', guard, (_req, res) => res.redirect('/admin/products'))
for (const tab of Object.keys(adminTabs)) app.get('/admin/' + tab, guard, (req, res) => admin(req, res, tab))
const editProduct = (req, res, product, editing, error = '', status = 200) => page(req, res,
  editing ? "Repair products" : "Add products", ui.adminShell('products', ui.adminEditProduct(product, editing), false, error), status)
app.get('/admin/products/new', guard, (req, res) => editProduct(req, res, {}, false))
app.post('/admin/refills/delivery', guard, (req, res) => {
  const { code, fulfillment_status } = fields(req.body || {}, 'code fulfillment_status', 80)
  const expected = int(req.body?.next_at, Number.MAX_SAFE_INTEGER)
  if (!['pending','shipping','completed'].includes(fulfillment_status) || expected === null) return res.sendStatus(400)
  const result = transaction(() => {
    const row = db.prepare("SELECT * FROM subscriptions WHERE code=? AND status='requested'").get(code)
    if (!row || row.next_at !== expected) return false
    if (fulfillment_status === 'completed' && row.fulfillment_status !== 'completed') {
      db.prepare(`UPDATE subscriptions SET fulfillment_status='completed',next_at=?,payment_cycle_at=NULL,
        payment_status=CASE WHEN payment_method='card' THEN 'pending' ELSE payment_status END,
        skipped_at=NULL,skipped_delivery_at=NULL WHERE code=?`).run(Date.now() + row.interval_days * 86400000, code)
    } else {
      db.prepare('UPDATE subscriptions SET fulfillment_status=? WHERE code=?').run(fulfillment_status, code)
    }
    return true
  })
  if (!result) return res.status(409).send('This refill has changed. Refresh the page before updating it.')
  return res.redirect(303, '/admin/refills?saved=1')
})
app.post('/admin/payment', guard, (req, res) => {
  const { type, code, state } = fields(req.body || {}, 'type code state')
  if (!['paid','pending'].includes(state)) return res.sendStatus(400)
  let updated
  if (type === 'order') updated = db.prepare("UPDATE orders SET document=json_set(document,'$.payment_status',?) WHERE code=?").run(state, code)
  else return res.sendStatus(400)
  if (!updated.changes) return missing(req, res)
  return res.redirect(303, type === 'order' ? '/admin/orders?saved=1' : '/admin/refills?saved=1')
})
app.get('/admin/guides/new', guard, (req, res) => page(req, res, "Add articles",
  ui.adminShell('guides', ui.adminNewGuide(), false, '')))
app.get('/admin/products/edit/:slug', guard, (req, res) => {
  const product = storedProduct(req.params.slug)
  return product ? editProduct(req, res, product, true) : missing(req, res)
})
app.post('/admin/products', guard, imageUpload, (req, res) => {
  const b = req.body || {}
  const p = fields(b, 'slug name species kind group need stage image badge description usage caution', 2000)
  const previous = storedProduct(p.slug)
  p.image = previous?.image || ''
  const detailFields = ['detail_description', 'detail_ingredients', 'detail_care', 'detail_highlights', 'detail_benefits']
  if (detailFields.some(key => Object.hasOwn(b, key))) {
    const description = str(b.detail_description, 4000)
    const care = str(b.detail_care, 4000)
    const ingredients = str(b.detail_ingredients, 4000).split(/\r?\n/).map(value => value.trim()).filter(Boolean)
    const highlights = str(b.detail_highlights, 4000).split(/\r?\n/).map(value => value.trim()).filter(Boolean)
    const benefits = str(b.detail_benefits, 4000).split(/\r?\n/).map(value => value.trim()).filter(Boolean)
    if (description || care || ingredients.length || highlights.length || benefits.length) p.details = { description, care, ingredients, highlights, benefits }
  } else if (previous?.details) {
    p.details = previous.details
  }
  const price = int(b.price, 100000000), stock = int(b.stock, 100000)
  const items = str(b.items, 16000).split(/\r?\n/).map(line => line.split('|').map(part => part.trim())).filter(parts => parts.some(Boolean))
  const related = [...new Set(str(b.related, 2000).split(',').map(value => value.trim()).filter(Boolean))]
  if (!validSlug(p.slug) || !p.name || !['all','dog','cat'].includes(p.species) || !['box','item','refill'].includes(p.kind) ||
    !Object.hasOwn(catalogGroups, p.group) || !Object.hasOwn(foodStages, p.stage) || ((p.group === 'food' || p.need === 'combo') && !p.stage) ||
    !Object.hasOwn(needs, p.need) || (!req.file && !validImage(p.image)) || !p.description || !p.usage || !p.caution || price === null || stock === null ||
    !items.length || items.some(parts => parts.length !== 4 || parts.some(part => !part)) ||
    related.some(slug => slug === p.slug || !db.prepare('SELECT slug FROM catalog WHERE slug=?').get(slug))) {
    return editProduct(req, res, { ...p, price: b.price, stock: b.stock, items, related, active: b.active === 'yes', recurring: b.recurring === 'yes' },
      Boolean(previous), "Check the group, usage period for food, JPG/PNG/WebP image, related code and four columns for each item.", 400)
  }
  if (req.file) p.image = storeImage(req.file, 'products/' + p.group)
  saveProduct({ ...p, price, stock, items, related, active: b.active === 'yes', recurring: b.recurring === 'yes',
    legacy: previous?.legacy === true, extraImage: previous?.extraImage })
  return res.redirect(303, '/admin/products?saved=1')
})
app.post('/admin/guides', guard, imageUpload, (req, res) => {
  const b = req.body || {}
  const g = { ...fields(b, 'slug title tag image summary', 600), content: str(b.content, 16000) }
  const previous = db.prepare('SELECT document FROM guides WHERE slug=?').get(g.slug)
  g.image = previous ? JSON.parse(previous.document).image : ''
  if (!validSlug(g.slug) || Object.entries(g).some(([key,value]) => key !== 'image' && !value) || (!req.file && !validImage(g.image))) return admin(req, res, 'guides', "Check the article content and JPG/PNG/WebP image (required when adding a new one).", 400)
  if (req.file) g.image = storeImage(req.file, 'guides')
  saveGuide({ ...g, active: b.active === 'yes' })
  return res.redirect(303, '/admin/guides?saved=1')
})
app.post('/admin/orders', guard, (req, res) => {
  const b = fields(req.body || {}, 'code status')
  if (!Object.hasOwn(ui.orderStates, b.status) || !db.prepare('UPDATE orders SET status=? WHERE code=?').run(b.status, b.code).changes) {
    return admin(req, res, 'orders', "Application not found or status not valid.", 400)
  }
  return res.redirect(303, '/admin/orders?saved=1')
})
app.use((req, res) => missing(req, res))
app.use((error, req, res, next) => {
  console.error(error)
  if (res.headersSent) return next(error)
  return page(req, res, "An error occurred", ui.notFound("The page encountered a problem. Please try again."), error.status || 500)
})
app.listen(port, host, () => {
  console.log('Paw&Box: http://' + host + ':' + port)
  if (!process.env.ADMIN_PASSWORD) console.log('Admin password file: ' + passFile)
})
