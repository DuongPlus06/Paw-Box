import { needs, speciesNames, catalogGroups, foodStages, groupOf, intervals, isRecurring } from './catalog.js'
import { christmas } from './campaigns.js'

const e = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
const money = value => new Intl.NumberFormat('vi-VN').format(value) + ' ₫'
function adminPayment(type, row) {
 return `<form method="post" action="/admin/payment" class="order-status"><input type="hidden" name="type" value="${type}"><input type="hidden" name="code" value="${e(row.code)}">${select('state','Thanh toán',{ pending: 'Chờ thanh toán', paid: 'Đã thanh toán' },row.payment_status || 'pending')}<button class="button outline">Lưu thanh toán</button></form>`
}
const displayPrice = p => `<span class="price-pair"><strong>${money(p.price)}</strong>${p.originalPrice ? `<del>${money(p.originalPrice)}</del>` : ''}</span>`
const kinds = { box: 'Các bộ box', item: 'Mua lẻ', refill: 'Refill' }
const groupDetails = {
  food: ['box', 'Hộp khởi đầu, bữa ăn hằng ngày và đồ ăn thưởng.'],
  supplies: ['leaf', 'Đồ chơi, bát ăn và dụng cụ chăm sóc cơ bản.'],
  flexible: ['tag', 'Combo bữa ăn và đồ chơi, gói refill và giao định kỳ.']
}
const art = {
  paw: '<ellipse cx="5.5" cy="9" rx="1.8" ry="2.4" transform="rotate(-26 5.5 9)"/><ellipse cx="10" cy="5.6" rx="1.8" ry="2.5" transform="rotate(-10 10 5.6)"/><ellipse cx="15" cy="5.9" rx="1.8" ry="2.5" transform="rotate(12 15 5.9)"/><ellipse cx="19.5" cy="9.6" rx="1.8" ry="2.4" transform="rotate(24 19.5 9.6)"/><path d="M6.4 17.2c0-2.3 1.7-2.6 2.9-4.5.8-1.3 1.8-1.9 3.1-1.9s2.3.6 3.1 1.9c1.2 1.9 2.9 2.2 2.9 4.5a3 3 0 0 1-3.4 3c-.8-.1-1.7-.6-2.6-.6s-1.8.5-2.6.6a3 3 0 0 1-3.4-3Z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  zoom: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4.5 4.5M8 10.5h5m-2.5-2.5v5"/>',
  bag: '<path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',
  user: '<circle cx="12" cy="8" r="3.4"/><path d="M5 20v-1a7 7 0 0 1 14 0v1"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  spark: '<path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/>',
  shield: '<path d="M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10Z"/><path d="m9 12 2 2 4-4"/>',
  box: '<path d="m12 3 9 4.5v9L12 21l-9-4.5v-9L12 3Z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9M7.5 5.3l9 4.5"/>',
  tag: '<path d="M13 3h7v7L10 20l-7-7L13 3Z"/><path d="M16.5 7h.01"/>',
  leaf: '<path d="M20 4C10 4 4 7 5 14s12 8 15-10ZM4 20l9-9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  faq: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1.2-1.5 2m0 3h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  qr: '<path d="M3 3h6v6H3zm12 0h6v6h-6zM3 15h6v6H3zm12 0h2v2h-2zm4 4h2v2h-2zm-4 2h1m5-6v1"/>'
}
const icon = (name, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name === 'paw' ? 'currentColor' : 'none'}" stroke="${name === 'paw' ? 'none' : 'currentColor'}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art[name]}</svg>`
const logo = `<a class="brand" href="/" aria-label="Paw&Box, Trang chủ"><span class="brand-mark">${icon('paw', 23)}</span><span>Paw<span class="amp">&amp;</span>Box<span class="brand-dot">.</span></span></a>`
const button = (href, label, style = 'primary', glyph = 'arrow') => `<a class="button ${style}" href="${e(href)}">${e(label)}${glyph ? icon(glyph, 18) : ''}</a>`
const paths = [['/', 'Trang chủ'], ['/shop', 'Cửa hàng'], ['/find-your-box', 'Tìm box phù hợp'], ['/guides', 'Cẩm nang'], ['/about', 'Về chúng mình']]
const current = (path, href) => path === href || (href !== '/' && path.startsWith(href + '/'))
const nav = path => paths.map(([href, label]) => `<a ${current(path, href) ? 'aria-current="page"' : ''} href="${href}">${label}</a>`).join('')
function footer() {
  return `<footer class="footer"><div class="wrap footer-grid"><div>${logo}<p>Những món đồ nhỏ cho cuộc sống<br>cùng thú cưng thêm dễ dàng.</p></div><div><h2>Khám phá</h2><a href="/shop">Cửa hàng</a><a href="/starter-box">Starter Food Box</a><a href="/subscription">Giao định kỳ</a><a href="/find-your-box">Tìm box phù hợp</a><a href="/guides">Cẩm nang</a></div><div><h2>Hỗ trợ</h2><a href="/about#lien-he">Liên hệ</a><a href="/policies#van-chuyen">Giao hàng</a><a href="/policies#doi-tra">Đổi trả</a><a href="/policies#rieng-tu">Quyền riêng tư</a></div><div><h2>Paw&amp;Box</h2><a href="/about">Về chúng mình</a><a href="/admin">Quản trị cửa hàng</a></div></div><div class="wrap footer-bottom"><span>© Paw&amp;Box</span><span>Chăm bé mỗi ngày ${icon('paw', 15)}</span></div></footer>`
}
export function layout(title, main, path, count, user) {
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f9f8f1"><meta name="description" content="Paw&Box có hộp đồ ăn, đồ chơi, vật phẩm và refill dành cho chó và mèo."><title>${title ? e(title) + ' · ' : ''}Paw&amp;Box</title><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/style.css?v=15"><script src="/app.js?v=12" defer></script></head><body><a class="skip" href="#main">Đến nội dung chính</a><div class="announcement">${icon('box', 15)} Hộp đồ ăn và phụ kiện cho chó mèo</div>
  <header class="header"><div class="wrap header-row"><button type="button" class="icon-button menu-toggle" aria-expanded="false" aria-controls="main-nav" aria-label="Mở menu">${icon('menu')}</button>${logo}<nav id="main-nav" class="nav" aria-label="Điều hướng chính">${nav(path)}</nav><div class="header-actions"><a href="/shop#tim-kiem" class="icon-button search-link" aria-label="Tìm sản phẩm">${icon('search')}</a><a href="${user ? '/account' : '/account/login'}" class="icon-button account-link${user ? ' signed-in' : ''}" aria-label="${user ? 'Tài khoản của bạn' : 'Đăng nhập'}">${icon('user')}</a><a href="/cart" class="icon-button cart-link" aria-label="Giỏ hàng">${icon('bag')}<span data-cart-count>${count}</span></a></div></div></header>
  <main id="main">${main}</main>${footer()}${path === '/checkout' || path === '/subscription' ? demoCardDialog() : ''}<div id="toast" class="toast" role="status" aria-live="polite"></div></body></html>`
}
const kicker = label => `<span class="kicker">${icon('paw', 16)}${e(label)}</span>`
const heading = (section, title, sub = '') => `<div class="page-heading">${section ? kicker(section) : ''}<h1>${e(title)}</h1>${sub ? `<p>${e(sub)}</p>` : ''}</div>`
const crumb = (label, href = '/shop') => `<p class="crumb"><a href="/">Trang chủ</a>${icon('chevron', 13)}<a href="${href}">${label}</a></p>`
const photo = (p, cls = '', eager = false) => `<img class="${cls}" src="${e(p.image)}" alt="${e(p.species ? p.name + ' · ' + speciesNames[p.species] : p.name || p.title)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
const productPhoto = p => `<figure><a class="photo-link" href="${e(p.image)}" data-photo-zoom aria-haspopup="dialog" aria-label="Phóng to ảnh ${e(p.name)}">${photo(p,'detail-photo',true)}<span>${icon('zoom',18)} Phóng to</span></a><figcaption>Ảnh minh họa sản phẩm</figcaption>
  <dialog class="photo-dialog" aria-label="Ảnh sản phẩm ${e(p.name)}"><div class="photo-dialog-body"><header><strong>${e(p.name)} · ${e(speciesNames[p.species])}</strong><form method="dialog"><button class="icon-button" aria-label="Đóng ảnh">×</button></form></header>${photo(p)}</div></dialog>
  ${p.extraImage ? `<a href="${e(p.extraImage)}">Xem ảnh cận cảnh</a>` : ''}</figure>`
const add = (p, compact = false) => p.stock > 0 ? `<form action="/cart" method="post" data-add class="add-form"><input type="hidden" name="action" value="add"><input type="hidden" name="slug" value="${e(p.slug)}"><input type="hidden" name="quantity" value="1"><button class="${compact ? 'quick-add' : 'button primary'}" aria-label="Thêm ${e(p.name)} vào giỏ">${compact ? icon('plus', 21) : icon('bag', 20) + 'Thêm vào giỏ hàng'}</button></form>` : `<span class="sold-out">Hết hàng</span>`
const foodHighlights = {
  starter: ['Dành cho bé đã cai sữa', 'Kèm thẻ hướng dẫn đọc nhãn'],
  daily: ['Gói riêng để dễ chia khẩu phần', 'Có refill cùng dòng'],
  treats: ['Dùng trong các buổi tập hoặc chơi', 'Đóng gói riêng để mở từng gói'],
  refill: ['Gói bổ sung cùng dòng Daily Balance', 'Đóng kín từng gói']
}
const productHighlights = {
  'meal-play-combo-cho': ['Bữa ăn và trò kéo nhẹ', 'Kèm dây thừng cotton thắt nút'],
  'meal-play-combo-meo': ['Bữa ăn và đồ chơi tương tác', 'Kèm cần trêu, tấm cào và cỏ mèo'],
  'day-hemp-cho': ['Sợi gai dầu bện', 'Thắt nút để chơi kéo nhẹ'],
  'bong-cao-su-cho': ['Bề mặt nhám dễ cầm', 'Dùng cho trò ném và nhặt bóng'],
  'bo-choi-meo': ['Bộ ba món chơi và cào móng', 'Tấm carton sóng dùng riêng được'],
  'bat-an-cham': ['Gốm tráng men', 'Rãnh chia thức ăn thành cụm nhỏ'],
  'khan-lau': ['Sợi microfiber', 'Vừa tay để lau chân và thấm ẩm'],
  'day-cotton': ['Cotton bện thắt nút', 'Dùng cho trò kéo nhẹ'],
  'refill-xit-be-mat': ['Dung dịch làm sạch bề mặt', 'Nạp vào chai xịt cùng dòng'],
  'hat-le-cho': ['Hạt cho chó trưởng thành', 'Túi lớn có khóa kéo'],
  'hat-le-meo': ['Hạt cho mèo trưởng thành', 'Túi lớn có khóa kéo'],
  'snack-le-cho': ['Bánh thưởng mua lẻ', 'Gói nhỏ tiện mang khi đi dạo'],
  'snack-le-meo': ['Snack thưởng mua lẻ', 'Gói nhỏ để thử trước khi mua hộp'],
  'luoc-chai-long-tu-don': ['Đầu chải bằng thép không gỉ', 'Nút đẩy giúp gỡ lông mắc'],
  'kem-cat-mong': ['Lưỡi thép không gỉ', 'Quai cầm bọc mềm'],
  'tui-ve-sinh-cuon': ['Đường xé từng túi', 'Dùng riêng hoặc lắp vào hộp đựng'],
  'binh-nuoc-di-dao': ['Máng uống gập gọn', 'Kèm dây đeo khi đi dạo']
}
function card(p) {
  const summary = p.items[0]?.[1]
  const animal = speciesNames[p.species]
  const stage = p.stage === 'young' ? animal + ' con' : p.stage === 'adult' ? animal + ' trưởng thành' : ''
  const highlights = (Object.hasOwn(productHighlights, p.slug) && productHighlights[p.slug]) ||
    (p.stage && p.kind !== 'item' && foodHighlights[p.kind === 'refill' ? 'refill' : p.need]) || p.items.slice(0, 2).map(([name]) => name)
  const featureId = 'diem-noi-bat-' + p.slug
  const label = p.name + ' · ' + animal
  return `<article class="card product-card"><div class="card-media">
    <a href="/shop/${e(p.slug)}" aria-label="Xem ${e(label)}">${photo(p)}</a>
    ${p.badge ? `<span class="product-badge ${e(p.need)}">${e(p.badge)}</span>` : ''}
    ${p.discountPercent ? `<span class="sale-badge" aria-label="Giảm ${p.discountPercent}%">−${p.discountPercent}%</span>` : ''}
    <div class="card-features" id="${e(featureId)}"><strong>Điểm nổi bật</strong><ul>${highlights.map(text => `<li>${icon('check',15)}<span>${e(text)}</span></li>`).join('')}</ul></div>
    <button type="button" class="feature-toggle" aria-label="Điểm nổi bật của ${e(label)}" aria-controls="${e(featureId)}" aria-expanded="false" hidden>${icon('info',20)}</button>
    </div><div class="card-body"><span class="card-meta">${e(animal)} · ${e(needs[p.need])}</span>
    <h3><a href="/shop/${e(p.slug)}">${e(p.name)}</a></h3><p>${e(p.description)}</p>
    <ul class="card-specs" aria-label="Quy cách">${[summary, stage || (p.items.length > 1 ? p.items.length + ' món' : '')].filter(Boolean).map(text => `<li>${e(text)}</li>`).join('')}</ul>
    <div class="card-bottom">${displayPrice(p)}${add(p, true)}</div></div></article>`
}
const grid = ps => `<div class="product-grid">${ps.map(card).join('')}</div>`
const readTime = content => Math.max(1, Math.ceil((content.match(/[\p{L}\p{N}]+/gu)?.length || 0) / 220)) + ' phút đọc'
const guideMeta = g => `<p class="guide-meta"><span>${e(g.tag)}</span><span>${readTime(g.content)}</span></p>`
const articleCard = g => `<article class="card guide-card"><a class="card-media" href="/guides/${e(g.slug)}" aria-label="Đọc ${e(g.title)}">${photo(g)}</a><div class="card-body">${guideMeta(g)}<h3><a href="/guides/${e(g.slug)}">${e(g.title)}</a></h3><p>${e(g.summary)}</p></div></article>`
const sectionHeader = (label,title,desc, href, link) => `<div class="section-head"><div>${kicker(label)}<h2>${title}</h2><p>${desc}</p></div>${button(href,link,'outline')}</div>`
const values = [
  ['shield', 'Chọn theo từng bé', 'Theo loài và nhu cầu'],
  ['box', 'Tiện lợi mỗi ngày', 'Gom sẵn đồ dùng theo bộ'],
  ['tag', 'Vừa túi tiền', 'Giá từng món rõ ràng'],
  ['leaf', 'Minh bạch thành phần', 'Biết rõ có gì trong mỗi box']
]
const promotions = [
  ['/images/products/food/combo-dog-v2.jpg', 'Ưu đãi combo', 'Meal & Play Combo Box', 'Bữa ăn và đồ chơi trong cùng một hộp.', '/shop/meal-play-combo-cho'],
  ['/images/products/food/starter-cat-v2.jpg', 'Khám phá bộ sưu tập', 'Đón bé về nhà', 'Tìm phiên bản Starter Food Box cho chó hoặc mèo con.', '/starter-box'],
  ['/images/products/food/daily-dog-v2.jpg', 'Sản phẩm nổi bật', 'Daily Balance Meal Box', 'Hộp bữa ăn chia gói dành cho chó trưởng thành.', '/shop/daily-balance-meal-box-cho'],
  ['/images/products/supplies/travel-water-bottle.jpg', 'Phụ kiện đi dạo', 'Mang nước theo cho bé', 'Bình nước 350 ml với máng uống gập gọn.', '/shop/binh-nuoc-di-dao']
]
function heroPromotions(christmasState) {
  const banners = christmasState ? [['/images/banners/christmas-campaign.jpg', 'Giáng sinh Paw&Box', 'Giảm ' + christmas.discount + '% Meal & Play', christmas.dates, christmas.path], ...promotions] : promotions
  return `<section class="hero-media hero-promotions" aria-label="Chương trình nổi bật" data-promotions>
    ${banners.map(([image,label,title,description,href], index) => `<a class="promotion-slide${href === christmas.path ? ' christmas-slide' : ''}" href="${href}" ${index ? 'inert' : 'data-active'}>
      <img src="${image}" alt="" ${index ? '' : 'fetchpriority="high"'}><div class="promotion-copy"><span>${e(label)}</span><h2>${e(title)}</h2><p>${e(description)}</p><strong>Xem chi tiết ${icon('arrow',16)}</strong></div></a>`).join('')}
    <div class="promotion-controls" hidden aria-label="Điều khiển banner">
      <button type="button" data-prev aria-label="Ảnh trước">‹</button>
      ${banners.map(([, , title], index) => `<button type="button" class="promotion-dot" data-slide="${index}" aria-label="Xem banner ${e(title)}" aria-pressed="${index === 0}"></button>`).join('')}
      <button type="button" data-next aria-label="Ảnh tiếp theo">›</button>
      <button type="button" data-pause aria-label="Tạm dừng tự động trượt">Ⅱ</button>
    </div></section>`
}
export function christmasPage(products, state) {
  const message = state === 'active' ? 'Giảm ' + christmas.discount + '% cho cả hai phiên bản Meal & Play Combo Box. Giá ưu đãi được áp dụng tự động trong giỏ hàng.' :
    state === 'upcoming' ? 'Chương trình sẽ mở vào ngày 29/11/2026.' : 'Chương trình đã kết thúc. Bạn vẫn có thể xem các combo đang bán.'
  return `<div class="wrap inner"><section class="hero campaign christmas-event"><div class="hero-copy">
    ${kicker(christmas.dates)}<h1>Giáng sinh Paw&amp;Box</h1><p>${e(message)}</p>
    <div class="hero-actions">${button('#combo-giang-sinh','Xem combo')}</div></div><div class="hero-media"><img src="/images/banners/christmas-campaign.jpg" alt="Hộp Paw&Box bên cành thông và quả châu Giáng sinh" fetchpriority="high"></div></section>
    <section class="section" id="combo-giang-sinh"><h2>Meal &amp; Play Combo Box</h2>
    <p>Áp dụng cho combo chó và mèo từ ${christmas.dates}, theo giờ Việt Nam.</p>
    ${products.length ? grid(products) : empty('Hiện chưa có combo','Xem những sản phẩm đang có tại cửa hàng.','/shop','Vào cửa hàng')}</section></div>`
}
export function home(picks, retail, articles, christmasState) {
  return `<div class="wrap"><section class="hero"><div class="hero-copy">${kicker('Bữa ngon và đồ dùng cho bé')}<h1>Chăm bé dễ hơn,<br><em>thương bé nhiều hơn.</em></h1><p>Hộp đồ ăn, đồ chơi và vật phẩm cho chó mèo. Chọn theo loài, độ tuổi và thói quen của bé.</p><div class="hero-actions">${button('/shop','Khám phá cửa hàng')}${button('/find-your-box','Tìm box cho bé','outline','spark')}</div></div>${heroPromotions(christmasState)}</section>
  <section class="values" aria-label="Giá trị Paw&Box">${values.map(([glyph,title,sub]) => `<div class="value"><span class="value-icon">${icon(glyph, 24)}</span><div><strong>${title}</strong><span>${sub}</span></div></div>`).join('')}</section>
  ${picks.length ? `<section class="section home-food">${sectionHeader('Bộ sưu tập Paw&Box','Đồ ăn cho chó và mèo','Hộp khởi đầu, bữa ăn hằng ngày, món thưởng và gói refill.','/shop?group=food','Xem tất cả hộp đồ ăn')}
    ${Object.entries({ dog: 'Đồ ăn cho chó', cat: 'Đồ ăn cho mèo', all: 'Đồ ăn cho chó và mèo' }).map(([species, title]) => {
      const products = picks.filter(p => p.species === species)
      return products.length ? `<section class="home-food-group ${species}" aria-label="${title}"><h3>${title}</h3>${grid(products)}</section>` : ''
    }).join('')}
  </section>` : ''}
  ${retail.length ? `<section class="section retail-food">${sectionHeader('Mua lẻ','Chọn từng gói thức ăn','Hạt túi 400 g và đồ thưởng 25 g cho chó hoặc mèo.','/shop?group=food&kind=item','Xem đồ ăn bán lẻ')}${grid(retail)}</section>` : ''}
  <section class="section"><h2>Khám phá theo nhóm</h2><div class="category-grid">${Object.entries(catalogGroups).map(([key, label]) => {
    const [glyph, description] = groupDetails[key]
    return `<a class="category-card" href="/shop?group=${key}"><span class="value-icon">${icon(glyph,22)}</span><div><h3>${e(label)}</h3><p>${e(description)}</p></div>${icon('arrow',18)}</a>`
  }).join('')}</div></section>
  <section class="match-banner"><div>${kicker('Giao định kỳ')}<h2>Chọn nhịp giao cho bữa của bé</h2><p>Chọn hộp bữa ăn hoặc refill theo chu kỳ 2 hoặc 4 tuần.</p></div>${button('/subscription','Xem giao định kỳ')}</section>
  ${articles.length ? `<section class="section">${sectionHeader('Cẩm nang','Chăm bé từ những việc nhỏ','Mẹo chăm sóc và dùng đồ cho chó mèo mỗi ngày.','/guides','Xem cẩm nang')}<div class="product-grid">${articles.map(articleCard).join('')}</div></section>` : ''}
  </div>`
}
function select(name, label, options, value, placeholder = '', required = false) {
  return `<label class="field"><span>${e(label)}</span><select name="${name}" ${required ? 'required' : ''}>${placeholder ? `<option value="">${e(placeholder)}</option>` : ''}${Object.entries(options).map(([key, text]) => `<option value="${e(key)}" ${value === key ? 'selected' : ''}>${e(text)}</option>`).join('')}</select></label>`
}
const input = (name, label, value, attr = '') => `<label class="field"><span>${e(label)}</span><input name="${name}" value="${e(value)}" ${attr}></label>`
const textarea = (name, label, value, attr = '') => `<label class="field"><span>${e(label)}</span><textarea name="${name}" ${attr}>${e(value)}</textarea></label>`
const notice = (text, cls = '') => text ? `<p class="notice ${cls}" ${cls === 'error' ? 'role="alert"' : ''}>${e(text)}</p>` : ''
const empty = (title, sub, href, label, glyph = 'box') => `<div class="empty panel"><span class="value-icon">${icon(glyph, 26)}</span><h2>${e(title)}</h2><p>${e(sub)}</p>${button(href, label)}</div>`
const shopURL = (filters) => {
  const query = new URLSearchParams(filters)
  for (const key of [...query.keys()]) if (!query.get(key)) query.delete(key)
  return '/shop' + (query.size ? '?' + query.toString() : '')
}
export function shop(ps, f) {
  const groups = Object.entries(catalogGroups).filter(([key]) => !f.group || key === f.group)
  return `<div class="wrap inner">${heading('Paw&Box', 'Cửa hàng', 'Hộp đồ ăn, vật phẩm cho chó mèo, combo và những món có thể mua bổ sung.')}
  <nav class="shop-tabs" aria-label="Nhóm sản phẩm">${Object.entries({ '': 'Tất cả', ...catalogGroups }).map(([group, label]) => `<a class="chip ${f.group === group ? 'selected' : ''}" href="${e(shopURL({ ...f, group, kind: '', need: '' }))}" ${f.group === group ? 'aria-current="true"' : ''}>${e(label)}</a>`).join('')}</nav>
  <form class="filters panel" action="/shop" id="tim-kiem"><input name="group" type="hidden" value="${e(f.group)}">${input('q','Tìm sản phẩm',f.q,'type="search" placeholder="Tên sản phẩm"')}${select('species','Thú cưng',{ dog:'Chó', cat:'Mèo' },f.species,'Tất cả')}${select('kind','Loại',kinds,f.kind,'Tất cả')}${select('need','Nhu cầu',needs,f.need,'Tất cả')}${select('price','Mức giá',{under:'Dưới 150.000 ₫',over:'Từ 150.000 ₫'},f.price,'Tất cả')}<button class="button primary">${icon('search',18)} Lọc</button></form>
  <div class="results-line"><span>${ps.length} sản phẩm</span>${Object.values(f).some(Boolean) ? '<a href="/shop">Xóa bộ lọc</a>' : ''}</div>
  ${ps.length ? groups.map(([key,label]) => {
    const matches = ps.filter(p => groupOf(p) === key)
    return matches.length ? `<section class="catalog-section"><div class="catalog-heading"><h2>${e(label)}</h2>${key === 'flexible' ? button('/subscription','Giao định kỳ','outline') : ''}</div>${grid(matches)}</section>` : ''
  }).join('') : empty('Chưa tìm thấy sản phẩm','Bạn có thể đổi bộ lọc hoặc thử tên khác.','/shop','Xem toàn bộ cửa hàng','search')}</div>`
}
const itemList = p => `<div class="items-list">${p.items.map(([name,qty,material,usage]) => {
  const label = p.details?.ingredients?.length && /ví dụ minh họa|^xem nhãn sản phẩm\.$/i.test(material) ? '' : material
  return `<div><h3>${e(name)}</h3><span>${e(qty)}${label ? ' · ' + e(label) : ''}</span><p>${e(usage)}</p></div>`
}).join('')}</div>`
function productDetails(p) {
  const details = p.details
  if (!details) return ''
  const { description, care, ingredients } = details
  return `<section class="panel product-details" aria-labelledby="mo-ta-chi-tiet"><h2 id="mo-ta-chi-tiet">Chi tiết sản phẩm</h2>${description ? `<p>${e(description)}</p>` : ''}
    ${ingredients?.length ? `<section class="product-ingredients"><h3>Thành phần dự kiến</h3><ul>${ingredients.map(ingredient => `<li>${e(ingredient)}</li>`).join('')}</ul><p class="ingredient-note">Thông tin chính thức sẽ được công bố trên nhãn sản phẩm.</p></section>` : ''}
    ${care ? `<h3>Hướng dẫn sử dụng và bảo quản</h3><p>${e(care)}</p>` : ''}
  </section>`
}
const relatedGrid = (items, title = 'Mua lẻ và refill tương thích') => items.length ? `<section class="section"><h2>${title}</h2>${grid(items)}</section>` : ''
const recurringLink = p => isRecurring(p) ? `<p class="recurring-link">${button('/subscription?product=' + p.slug,'Chọn giao định kỳ','outline')}</p>` : ''
function comboSaving(p, related) {
  if (p.need !== 'combo' || related.length !== 2 || related.some(item => !item.stock)) return ''
  const itemKeys = items => JSON.stringify(items.map(item => JSON.stringify(item.slice(0,3))).sort())
  if (itemKeys(p.items) !== itemKeys(related.flatMap(item => item.items))) return ''
  const separatePrice = related.reduce((sum, item) => sum + item.price, 0)
  return separatePrice > p.price ? `<p class="combo-saving">Tiết kiệm ${money(separatePrice - p.price)} so với mua lẻ cùng các món (${money(separatePrice)}).</p>` : ''
}
export function product(p, related) {
  return `<div class="wrap inner">${crumb(catalogGroups[groupOf(p)],'/shop?group=' + groupOf(p))}<section class="detail">${productPhoto(p)}<div class="detail-copy">${kicker(speciesNames[p.species] + ' · ' + needs[p.need])}<h1>${e(p.name)}</h1><p>${e(p.description)}</p><div class="detail-price">${displayPrice(p)}</div>${comboSaving(p,related)}<p class="stock">${p.stock ? 'Còn ' + p.stock + ' sản phẩm' : 'Tạm hết hàng'}</p><div class="detail-actions">${add(p)}${button('/product-guide/' + p.slug,'Hướng dẫn','outline','qr')}</div>${recurringLink(p)}</div></section>
  <section class="detail-info"><div class="panel"><h2>${p.kind === 'box' ? 'Trong box có gì?' : 'Thông tin sản phẩm'}</h2>${itemList(p)}</div><div class="panel"><h2>Đối tượng và cách dùng</h2><p>${e(p.usage)}</p><h3>Lưu ý</h3><p>${e(p.caution)}</p><a class="text-link" href="/product-guide/${e(p.slug)}">Đọc hướng dẫn và xem QR ${icon('arrow',17)}</a></div></section>${productDetails(p)}${relatedGrid(related)}</div>`
}
export function productGuide(p, related) {
  return `<div class="wrap inner">${crumb('Cẩm nang','/guides')}${heading('Hướng dẫn sử dụng',p.name,p.description)}<section class="detail-info"><div class="panel"><h2>Thành phần và cách dùng</h2>${itemList(p)}<h3>Lưu ý</h3><p>${e(p.usage)} ${e(p.caution)}</p>${p.active ? button('/shop/' + p.slug,'Xem sản phẩm','outline') : button('/shop','Xem danh mục hiện tại','outline')}</div><aside class="panel qr-panel"><h2>Mã QR hướng dẫn</h2><img src="/qr/${e(p.slug)}" alt="Mã QR mở hướng dẫn ${e(p.name)}" width="180" height="180"><a href="/qr/${e(p.slug)}" download="pawbox-${e(p.slug)}.png">Tải mã QR (PNG)</a></aside></section>${productDetails(p)}${relatedGrid(related,'Mua lại các món tương thích')}<p>${button('/find-your-box','Tìm box cho bé','outline')}</p></div>`
}
export function campaign(ps) {
  return `<div class="wrap inner"><section class="hero campaign"><div class="hero-copy">${kicker('Dành cho người mới nuôi')}<h1>Bữa đầu cùng <em>Starter Food Box.</em></h1><p>Hộp khởi đầu dành cho chó hoặc mèo con đã cai sữa, kèm hướng dẫn chọn thức ăn theo độ tuổi.</p><div class="hero-actions">${button('#phien-ban','Chọn phiên bản')}${button('/find-your-box','Tìm box cho bé','outline','spark')}</div></div><div class="hero-media"><img src="${e(ps[0]?.image || '/images/products/food/starter-dog-v2.jpg')}" alt="Ảnh minh họa Starter Food Box" fetchpriority="high"></div></section>
  <section id="phien-ban" class="section"><h2>Phiên bản dành cho bé</h2><p>Xem thành phần, số lượng và giá theo loài trước khi chọn.</p>${ps.length ? grid(ps) : empty('Starter Food Box tạm hết','Bạn có thể xem các bộ khác trong cửa hàng.','/shop?group=food','Xem hộp đồ ăn')}</section></div>`
}
export const profileOptions = {
  species: { dog: 'Chó', cat: 'Mèo' }, age: { young: 'Dưới 1 tuổi', adult: '1–7 tuổi', senior: 'Trên 7 tuổi' },
  size: { small: 'Nhỏ', medium: 'Vừa', large: 'Lớn' }, need: needs,
  sensitivity: { no: 'Chưa ghi nhận', yes: 'Có nhạy cảm', unsure: 'Chưa rõ' }
}
const profileLabels = { species:'Bé là chó hay mèo?', age:'Bé bao nhiêu tuổi?', size:'Kích thước của bé?', need:'Bạn muốn ưu tiên điều gì?', sensitivity:'Bé có thành phần thức ăn cần tránh?' }
export function find(profile, valid, p) {
  const explanation = p && (p.need === profile.need
    ? 'Box phù hợp với loài và nhu cầu bạn chọn. Hãy xem từng món để kiểm tra độ phù hợp với bé.'
    : 'Đây là một lựa chọn khác theo loài và độ tuổi của bé. Đọc nhãn để kiểm tra thành phần và khẩu phần.')
  const supplies = ['play','feeding','clean'].includes(profile.need)
  const alternatives = shopURL({ group: 'supplies', species: profile.species, need: supplies ? profile.need : '' })
  const noMatch = profile.sensitivity !== 'no' && !supplies
    ? 'Khi bé cần tránh thành phần hoặc bạn chưa rõ bé nhạy cảm với gì, hãy đối chiếu nhãn sản phẩm trước khi chọn thức ăn.'
    : 'Bạn có thể xem vật phẩm theo loài và kiểm tra thông tin từng món.'
  return `<div class="wrap inner">${heading('Find Your Box','Tìm box phù hợp với bé','Trả lời 5 câu hỏi để nhận gợi ý theo loài, độ tuổi, kích thước và nhu cầu.')}<div class="find-grid"><form action="/find-your-box#goi-y" class="panel form-stack">${Object.entries(profileOptions).map(([key,opt]) => select(key,profileLabels[key],opt,profile[key],'Chọn câu trả lời',true)).join('')}<button class="button primary">Xem gợi ý ${icon('spark',19)}</button><a href="/shop">Tự xem cửa hàng ${icon('arrow',16)}</a></form><div id="goi-y" class="result">${valid ? (p ? `<div class="result-card"><h2>Gợi ý cho bé</h2><p>${e(explanation)}</p>${card(p)}</div>` : empty('Chưa có box phù hợp',noMatch,alternatives,'Xem vật phẩm phù hợp')) : `<div class="panel find-prompt"><span class="value-icon">${icon('spark',25)}</span><h2>Gợi ý của bé sẽ hiện ở đây</h2><p>Kết quả dùng để tham khảo khi chọn sản phẩm. Hãy đọc nhãn để kiểm tra thành phần, độ tuổi và khẩu phần.</p></div>`}</div></div></div>`
}
export function guidesPage(gs) {
  const [lead, ...posts] = gs
  return `<div class="wrap inner guide-index">${heading('Paw&Box','Cẩm nang chăm sóc thú cưng','Gợi ý cho từng việc trong ngày, từ chọn thức ăn đến chuẩn bị đồ đi dạo.')}
    ${lead ? `<article class="panel guide-lead"><a class="guide-lead-media" href="/guides/${e(lead.slug)}" aria-label="Đọc ${e(lead.title)}">${photo(lead,'',true)}</a>
    <div class="guide-lead-copy">${guideMeta(lead)}<h2><a href="/guides/${e(lead.slug)}">${e(lead.title)}</a></h2><p>${e(lead.summary)}</p>${button('/guides/' + lead.slug,'Đọc bài viết')}</div></article>
    ${posts.length ? `<section class="guide-more"><h2>Khám phá các bài viết</h2><div class="product-grid">${posts.map(articleCard).join('')}</div></section>` : ''}` : empty('Chưa có bài viết','Bạn có thể xem hướng dẫn trên từng trang sản phẩm.','/shop','Vào cửa hàng')}
  </div>`
}
function guideBlocks(content) {
  const blocks = []
  for (const line of content.split(/\r?\n/).map(line => line.trim()).filter(Boolean)) {
    if (line.startsWith('## ')) {
      blocks.push({ type: 'heading', id: 'phan-' + (blocks.length + 1), text: line.slice(3) })
    } else if (line.startsWith('- ')) {
      const last = blocks.at(-1)
      if (last?.type === 'list') last.items.push(line.slice(2))
      else blocks.push({ type: 'list', items: [line.slice(2)] })
    } else {
      blocks.push({ type: 'paragraph', text: line })
    }
  }
  return blocks
}
export function article(g, related) {
  const blocks = guideBlocks(g.content)
  const sections = blocks.filter(block => block.type === 'heading')
  return `<div class="wrap inner">${crumb('Cẩm nang','/guides')}
    <article class="blog-post"><header class="reading blog-head">${guideMeta(g)}<h1>${e(g.title)}</h1><p>${e(g.summary)}</p></header>
    ${photo(g,'article-photo',true)}
    <div class="reading blog-body">
    ${sections.length > 1 ? `<nav class="blog-toc" aria-label="Mục lục"><strong>Trong bài viết này</strong><ol>${sections.map(section => `<li><a href="#${section.id}">${e(section.text)}</a></li>`).join('')}</ol></nav>` : ''}
    ${blocks.map(block => {
      if (block.type === 'heading') return `<h2 id="${block.id}">${e(block.text)}</h2>`
      if (block.type === 'list') return `<ul>${block.items.map(item => `<li>${e(item)}</li>`).join('')}</ul>`
      return `<p>${e(block.text)}</p>`
    }).join('')}
    </div></article>
    ${related.length ? `<section class="guide-more"><h2>Đọc tiếp</h2><div class="product-grid">${related.map(articleCard).join('')}</div></section>` : ''}
  </div>`
}
export function about(sent, error = '', data = {}) {
  return `<div class="wrap inner">${heading('Về chúng mình','Một góc nhỏ cho người thương bé','Paw&Box giúp bạn chọn hộp đồ ăn, đồ chơi và vật phẩm cho chó mèo.')}<div class="detail-info"><div class="panel"><h2>Câu chuyện Paw&amp;Box</h2><p>Khi mới đón bé, bạn phải cân nhắc nhiều món cùng lúc. Paw&amp;Box gom các món theo nhu cầu và ghi rõ từng món, số lượng, chất liệu và cách dùng.</p><p>Bạn có thể chọn một box, mua lẻ món mình cần, mua refill tương thích hoặc thử đăng ký giao định kỳ.</p>${button('/starter-box','Khám phá Starter Food Box','outline')}</div><form id="lien-he" method="post" action="/contact#lien-he" class="panel form-stack"><h2>Liên hệ</h2><p>Gửi câu hỏi, góp ý hoặc mã đơn qua biểu mẫu này.</p>${notice(sent ? 'Paw&Box đã ghi nhận phản hồi của bạn.' : error, sent ? 'success' : 'error')}${input('name','Tên của bạn',data.name,'required maxlength="120" autocomplete="name"')}${input('email','Email',data.email,'type="email" required maxlength="200" autocomplete="email"')}${textarea('message','Nội dung',data.message,'required maxlength="3000" rows="4"')}<button class="button primary">Gửi phản hồi ${icon('arrow',18)}</button></form></div></div>`
}
export function policies() {
  return `<div class="wrap inner">${heading('Hỗ trợ','Chính sách cửa hàng','Thông tin áp dụng cho bản trải nghiệm Paw&Box.')}<div class="reading policy"><section class="panel" id="van-chuyen"><h2>Giao hàng</h2><p>Phí giao mô phỏng là 30.000 ₫. Đơn từ 350.000 ₫ miễn phí giao. Website ghi đơn vào hệ thống demo để bạn xem lại chi phí và trạng thái.</p></section><section class="panel" id="doi-tra"><h2>Đổi trả</h2><p>Bạn có thể gửi phản hồi kèm mã đơn khi muốn mô phỏng yêu cầu đổi trả. Điều kiện đổi trả cho đơn thực sẽ được công bố khi cửa hàng mở bán.</p><a href="/about#lien-he">Gửi phản hồi</a></section><section class="panel" id="rieng-tu"><h2>Quyền riêng tư</h2><p>Website dùng cookie để duy trì giỏ hàng và phiên đăng nhập. Tài khoản lưu tên và email để nhận diện người dùng. Nếu dùng Google hoặc Facebook, website lưu mã định danh để nhận diện tài khoản được liên kết. Tên, số điện thoại, địa chỉ và ghi chú đặt hàng được lưu trong SQLite để hiển thị đơn cho khách và người quản trị. Biểu mẫu phản hồi lưu tên, email và nội dung. Đăng ký giao định kỳ lưu tên, số điện thoại, sản phẩm, địa chỉ và chu kỳ giao. Bạn có thể sửa hoặc hủy đăng ký trong tài khoản. Hãy dùng dữ liệu mẫu khi trải nghiệm.</p><a href="/about#lien-he">Liên hệ về dữ liệu đã gửi</a></section></div></div>`
}
const totalsBlock = (t, cart, showItems = false) => `${showItems ? `<ul class="order-items">${cart.map(p => `<li><span>${e(p.name)} × ${p.quantity}</span><strong>${money(p.price * p.quantity)}</strong></li>`).join('')}</ul>` : ''}<dl class="totals"><div><dt>Tạm tính</dt><dd>${money(t.subtotal)}</dd></div><div><dt>Phí giao hàng</dt><dd>${t.shipping ? money(t.shipping) : 'Miễn phí'}</dd></div><div><dt>Tổng cộng</dt><dd>${money(t.total)}</dd></div></dl>`
export function cart(items, t, error) {
  const canOrder = items.every(p => p.active && p.quantity <= p.stock)
  return `<div class="wrap inner">${heading('','Giỏ hàng','Xem lại món đã chọn và chi phí giao hàng.')}${notice(error,'error')}${items.length ? `<div class="checkout-grid"><section class="panel cart-items">${items.map(p => `<article class="cart-row">${photo(p)}<div><h2>${p.active ? `<a href="/shop/${e(p.slug)}">${e(p.name)}</a>` : e(p.name)}</h2><p>${displayPrice(p)}</p>${!p.active || p.quantity > p.stock ? notice(p.active && p.stock ? 'Chỉ còn ' + p.stock + ' sản phẩm.' : 'Sản phẩm hiện chưa thể đặt.','error') : ''}</div><form class="quantity-form" method="post" action="/cart"><input name="slug" type="hidden" value="${e(p.slug)}"><label><span>Số lượng</span><input aria-label="Số lượng ${e(p.name)}" type="number" min="1" max="${Math.min(99,Math.max(p.stock,p.quantity))}" name="quantity" value="${p.quantity}" required></label><button type="submit" name="action" value="set" class="plain">Cập nhật</button><button type="submit" name="action" value="remove" class="plain remove" formnovalidate>Xóa</button></form><strong class="line-price">${money(p.price * p.quantity)}</strong></article>`).join('')}</section><aside class="panel summary"><h2>Tóm tắt đơn hàng</h2>${totalsBlock(t,items)}${canOrder ? button('/checkout','Tiến hành đặt hàng') : notice('Hãy cập nhật các món vượt quá tồn kho.','error')}<a href="/shop">Tiếp tục mua sắm</a></aside></div>` : empty('Giỏ của bạn đang trống','Khám phá các box, món mua lẻ và refill cho bé.','/shop','Đến cửa hàng','bag')}</div>`
}
export function checkout(items, t, form = {}, error = '', user, cards = []) {
  return `<div class="wrap inner">${heading('','Đặt hàng','Kiểm tra chi phí và nhập thông tin nhận hàng mẫu.')}<div class="checkout-grid"><form action="/checkout" method="post" class="panel form-stack"><h2>Thông tin nhận hàng</h2>${user ? '' : '<p class="auth-hint"><a href="/account/login?next=%2Fcheckout">Đăng nhập</a> để lưu đơn vào lịch sử mua hàng.</p>'}${notice('Đặt hàng trải nghiệm. Đơn được ghi nhận để kiểm tra quy trình. Paw&Box chưa thu tiền hoặc giao hàng.')}${notice(error,'error')}${input('name','Họ và tên',form.name,'required maxlength="120" autocomplete="name"')}${input('phone','Số điện thoại',form.phone,'type="tel" required maxlength="20" autocomplete="tel"')}${textarea('address','Địa chỉ',form.address,'rows="2" required maxlength="350" autocomplete="street-address"')}${textarea('note','Ghi chú (tùy chọn)',form.note,'rows="3" maxlength="1000"')}${paymentFields(cards, user)}<label class="checkbox"><input type="checkbox" name="policy" value="yes" ${form.policy === 'yes' ? 'checked' : ''} required><span>Tôi đã đọc <a href="/policies" target="_blank" rel="noopener">chính sách giao hàng, đổi trả và quyền riêng tư</a>.</span></label><button class="button primary">Gửi đơn demo ${icon('arrow',18)}</button></form><aside class="panel summary"><h2>Đơn hàng của bạn</h2>${totalsBlock(t,items,true)}<a href="/cart">Quay lại giỏ hàng</a></aside></div></div>`
}
export const orderStates = { received: 'Đã ghi nhận', confirmed:'Đã xác nhận', completed:'Hoàn tất demo' }
export function order(o, user) {
  return `<div class="wrap inner"><div class="reading order"><div class="empty panel"><span class="value-icon">${icon('check',28)}</span><h1>Đơn demo đã được ghi nhận</h1><p>Mã đơn <strong>${e(o.code)}</strong> · ${e(orderStates[o.status])}</p>${paymentSummary(o)}${totalsBlock(o,o.items,true)}${o.address ? `<p class="shipping-address"><strong>Địa chỉ nhận hàng</strong><br>${e(o.address)}</p>` : ''}
  <p><a href="/about#lien-he">Liên hệ hỗ trợ</a> và gửi kèm mã đơn.</p><div class="hero-actions">${user ? button('/account','Xem lịch sử mua hàng') : button('/account/login','Lưu đơn vào tài khoản')}${button('/shop','Về cửa hàng','outline')}</div></div></div></div>`
}
export const notFound = (sub = 'Đường dẫn có thể đã thay đổi.') => `<div class="wrap inner">${empty('Chưa mở được trang',sub,'/','Về trang chủ','faq')}</div>`
export function login(error) {
  return `<div class="wrap inner">${heading('Paw&Box','Đăng nhập quản trị')}<form method="post" action="/admin/login" class="panel form-stack login">${notice(error,'error')}${input('password','Mật khẩu', '', 'type="password" required autocomplete="current-password" maxlength="300"')}<button class="button primary">Đăng nhập ${icon('arrow',18)}</button></form></div>`
}
const activeField = active => `<label class="checkbox"><input type="checkbox" name="active" value="yes" ${active ? 'checked' : ''}> Hiển thị trên cửa hàng</label>`
const imageField = image => `<label class="image-picker">Ảnh minh họa<input type="file" name="imageFile" accept="image/jpeg,image/png,image/webp" data-image-upload ${image ? '' : 'required'}><small>JPG, PNG hoặc WebP · tối đa 5 MB. ${image ? 'Để trống để giữ ảnh hiện tại.' : 'Chọn ảnh từ thiết bị.'}</small><img data-image-preview src="${e(image || '')}" alt="Xem trước ảnh" ${image ? '' : 'hidden'} style="max-width:240px;max-height:180px;object-fit:contain"></label>`
const productForm = (p = {}, editing = Boolean(p.slug)) => `<form class="form-stack" method="post" enctype="multipart/form-data" action="/admin/products"><div class="admin-fields">${input('slug','Mã sản phẩm',p.slug,'required pattern="[a-z0-9]+(-[a-z0-9]+)*" ' + (editing ? 'readonly' : ''))}${input('name','Tên sản phẩm',p.name,'required maxlength="150"')}${select('species','Thú cưng',speciesNames,p.species)}${select('group','Nhóm sản phẩm',catalogGroups,groupOf(p))}${select('kind','Loại sản phẩm',kinds,p.kind)}${select('need','Nhu cầu',needs,p.need)}${select('stage','Giai đoạn dùng thức ăn',foodStages,p.stage || '')}${input('price','Giá (₫)',p.price,'required type="number" min="0" max="100000000"')}${input('stock','Tồn kho',p.stock,'required type="number" min="0" max="100000"')}${imageField(p.image)}${input('badge','Nhãn sản phẩm',p.badge,'maxlength="100"')}${input('related','Mã sản phẩm liên quan (phân tách bằng dấu phẩy)',p.related?.join(', '))}</div>${textarea('description','Mô tả',p.description,'required rows="2"')}${textarea('items','Mỗi dòng một món theo mẫu Tên | Số lượng | Thành phần hoặc vật liệu | Cách dùng',p.items?.map(item => item.join(' | ')).join('\n'),'required rows="4"')}${textarea('usage','Đối tượng và cách dùng',p.usage,'required rows="2"')}${textarea('caution','Lưu ý',p.caution,'required rows="2"')}${textarea('detail_description','Mô tả chi tiết',p.details?.description,'rows="3" maxlength="4000"')}${textarea('detail_ingredients','Thành phần dự kiến (mỗi dòng một mục)',p.details?.ingredients?.join('\n'),'rows="4" maxlength="4000"')}${textarea('detail_care','Hướng dẫn sử dụng và bảo quản chi tiết',p.details?.care,'rows="3" maxlength="4000"')}${activeField(p.active ?? true)}<label class="checkbox"><input type="checkbox" name="recurring" value="yes" ${p.recurring ? 'checked' : ''}> Có tùy chọn giao định kỳ demo</label><button class="button primary">Lưu sản phẩm</button></form>`
const guideForm = (g = {}) => `<form class="form-stack" method="post" enctype="multipart/form-data" action="/admin/guides"><div class="admin-fields">${input('slug','Mã bài viết',g.slug,'required pattern="[a-z0-9]+(-[a-z0-9]+)*" ' + (g.slug ? 'readonly' : ''))}${input('title','Tiêu đề',g.title,'required')}${input('tag','Chủ đề',g.tag,'required')}${imageField(g.image)}</div>${textarea('summary','Tóm tắt',g.summary,'required rows="2"')}${textarea('content','Nội dung bài viết. Bắt đầu đề mục bằng ## và gạch đầu dòng bằng dấu -.',g.content,'required rows="14"')}${activeField(g.active ?? true)}<button class="button primary">Lưu bài viết</button></form>`
const fold = (title, body) => `<details class="panel admin-fold"><summary>${title}</summary>${body}</details>`
const subscriptionLabel = row => row.status === 'cancelled' ? 'Đã hủy' : 'Đã ghi nhận'
const subscriptionProduct = row => row.product_name + ' · ' + speciesNames[row.species]
const subscriptionMessages = { created: 'Đã lưu đăng ký giao định kỳ.', cancelled: 'Đã hủy đăng ký.', updated: 'Đã cập nhật đăng ký.',
  'card-added': 'Đã lưu thẻ.', 'card-removed': 'Đã xóa thẻ.', 'card-selected': 'Đã chọn thẻ thanh toán.' }
const refillDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })
function refillSchedule(row) {
  if (row.status !== 'requested' || !Number.isFinite(row.next_at)) return ''
  const date = new Date(row.next_at)
  const hours = Math.ceil((row.next_at - Date.now()) / 3600000)
  const remaining = hours <= 0 ? 'Đã đến lịch dự kiến' : 'Còn ' + (hours >= 24 ? Math.floor(hours / 24) + ' ngày ' : '') + (hours % 24 || (hours < 24 ? hours : 0)) + ' giờ'
  return `<p class="refill-schedule"><strong data-refill-time="${row.next_at}">${remaining}</strong><br>Giao dự kiến <time datetime="${date.toISOString()}">${refillDate.format(date)}</time></p>`
}

const cardLogo = id => id === 'visa' ? '<span class="card-logo visa" aria-label="Visa">VISA</span>' :
  '<span class="card-logo mastercard" aria-label="Mastercard"><i></i><i></i></span>'
const paymentSummary = row => `<p class="payment-summary">${row.payment_method === 'card' ? 'Thẻ' : 'Thanh toán khi nhận hàng'} · ${row.payment_status === 'paid' ? 'Đã thanh toán' : 'Chờ thanh toán'}</p>`
function paymentFields(cards, user) {
  return `<fieldset class="payment-choice"><legend>Phương thức thanh toán</legend>
    <label><input type="radio" name="payment_method" value="cod" checked> Thanh toán khi nhận hàng</label>
    <label><input type="radio" name="payment_method" value="card"> Thẻ thanh toán</label>
    <div data-payment-cards hidden><div data-card-options>${cards.map(saved => `<label class="payment-card-option">${cardLogo(saved.card_id)}<input type="radio" name="payment_card" value="${saved.card_id}" ${saved.selected ? 'checked' : ''}>${e(demoCardTypes[saved.card_id].label)} •••• ${demoCardTypes[saved.card_id].number.slice(-4)}</label>`).join('')}</div>
    <button type="button" class="button outline" data-payment-add>Thêm thẻ</button></div>
    </fieldset>`
}
function demoCardDialog() {
  const html = demoCard([])
  return html.slice(html.indexOf('<dialog'), html.indexOf('</dialog>') + 9)
}
export const demoCardTypes = {
  visa: { label: 'Visa', number: '4242424242424242' },
  mastercard: { label: 'Mastercard', number: '5555555555554444' }
}
const demoCard = cards => `<section class="panel demo-wallet" id="the-mau"><h2>Thẻ thanh toán</h2>
  <p>Quản lý thẻ và chọn phương thức thanh toán cho các lần giao refill.</p>
  <button type="button" class="button outline" data-open-card>Thêm thẻ</button><dialog class="card-dialog"><button type="button" class="icon-button" data-close-card aria-label="Đóng">×</button><h3>Thêm thẻ</h3>
    <form class="form-stack" method="post" action="/subscription/demo-card" data-demo-card autocomplete="off">
      <input type="hidden" name="action" value="add"><input type="hidden" name="card">
      <label class="field"><span>Số thẻ</span><input type="text" data-pan autocomplete="cc-number" inputmode="numeric" pattern="[0-9 ]*" maxlength="19" placeholder="0000 0000 0000 0000" required></label>
      <div data-card-brand></div><div class="demo-card-fields">
        <label class="field"><span>Hạn dùng</span><input type="text" data-expiry lang="en" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="cc-exp" aria-label="Hạn dùng MM/YY" inputmode="numeric" maxlength="5" placeholder="MM/YY" required></label>
        <label class="field"><span>CVV</span><input type="password" data-cvv autocomplete="cc-csc" inputmode="numeric" pattern="[0-9]*" maxlength="3" placeholder="123" required></label>
      </div>
      <p class="error" data-demo-card-error role="alert" hidden></p>
      <button class="button primary" data-save-demo-card disabled>Lưu thẻ</button>
    </form>
  </dialog>
  <div class="demo-saved"><h3>Thẻ đã lưu</h3>${cards.length ? cards.map(saved => {
    const card = demoCardTypes[saved.card_id]
    if (!card) return ''
    return `<article class="demo-saved-card"><div>${cardLogo(saved.card_id)}<strong>${e(card.label)}</strong><p class="demo-card-mask">•••• •••• •••• ${card.number.slice(-4)}</p></div>
    <form method="post" action="/subscription/demo-card"><input type="hidden" name="card" value="${e(saved.card_id)}">
    ${saved.selected ? '<span class="admin-status confirmed">Đang chọn</span>' : '<button class="button outline" name="action" value="select">Chọn thanh toán</button>'}
    <button class="plain remove" name="action" value="remove">Xóa</button></form></article>`
  }).join('') : '<p>Bạn chưa thêm thẻ nào.</p>'}</div></section>`
export function subscriptions(products, rows, form, status, error, user, loginHref, demoCards) {
  const productOptions = Object.fromEntries(products.map(p => [p.slug, p.name + ' · ' + speciesNames[p.species] + ' · ' + money(p.price)]))
  return `<div class="wrap inner">${heading('Tùy chọn linh hoạt','Giao định kỳ','Chọn hộp bữa ăn hoặc gói refill và nhịp giao bạn muốn thử.')}<div class="find-grid">
    ${user ? `<form class="panel form-stack" method="post" action="/subscription"><h2>Đăng ký giao định kỳ</h2>${notice('Paw&Box ghi nhận nhu cầu giao định kỳ. Dịch vụ chưa thu phí hoặc giao hàng.')}${notice(error,'error')}
    ${products.length ? `${select('slug','Sản phẩm',productOptions,form.slug,'Chọn sản phẩm',true)}${select('interval','Chu kỳ',intervals,form.interval,'Chọn chu kỳ',true)}
    ${input('name','Tên của bạn',form.name,'required maxlength="120" autocomplete="name"')}${input('phone','Số điện thoại',form.phone,'type="tel" required maxlength="20" autocomplete="tel"')}
    ${textarea('address','Địa chỉ giao refill',form.address,'required rows="2" maxlength="350" autocomplete="shipping street-address"')}
    ${paymentFields(demoCards, user)}<label class="checkbox"><input type="checkbox" name="policy" value="yes" ${form.policy === 'yes' ? 'checked' : ''} required><span>Tôi đã đọc <a href="/policies#rieng-tu">chính sách quyền riêng tư</a> và đồng ý lưu thông tin đăng ký.</span></label>
    <button class="button primary">Lưu đăng ký ${icon('arrow',18)}</button>` : '<p>Hiện chưa có sản phẩm cho giao định kỳ.</p>'}</form>` :
    `<section class="panel form-stack"><h2>Quản lý refill bằng tài khoản</h2><p>Đăng nhập để lưu địa chỉ giao, đổi chu kỳ và theo dõi các đăng ký trên thiết bị khác.</p>${button(loginHref,'Đăng nhập để đăng ký')}</section>`}
    <section class="panel subscription-list" id="dang-ky-cua-ban"><h2>Đăng ký của bạn</h2>${notice(typeof status === 'string' && Object.hasOwn(subscriptionMessages,status) ? subscriptionMessages[status] : '', 'success')}
    ${rows.length ? rows.map(row => `<article class="subscription-entry"><div><h3>${e(subscriptionProduct(row))}</h3><p>${e(intervals[row.interval_days])} · ${e(subscriptionLabel(row))}</p><p class="subscription-code">${e(row.code)}</p><p>${e(row.phone || 'Chưa có số điện thoại')}</p><p class="shipping-address">${row.address ? e(row.address) : 'Chưa có địa chỉ giao'}</p>${refillSchedule(row)}${paymentSummary(row)}</div>
      ${user && row.status === 'requested' ? `<details class="subscription-edit"><summary>Sửa thông tin giao refill</summary>
      <form class="form-stack" method="post" action="/subscription/edit"><input type="hidden" name="code" value="${e(row.code)}">
      ${input('phone','Số điện thoại',row.phone,'type="tel" required maxlength="20" autocomplete="tel"')}
      ${textarea('address','Địa chỉ giao refill',row.address,'required rows="2" maxlength="350" autocomplete="shipping street-address"')}
      ${select('interval','Chu kỳ',intervals,String(row.interval_days))}
      <button class="button primary">Lưu thay đổi</button></form></details>
      <form method="post" action="/subscription/cancel"><input type="hidden" name="code" value="${e(row.code)}"><button class="plain remove" aria-label="Hủy đăng ký ${e(subscriptionProduct(row))}">Hủy đăng ký</button></form>` : ''}</article>`).join('') : '<p>Bạn chưa có đăng ký giao định kỳ.</p>'}</section></div></div>`
}
export function accountAuth(mode, form, message, providers) {
  const register = mode === 'register'
  const title = register ? 'Tạo tài khoản Paw&Box' : 'Đăng nhập Paw&Box'
  const query = '?' + new URLSearchParams({ next: form.next || '/account' })
  return `<div class="wrap inner"><div class="auth-view">${heading('Tài khoản',title,'Xem đơn đã mua và quản lý lịch giao refill trên các thiết bị của bạn.')}
    <div class="panel">
    <form class="form-stack" method="post" action="/account/${mode}"><input type="hidden" name="next" value="${e(form.next)}">${notice(message,'error')}
      ${register ? input('name','Họ và tên',form.name,'required maxlength="120" autocomplete="name"') : ''}
      ${input('email','Email',form.email,'type="email" required maxlength="200" autocomplete="username"')}
      ${input('password','Mật khẩu','','type="password" required minlength="10" maxlength="128" autocomplete="' + (register ? 'new-password' : 'current-password') + '"')}
      ${register ? '<p class="auth-hint">Dùng mật khẩu có ít nhất 10 ký tự.</p>' : ''}
      <button class="button primary">${register ? 'Tạo tài khoản' : 'Đăng nhập'} ${icon('arrow',18)}</button>
    </form>
    ${providers.length ? `<div class="social-auth"><p>Hoặc tiếp tục với</p>${providers.map(({key,label}) => `<a class="button outline" href="/auth/${key}${e(query)}">${e(label)}</a>`).join('')}</div>` : ''}
    <p class="auth-switch">${register ? 'Bạn đã có tài khoản?' : 'Bạn chưa có tài khoản?'} <a href="/account/${register ? 'login' : 'register'}${e(query)}">${register ? 'Đăng nhập' : 'Tạo tài khoản'}</a></p>
    </div></div></div>`
}
const accountDate = date => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh' })
  .format(new Date(date.replace(' ', 'T') + 'Z'))
export function account(user, orders, providers, connected, error, linked) {
  return `<div class="wrap inner">${heading('Tài khoản','Tài khoản của bạn')}<div class="account-grid">
    <aside class="panel form-stack"><h2>${e(user.name)}</h2>${user.email ? `<p class="account-email">${e(user.email)}</p>` : ''}
    ${button('/subscription','Quản lý refill')}${button('/account/settings','Cài đặt tài khoản','outline')}<form method="post" action="/account/logout"><button class="button outline">Đăng xuất</button></form>
    ${notice(error,'error')}${linked ? notice('Đã liên kết tài khoản.','success') : ''}
    ${providers.length ? `<div class="account-connections"><h3>Phương thức đăng nhập</h3>${providers.map(({key,label}) => connected.has(key)
      ? `<p>${e(label)} · Đã liên kết</p>`
      : `<form method="post" action="/account/connect/${key}"><button class="button outline">Liên kết ${e(label)}</button></form>`).join('')}</div>` : ''}
    </aside><section class="panel account-orders"><h2>Lịch sử mua hàng</h2>${orders.length ? orders.map(o => `<a class="history-row" href="/order/${e(o.code)}">
      <div><strong>${e(o.code)}</strong><p>${e(accountDate(o.created))} · ${e(orderStates[o.status])}</p>${paymentSummary(o)}<p>${o.items.map(item => e(item.name) + ' × ' + item.quantity).join(', ')}</p></div><span>${money(o.total)} ${icon('chevron',18)}</span></a>`).join('') :
      `<p>Bạn chưa có đơn hàng.</p>${button('/shop','Khám phá cửa hàng','outline')}`}</section></div></div>`
}
export function accountSettings(name, hasPassword, saved, error, cards) {
  return `<div class="wrap inner">${crumb('Tài khoản','/account')}${heading('','Cài đặt tài khoản')}
    ${notice(error,'error')}${saved === 'name' ? notice('Đã cập nhật tên.','success') : ''}
    ${saved === 'password' ? notice('Đã đổi mật khẩu và đăng xuất các phiên khác.','success') : ''}
    <div class="find-grid"><form class="panel form-stack" method="post" action="/account/settings/name">
    <h2>Tên hiển thị</h2>${input('name','Họ và tên',name,'required maxlength="120" autocomplete="name"')}
    <button class="button primary">Lưu tên</button></form>
    ${hasPassword ? `<form class="panel form-stack" method="post" action="/account/settings/password"><h2>Đổi mật khẩu</h2>
    ${input('current','Mật khẩu hiện tại','','type="password" required maxlength="128" autocomplete="current-password"')}
    ${input('password','Mật khẩu mới','','type="password" required minlength="10" maxlength="128" autocomplete="new-password"')}
    ${input('confirmation','Nhập lại mật khẩu mới','','type="password" required minlength="10" maxlength="128" autocomplete="new-password"')}
    <button class="button primary">Đổi mật khẩu</button></form>` :
    '<section class="panel"><h2>Mật khẩu</h2><p>Tài khoản đăng nhập qua Google hoặc Facebook. Đổi mật khẩu tại dịch vụ bạn đang dùng.</p></section>'}
    </div>${demoCard(cards)}</div>`
}
export const adminTitles = { products: 'Quản lý sản phẩm', orders: 'Quản lý đơn hàng', refills: 'Quản lý đơn refill', guides: 'Quản lý bài viết cẩm nang' }
export function adminShell(tab, content, saved, error) {
  return `<div class="wrap inner admin">${heading('Quản trị Paw&Box',adminTitles[tab])}
    <nav class="admin-nav" aria-label="Điều hướng quản trị">${Object.entries(adminTitles).map(([key,label]) => `<a class="chip ${key===tab ? 'selected' : ''}" href="/admin/${key}"${key===tab ? ' aria-current="page"' : ''}>${e(label)}</a>`).join('')}<form method="post" action="/admin/logout"><button class="button outline">Đăng xuất</button></form></nav>
    ${notice(error || (saved ? 'Đã lưu thay đổi.' : ''), error ? 'error' : 'success')}${content}</div>`
}
export const adminProducts = (ps, filters) => `<section id="san-pham"><div class="admin-toolbar"><h2>Sản phẩm và tồn kho</h2>${button('/admin/products/new','Thêm sản phẩm','primary','plus')}</div>
  <form class="panel admin-filters" method="get" action="/admin/products">
    ${input('q','Tìm theo tên hoặc mã',filters.q,'type="search" placeholder="Tên hoặc mã sản phẩm"')}
    ${select('group','Nhóm sản phẩm',catalogGroups,filters.group,'Tất cả nhóm')}
    <button class="button primary">Lọc</button>${(filters.q || filters.group) ? button('/admin/products','Xóa lọc','outline',null) : ''}
  </form><p class="admin-result-count">${ps.length} sản phẩm</p>
  ${ps.length ? `<div class="product-grid admin-product-grid">${ps.map(p => `<article class="panel admin-product-card">
    <a href="/admin/products/edit/${e(p.slug)}" aria-label="Sửa ${e(p.name)} · ${e(speciesNames[p.species])}">${photo(p)}</a>
    <div><p class="card-meta">${e(catalogGroups[groupOf(p)])} · ${e(speciesNames[p.species])}</p><h3>${e(p.name)}</h3><p class="admin-sku">${e(p.slug)}</p>
    <dl><div><dt>Giá niêm yết</dt><dd>${money(p.price)}</dd></div><div><dt>Tồn kho</dt><dd>${p.stock}</dd></div></dl>
    <div class="admin-card-actions"><span class="admin-status ${p.active ? 'confirmed' : ''}">${p.active ? 'Đang hiển thị' : 'Đang ẩn'}</span>${button('/admin/products/edit/' + p.slug,'Sửa','outline',null)}</div></div></article>`).join('')}</div>` :
    empty('Không tìm thấy sản phẩm','Thử tên, mã hoặc nhóm khác.','/admin/products','Xóa bộ lọc','search')}</section>`
export const adminEditProduct = (p, editing) => `<section class="panel admin-editor"><div class="admin-toolbar"><h2>${editing ? 'Sửa ' + e(p.name) : 'Thêm sản phẩm'}</h2>${button('/admin/products','Về danh sách','outline',null)}</div>${productForm(p, editing)}</section>`
export const adminGuides = gs => `<section id="bai-viet"><div class="admin-toolbar"><h2>Bài viết cẩm nang</h2>${button('/admin/guides/new','Thêm bài viết','primary','plus')}</div>${gs.map(g => fold(e(g.title) + (g.active ? '' : ' · Đang ẩn'),guideForm(g))).join('') || '<p>Chưa có bài viết.</p>'}</section>`
export const adminNewGuide = () => `<section class="panel admin-editor"><div class="admin-toolbar"><h2>Thêm bài viết</h2>${button('/admin/guides','Về danh sách','outline',null)}</div>${guideForm()}</section>`
const adminOrderDate = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh'
})
const adminOrderSummary = o => `<span class="admin-order-heading"><span><strong>${e(o.code)}</strong><small>${e(adminOrderDate.format(new Date(o.created.replace(' ', 'T') + 'Z')))} · ${e(o.name)}</small></span><span class="admin-order-meta"><span class="admin-status ${e(o.status)}">${e(orderStates[o.status])}</span>${paymentSummary(o)}<strong>${money(o.total)}</strong></span></span>`
export const adminOrders = (os, ms) => `<section id="don-hang"><h2>Đơn hàng</h2>${os.length ? os.map(o => fold(adminOrderSummary(o),`<p>${e(o.name)} · ${e(o.phone)} · ${e(o.address)}</p>${o.note ? `<p>${e(o.note)}</p>` : ''}${totalsBlock(o,o.items,true)}${adminPayment('order',o)}<form method="post" action="/admin/orders" class="order-status"><input type="hidden" name="code" value="${e(o.code)}">${select('status','Trạng thái',orderStates,o.status)}<button class="button primary">Lưu trạng thái</button></form>`)).join('') : '<p>Chưa có đơn hàng.</p>'}</section>
  <section id="phan-hoi"><h2>Phản hồi</h2>${ms.length ? ms.map(m => fold(e(m.name) + ' · ' + e(m.email),`<p class="message">${e(m.message)}</p>`)).join('') : '<p>Chưa có phản hồi.</p>'}</section>`
export const adminRefills = ss => `<section id="dinh-ky"><h2>Đăng ký định kỳ</h2>${ss.length ? `<div class="product-grid">${ss.map(row => `<article class="panel admin-refill">
  <span class="admin-status ${row.status === 'requested' ? 'confirmed' : ''}">${e(subscriptionLabel(row))}</span>
  <h3>${e(row.name)}</h3><p>${e(row.phone || 'Chưa có số điện thoại')}</p><p><strong>${e(subscriptionProduct(row))}</strong></p>
  <p>${e(row.code)} · ${e(intervals[row.interval_days])}</p><p class="shipping-address">${e(row.address || 'Chưa có địa chỉ giao')}</p>${refillSchedule(row)}${paymentSummary(row)}${adminPayment('refill',row)}
  </article>`).join('')}</div>` : '<p>Chưa có đăng ký định kỳ.</p>'}</section>`
