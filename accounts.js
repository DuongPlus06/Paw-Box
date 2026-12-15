import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { OAuth2Client } from 'google-auth-library'

const randomToken = () => randomBytes(32).toString('base64url')
const hash = value => createHash('sha256').update(value).digest('hex')
const derive = promisify(scrypt)
const digestPassword = (password, salt) => derive(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
const emailValue = value => typeof value === 'string' ? value.trim().toLowerCase().slice(0, 201) : ''
export const validEmail = email => email.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
const value = (input, length = 120) => typeof input === 'string' ? input.trim().slice(0, length) : ''
const sessionAge = 30 * 86400000
const cookieOptions = req => ({ httpOnly: true, sameSite: 'lax', secure: req.secureCookie, path: '/' })

export const accountLoginURL = target => '/account/login?' + new URLSearchParams({ next: target })
function returnTo(target) {
  if (target === '/checkout' || target === '/account/settings') return target
  if (typeof target === 'string' && /^\/subscription(?:\?product=[a-z0-9-]+)?$/.test(target)) return target
  return '/account'
}

export function migrateAccounts(db) {
  if (!db.prepare("INSERT OR IGNORE INTO metadata VALUES ('accounts-1')").run().changes) return
  db.exec(`
    CREATE TABLE accounts (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE, salt TEXT, password_hash TEXT
    );
    CREATE TABLE account_identities (
      provider TEXT NOT NULL, subject TEXT NOT NULL, user_id INTEGER NOT NULL REFERENCES accounts(id),
      PRIMARY KEY(provider,subject)
    );
    CREATE TABLE account_sessions (
      token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL
    );
    CREATE TABLE account_oauth (
      state_hash TEXT PRIMARY KEY, provider TEXT NOT NULL, sid TEXT NOT NULL, user_id INTEGER REFERENCES accounts(id),
      verifier TEXT NOT NULL, target TEXT NOT NULL, expires INTEGER NOT NULL
    );
    ALTER TABLE orders ADD COLUMN user_id INTEGER REFERENCES accounts(id);
    ALTER TABLE subscriptions ADD COLUMN user_id INTEGER REFERENCES accounts(id);
    ALTER TABLE subscriptions ADD COLUMN address TEXT NOT NULL DEFAULT '';
    CREATE INDEX orders_account ON orders(user_id);
    CREATE INDEX subscriptions_account ON subscriptions(user_id,slug);
  `)
}

export function createAccounts(db, transaction, publicOrigin) {
  const google = new OAuth2Client(process.env.GOOGLE_CLIENT_ID)
  const graph = 'https://graph.facebook.com/v26.0'
  const config = {
    google: { label: 'Google', id: process.env.GOOGLE_CLIENT_ID, secret: process.env.GOOGLE_CLIENT_SECRET },
    facebook: { label: 'Facebook', id: process.env.FACEBOOK_APP_ID, secret: process.env.FACEBOOK_APP_SECRET }
  }
  const validOrigin = publicOrigin.startsWith('https://') || /^http:\/\/(localhost|127\.0\.0\.1)(?::\d+)?$/.test(publicOrigin)
  const enabled = name => validOrigin && Object.hasOwn(config, name) && Boolean(config[name].id && config[name].secret)
  const providers = Object.entries(config).filter(([key]) => enabled(key)).map(([key, { label }]) => ({ key, label }))
  const attempts = new Map()
  const limit = (key, max = 12) => {
    const now = Date.now()
    for (const [id, attempt] of attempts) if (attempt.until <= now) attempts.delete(id)
    const attempt = attempts.get(key) || { n: 0, until: now + 15 * 60000 }
    if (attempt.n >= max) return false
    attempts.set(key, { ...attempt, n: attempt.n + 1 })
    return true
  }
  const session = db.prepare(`SELECT a.id,a.name,a.email FROM account_sessions s JOIN accounts a ON a.id=s.user_id
    WHERE s.token_hash=? AND s.expires>?`)
  const accountByEmail = db.prepare('SELECT * FROM accounts WHERE email=?')
  const identity = db.prepare(`SELECT a.id FROM account_identities i JOIN accounts a ON a.id=i.user_id
    WHERE i.provider=? AND i.subject=?`)
  const identities = db.prepare('SELECT DISTINCT provider FROM account_identities WHERE user_id=?')
  const insertAccount = db.prepare('INSERT INTO accounts(name,email,salt,password_hash) VALUES (?,?,?,?)')
  const dropSession = db.prepare('DELETE FROM account_sessions WHERE token_hash=?')
  const setCartCookie = (req, res, sid) => res.cookie('paw_cart', sid, { ...cookieOptions(req), maxAge: sessionAge })

  const signIn = (req, res, userId) => {
    const token = randomToken()
    const sid = randomBytes(24).toString('hex')
    transaction(() => {
      db.prepare('DELETE FROM account_sessions WHERE expires<=?').run(Date.now())
      db.prepare('INSERT INTO account_sessions VALUES (?,?,?)').run(hash(token), userId, Date.now() + sessionAge)
      db.prepare('UPDATE orders SET user_id=? WHERE sid=? AND user_id IS NULL').run(userId, req.sid)
      db.prepare('UPDATE subscriptions SET user_id=? WHERE sid=? AND user_id IS NULL').run(userId, req.sid)
      db.prepare('UPDATE carts SET sid=? WHERE sid=?').run(sid, req.sid)
    })
    setCartCookie(req, res, sid)
    res.cookie('paw_account', token, { ...cookieOptions(req), maxAge: sessionAge })
  }

  async function profile(provider, code, verifier, redirectUri) {
    const credentials = config[provider]
    const params = new URLSearchParams({
      code, client_id: credentials.id, client_secret: credentials.secret, redirect_uri: redirectUri
    })
    const json = async (url, options = {}) => {
      const response = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(12000) })
      if (!response.ok) throw new Error('OAuth request failed')
      return response.json()
    }
    if (provider === 'google') {
      params.set('code_verifier', verifier)
      params.set('grant_type', 'authorization_code')
      const response = await json('https://oauth2.googleapis.com/token', { method: 'POST', body: params })
      const ticket = await google.verifyIdToken({ idToken: response.id_token, audience: credentials.id })
      const user = ticket.getPayload()
      return { subject: user?.sub, name: user?.name, email: user?.email_verified ? user.email : '' }
    }
    const token = (await json(graph + '/oauth/access_token?' + params)).access_token
    if (typeof token !== 'string' || !token) throw new Error('Missing social login token')
    const inspection = await json(graph + '/debug_token?' + new URLSearchParams({
      input_token: token, access_token: credentials.id + '|' + credentials.secret
    }))
    const details = inspection.data
    if (!details?.is_valid || String(details.app_id) !== credentials.id || !details.user_id) throw new Error('Inactive social login token')
    const proof = createHmac('sha256', credentials.secret).update(token).digest('hex')
    const user = await json(graph + '/me?' + new URLSearchParams({ fields: 'id,name,email', appsecret_proof: proof }),
      { headers: { Authorization: 'Bearer ' + token } })
    if (String(user.id) !== String(details.user_id)) throw new Error('Foreign social login identity')
    return { subject: user.id, name: user.name, email: user.email }
  }

  function mount(app, { page, ui, readOrder }) {
    const authPage = (req, res, mode, form = {}, message = '', status = 200) =>
      page(req, res, mode === 'register' ? "Create an account" : "Sign in", ui.accountAuth(mode, form, message, providers), status)
    const errorMessages = {
      oauth: "Connection not completed. Please try again or log in with email.",
      duplicate: "This email already has an account. Please log in and link in your account page.",
      linked: "This social media account is linked to another Paw&Box account."
    }
    const routeAuth = mode => (req, res) => {
      if (req.user) return res.redirect(returnTo(req.query.next))
      return authPage(req, res, mode, { next: returnTo(req.query.next) },
        Object.hasOwn(errorMessages, req.query.error) ? errorMessages[req.query.error] : '')
    }
    app.get('/account/login', routeAuth('login'))
    app.get('/account/register', routeAuth('register'))
    app.post('/account/register', async (req, res) => {
      if (req.user) return res.redirect(303, '/account')
      const b = req.body || {}
      const form = { name: value(b.name, 121), email: emailValue(b.email), next: returnTo(b.next) }
      const password = typeof b.password === 'string' ? b.password : ''
      if (!limit('register:' + req.ip)) return authPage(req, res, 'register', form, "Try again after 15 minutes.", 429)
      if (!form.name || form.name.length > 120 || !validEmail(form.email) || password.length < 10 || password.length > 128) {
        return authPage(req, res, 'register', form, "Enter your name, valid email, and password between 10 and 128 characters.", 400)
      }
      const salt = randomBytes(24).toString('hex')
      const calculated = await digestPassword(password, salt)
      const result = transaction(() => {
        if (accountByEmail.get(form.email)) return null
        return insertAccount.run(form.name, form.email, salt, calculated.toString('hex')).lastInsertRowid
      })
      if (!result) return authPage(req, res, 'register', form, "This email is already in use. Please log in to continue.", 409)
      signIn(req, res, result)
      return res.redirect(303, form.next)
    })
    app.post('/account/login', async (req, res) => {
      if (req.user) return res.redirect(303, '/account')
      const b = req.body || {}
      const form = { email: emailValue(b.email), next: returnTo(b.next) }
      const password = typeof b.password === 'string' ? b.password : ''
      const limitKey = 'login:' + req.ip
      if (!limit(limitKey)) return authPage(req, res, 'login', form, "Try again after 15 minutes.", 429)
      const account = validEmail(form.email) ? accountByEmail.get(form.email) : undefined
      if (password.length >= 10 && password.length <= 128) {
        const calculated = await digestPassword(password, account?.salt || '0'.repeat(48))
        if (account?.password_hash && timingSafeEqual(calculated, Buffer.from(account.password_hash, 'hex'))) {
          attempts.delete(limitKey)
          signIn(req, res, account.id)
          return res.redirect(303, form.next)
        }
      }
      return authPage(req, res, 'login', form, "Email or password is incorrect.", 401)
    })
    app.post('/account/logout', (req, res) => {
      if (req.accountToken) dropSession.run(hash(req.accountToken))
      res.clearCookie('paw_account', cookieOptions(req))
      if (req.user) setCartCookie(req, res, randomBytes(24).toString('hex'))
      return res.redirect(303, '/account/login')
    })
    app.get('/account', (req, res) => {
      if (!req.user) return res.redirect(accountLoginURL('/account'))
      const orders = db.prepare('SELECT * FROM orders WHERE user_id=? ORDER BY created DESC,rowid DESC').all(req.user.id).map(readOrder)
      const connected = new Set(identities.all(req.user.id).map(row => row.provider))
      const error = Object.hasOwn(errorMessages, req.query.error) ? errorMessages[req.query.error] : ''
      return page(req, res, "Your account", ui.account(req.user, orders, providers, connected, error, req.query.linked === '1'))
    })
    const settings = (req, res, error = '', status = 200) => {
      const account = db.prepare('SELECT name,password_hash FROM accounts WHERE id=?').get(req.user.id)
      const cards = db.prepare('SELECT card_id,selected,last4 FROM refill_demo_wallet WHERE user_id=? ORDER BY rowid').all(req.user.id)
      return page(req, res, "Account settings", ui.accountSettings(account.name, Boolean(account.password_hash), req.query.saved, error, cards), status)
    }
    app.get('/account/settings', (req, res) => req.user ? settings(req, res) : res.redirect(accountLoginURL('/account/settings')))
    app.post('/account/settings/name', (req, res) => {
      if (!req.user) return res.redirect(303, accountLoginURL('/account/settings'))
      const name = value(req.body?.name, 121)
      if (!name || name.length > 120) return settings(req, res, "Enter a name from 1 to 120 characters.", 400)
      db.prepare('UPDATE accounts SET name=? WHERE id=?').run(name, req.user.id)
      return res.redirect(303, '/account/settings?saved=name')
    })
    app.post('/account/settings/password', async (req, res) => {
      if (!req.user) return res.redirect(303, accountLoginURL('/account/settings'))
      const { current, password, confirmation } = req.body || {}
      if (typeof current !== 'string' || current.length > 128 || typeof password !== 'string' ||
          password.length < 10 || password.length > 128 || password !== confirmation || current === password) {
        return settings(req, res, "The new password must be different from the current password, be between 10 and 128 characters long, and match the confirmation part.", 400)
      }
      if (!limit('password:' + req.user.id)) return settings(req, res, "Try again after 15 minutes.", 429)
      const account = db.prepare('SELECT salt,password_hash FROM accounts WHERE id=?').get(req.user.id)
      if (!account.password_hash) return settings(req, res, "Manage your passwords at Google or Facebook.", 400)
      const previous = await digestPassword(current, account.salt)
      if (!timingSafeEqual(previous, Buffer.from(account.password_hash, 'hex'))) {
        return settings(req, res, "The current password is not correct.", 400)
      }
      const salt = randomBytes(24).toString('hex')
      const next = (await digestPassword(password, salt)).toString('hex')
      const updated = transaction(() => {
        if (!session.get(hash(req.accountToken), Date.now())) return false
        const result = db.prepare('UPDATE accounts SET salt=?,password_hash=? WHERE id=? AND password_hash=?')
          .run(salt, next, req.user.id, account.password_hash)
        if (result.changes) db.prepare('DELETE FROM account_sessions WHERE user_id=? AND token_hash<>?')
          .run(req.user.id, hash(req.accountToken))
        return Boolean(result.changes)
      })
      if (!updated) return settings(req, res, "Login session or password has changed. Please log in again.", 409)
      attempts.delete('password:' + req.user.id)
      return res.redirect(303, '/account/settings?saved=password')
    })

    const callbackUri = provider => publicOrigin + '/auth/' + provider + '/callback'
    const begin = link => (req, res) => {
      res.set('Referrer-Policy', 'no-referrer')
      const provider = req.params.provider
      if (link && !req.user) return res.redirect(303, '/account/login')
      if (!link && req.user) return res.redirect('/account')
      if (!enabled(provider) || !limit('oauth:' + req.ip, 20)) return res.redirect(link ? '/account?error=oauth' : '/account/login?error=oauth')
      const state = randomToken()
      const verifier = randomToken()
      const params = new URLSearchParams({
        client_id: config[provider].id, redirect_uri: callbackUri(provider), response_type: 'code', state,
        scope: provider === 'google' ? 'openid email profile' : 'email'
      })
      if (provider === 'google') {
        params.set('code_challenge', createHash('sha256').update(verifier).digest('base64url'))
        params.set('code_challenge_method', 'S256')
      }
      db.prepare('DELETE FROM account_oauth WHERE expires<=?').run(Date.now())
      db.prepare('INSERT INTO account_oauth VALUES (?,?,?,?,?,?,?)').run(hash(state), provider, req.sid, link ? req.user.id : null,
        verifier, returnTo(req.query.next), Date.now() + 10 * 60000)
      const url = provider === 'google' ? 'https://accounts.google.com/o/oauth2/v2/auth' : 'https://www.facebook.com/v26.0/dialog/oauth'
      return res.redirect(303, url + '?' + params)
    }
    app.get('/auth/:provider', begin(false))
    app.post('/account/connect/:provider', begin(true))
    app.get('/auth/:provider/callback', async (req, res) => {
      res.set('Referrer-Policy', 'no-referrer')
      const provider = req.params.provider
      let target = '/account'
      const error = code => res.redirect(303, req.user ? '/account?error=' + code : '/account/login?' +
        new URLSearchParams({ error: code, next: target }))
      const state = value(req.query.state, 80)
      if (!enabled(provider) || !/^[\w-]{43}$/.test(state)) return error('oauth')
      const ticket = db.prepare(`DELETE FROM account_oauth WHERE state_hash=? AND provider=? AND sid=? AND expires>?
        RETURNING user_id,verifier,target`).get(hash(state), provider, req.sid, Date.now())
      target = returnTo(ticket?.target)
      const code = value(req.query.code, 4096)
      if (!ticket || ticket.user_id !== (req.user?.id ?? null) || !code) return error('oauth')
      let user
      try { user = await profile(provider, code, ticket.verifier, callbackUri(provider)) }
      catch { return error('oauth') }
      const subject = value(user.subject, 255)
      if (!subject) return error('oauth')
      const result = transaction(() => {
        const existing = identity.get(provider, subject)
        if (ticket.user_id) {
          if (existing && existing.id !== ticket.user_id) return { error: 'linked' }
          if (!existing) db.prepare('INSERT INTO account_identities VALUES (?,?,?)').run(provider, subject, ticket.user_id)
          return { linked: true }
        }
        if (existing) return { id: existing.id }
        const email = emailValue(user.email)
        if (validEmail(email) && accountByEmail.get(email)) return { error: 'duplicate' }
        const id = insertAccount.run(value(user.name) || config[provider].label, validEmail(email) ? email : null, null, null).lastInsertRowid
        db.prepare('INSERT INTO account_identities VALUES (?,?,?)').run(provider, subject, id)
        return { id }
      })
      if (result.error) return error(result.error)
      if (result.linked) return res.redirect(303, '/account?linked=1')
      signIn(req, res, result.id)
      return res.redirect(303, ticket.target)
    })
  }

  return {
    mount,
    identify(req, cookies) {
      const token = cookies.paw_account || ''
      if (!/^[\w-]{43}$/.test(token)) return
      req.accountToken = token
      req.user = session.get(hash(token), Date.now())
    }
  }
}
