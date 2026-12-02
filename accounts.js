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
  const session = async (token_hash, now) => {
    const record = await db.find('account_sessions', { token_hash, expires: { $gt: now } })
    if (!record) return null
    const account = await db.find('accounts', { id: record.user_id })
    return account && { id: account.id, name: account.name, email: account.email }
  }
  const accountByEmail = email => db.find('accounts', { email })
  const identity = (provider, subject) => db.find('account_identities', { provider, subject })
  const insertAccount = async (name, email, salt, password_hash) => {
    const id = randomToken()
    await db.insert('accounts', { id, name, email, salt, password_hash })
    return id
  }
  const setCartCookie = (req, res, sid) => res.cookie('paw_cart', sid, { ...cookieOptions(req), maxAge: sessionAge })

  const signIn = async (req, res, userId) => {
    const token = randomToken()
    const sid = randomBytes(24).toString('hex')
    await transaction(async () => {
      await db.remove('account_sessions', { expires: { $lte: Date.now() } })
      await db.insert('account_sessions', { token_hash: hash(token), user_id: userId, expires: Date.now() + sessionAge })
      await db.updateMany('orders', { sid: req.sid, user_id: null }, { $set: { user_id: userId } })
      await db.updateMany('subscriptions', { sid: req.sid, user_id: null }, { $set: { user_id: userId } })
      await db.updateMany('carts', { sid: req.sid }, { $set: { sid } })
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
      page(req, res, mode === 'register' ? 'Tạo tài khoản' : 'Đăng nhập', ui.accountAuth(mode, form, message, providers), status)
    const errorMessages = {
      oauth: 'Kết nối chưa hoàn tất. Vui lòng thử lại hoặc đăng nhập bằng email.',
      duplicate: 'Email này đã có tài khoản. Hãy đăng nhập rồi liên kết trong trang tài khoản.',
      linked: 'Tài khoản mạng xã hội này đã liên kết với một tài khoản Paw&Box khác.'
    }
    const routeAuth = mode => async (req, res) => {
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
      if (!limit('register:' + req.ip)) return authPage(req, res, 'register', form, 'Hãy thử lại sau 15 phút.', 429)
      if (!form.name || form.name.length > 120 || !validEmail(form.email) || password.length < 10 || password.length > 128) {
        return authPage(req, res, 'register', form, 'Nhập tên, email hợp lệ và mật khẩu từ 10 đến 128 ký tự.', 400)
      }
      const salt = randomBytes(24).toString('hex')
      const calculated = await digestPassword(password, salt)
      const result = await transaction(async () => {
        if (await accountByEmail(form.email)) return null
        return await insertAccount(form.name, form.email, salt, calculated.toString('hex'))
      })
      if (!result) return authPage(req, res, 'register', form, 'Email này đã được sử dụng. Hãy đăng nhập để tiếp tục.', 409)
      await signIn(req, res, result)
      return res.redirect(303, form.next)
    })
    app.post('/account/login', async (req, res) => {
      if (req.user) return res.redirect(303, '/account')
      const b = req.body || {}
      const form = { email: emailValue(b.email), next: returnTo(b.next) }
      const password = typeof b.password === 'string' ? b.password : ''
      const limitKey = 'login:' + req.ip
      if (!limit(limitKey)) return authPage(req, res, 'login', form, 'Hãy thử lại sau 15 phút.', 429)
      const account = validEmail(form.email) ? await accountByEmail(form.email) : undefined
      if (password.length >= 10 && password.length <= 128) {
        const calculated = await digestPassword(password, account?.salt || '0'.repeat(48))
        if (account?.password_hash && timingSafeEqual(calculated, Buffer.from(account.password_hash, 'hex'))) {
          attempts.delete(limitKey)
          await signIn(req, res, account.id)
          return res.redirect(303, form.next)
        }
      }
      return authPage(req, res, 'login', form, 'Email hoặc mật khẩu chưa đúng.', 401)
    })
    app.post('/account/logout', async (req, res) => {
      if (req.accountToken) await db.remove('account_sessions', { token_hash: hash(req.accountToken) })
      res.clearCookie('paw_account', cookieOptions(req))
      if (req.user) setCartCookie(req, res, randomBytes(24).toString('hex'))
      return res.redirect(303, '/account/login')
    })
    app.get('/account', async (req, res) => {
      if (!req.user) return res.redirect(accountLoginURL('/account'))
      const orders = (await db.all('orders', { user_id: req.user.id }, { created: -1, sequence: -1, _id: -1 })).map(readOrder)
      const connected = new Set((await db.all('account_identities', { user_id: req.user.id })).map(row => row.provider))
      const error = Object.hasOwn(errorMessages, req.query.error) ? errorMessages[req.query.error] : ''
      return page(req, res, 'Tài khoản của bạn', ui.account(req.user, orders, providers, connected, error, req.query.linked === '1'))
    })
    const settings = async (req, res, error = '', status = 200) => {
      const account = await db.find('accounts', { id: req.user.id })
      const cards = await db.all('refill_demo_wallet', { user_id: req.user.id })
      return page(req, res, 'Cài đặt tài khoản', ui.accountSettings(account.name, Boolean(account.password_hash), req.query.saved, error, cards), status)
    }
    app.get('/account/settings', async (req, res) => req.user ? settings(req, res) : res.redirect(accountLoginURL('/account/settings')))
    app.post('/account/settings/name', async (req, res) => {
      if (!req.user) return res.redirect(303, accountLoginURL('/account/settings'))
      const name = value(req.body?.name, 121)
      if (!name || name.length > 120) return settings(req, res, 'Nhập tên từ 1 đến 120 ký tự.', 400)
      await db.update('accounts', { id: req.user.id }, { $set: { name } })
      return res.redirect(303, '/account/settings?saved=name')
    })
    app.post('/account/settings/password', async (req, res) => {
      if (!req.user) return res.redirect(303, accountLoginURL('/account/settings'))
      const { current, password, confirmation } = req.body || {}
      if (typeof current !== 'string' || current.length > 128 || typeof password !== 'string' ||
          password.length < 10 || password.length > 128 || password !== confirmation || current === password) {
        return settings(req, res, 'Mật khẩu mới phải khác mật khẩu hiện tại, dài từ 10 đến 128 ký tự và khớp phần xác nhận.', 400)
      }
      if (!limit('password:' + req.user.id)) return settings(req, res, 'Hãy thử lại sau 15 phút.', 429)
      const account = await db.find('accounts', { id: req.user.id })
      if (!account.password_hash) return settings(req, res, 'Hãy quản lý mật khẩu tại Google hoặc Facebook.', 400)
      const previous = await digestPassword(current, account.salt)
      if (!timingSafeEqual(previous, Buffer.from(account.password_hash, 'hex'))) {
        return settings(req, res, 'Mật khẩu hiện tại chưa đúng.', 400)
      }
      const salt = randomBytes(24).toString('hex')
      const next = (await digestPassword(password, salt)).toString('hex')
      const updated = await transaction(async () => {
        if (!await session(hash(req.accountToken), Date.now())) return false
        const result = await db.update('accounts', { id: req.user.id, password_hash: account.password_hash }, { $set: { salt, password_hash: next } })
        if (result.modifiedCount) await db.remove('account_sessions', { user_id: req.user.id, token_hash: { $ne: hash(req.accountToken) } })
        return Boolean(result.modifiedCount)
      })
      if (!updated) return settings(req, res, 'Phiên đăng nhập hoặc mật khẩu đã thay đổi. Vui lòng đăng nhập lại.', 409)
      attempts.delete('password:' + req.user.id)
      return res.redirect(303, '/account/settings?saved=password')
    })

    const callbackUri = provider => publicOrigin + '/auth/' + provider + '/callback'
    const begin = link => async (req, res) => {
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
      await db.remove('account_oauth', { expires: { $lte: Date.now() } })
      await db.insert('account_oauth', { state_hash: hash(state), provider, sid: req.sid, user_id: link ? req.user.id : null,
        verifier, target: returnTo(req.query.next), expires: Date.now() + 10 * 60000 })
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
      const ticket = await db.take('account_oauth', { state_hash: hash(state), provider, sid: req.sid, expires: { $gt: Date.now() } })
      target = returnTo(ticket?.target)
      const code = value(req.query.code, 4096)
      if (!ticket || ticket.user_id !== (req.user?.id ?? null) || !code) return error('oauth')
      let user
      try { user = await profile(provider, code, ticket.verifier, callbackUri(provider)) }
      catch { return error('oauth') }
      const subject = value(user.subject, 255)
      if (!subject) return error('oauth')
      const result = await transaction(async () => {
        const existing = await identity(provider, subject)
        if (ticket.user_id) {
          if (existing && existing.user_id !== ticket.user_id) return { error: 'linked' }
          if (!existing) await db.insert('account_identities', { provider, subject, user_id: ticket.user_id })
          return { linked: true }
        }
        if (existing) return { id: existing.user_id }
        const email = emailValue(user.email)
        if (validEmail(email) && await accountByEmail(email)) return { error: 'duplicate' }
        const id = await insertAccount(value(user.name) || config[provider].label, validEmail(email) ? email : null, null, null)
        await db.insert('account_identities', { provider, subject, user_id: id })
        return { id }
      })
      if (result.error) return error(result.error)
      if (result.linked) return res.redirect(303, '/account?linked=1')
      await signIn(req, res, result.id)
      return res.redirect(303, ticket.target)
    })
  }

  return {
    mount,
    async identify(req, cookies) {
      const token = cookies.paw_account || ''
      if (!/^[\w-]{43}$/.test(token)) return
      req.accountToken = token
      req.user = await session(hash(token), Date.now())
    }
  }
}
