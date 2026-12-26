import { needs, speciesNames, catalogGroups, foodStages, groupOf, isRecurring } from './catalog.js'
import { christmas } from './campaigns.js'

const e = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
const money = value => new Intl.NumberFormat('en-GB').format(value) + ' ₫'
function adminPayment(type, row) {
 return `<form method="post" action="/admin/payment" class="order-status"><input type="hidden" name="type" value="${type}"><input type="hidden" name="code" value="${e(row.code)}">${select('state',"Payment",{ pending: "Awaiting payment", paid: "Paid" },row.payment_status || 'pending')}<button class="button outline">Save payment</button></form>`
}
const displayPrice = p => `<span class="price-pair"><strong>${money(p.price)}</strong>${p.originalPrice ? `<del>${money(p.originalPrice)}</del>` : ''}</span>`
const kinds = { box: "Box sets", item: "Individual items", refill: 'Refill' }
const groupDetails = {
  food: ['box', "Starter box, daily meals and treats."],
  supplies: ['leaf', "Toys, bowls and basic care tools."],
  flexible: ['tag', "Meal and toy combos, refill packs and regular deliveries."]
}
const art = {
  caution: '<path d="m10.3 3.8-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.2l-8-14a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>',
  home: '<path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8"/>',
  book: '<path d="M12 5v16M12 5C9 3 5 3 2 4v15c3-1 7-1 10 2 3-3 7-3 10-2V4c-3-1-7-1-10 1Z"/>',
  delivery: '<path d="M3 6h11v11H3zM14 10h4l3 4v3h-7M1 10h5M1 13h4"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  exchange: '<path d="M4 9a8 8 0 0 1 14-3l2 2M20 3v5h-5M20 15a8 8 0 0 1-14 3l-2-2M4 21v-5h5"/>',
  privacy: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  chat: '<path d="M21 11a9 9 0 0 1-9 9H4l-3 2 2-6a9 9 0 1 1 18-5Z"/><path d="M7 11h.01M12 11h.01M17 11h.01"/>',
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
const logo = `<a class="brand" href="/" aria-label="Paw&Box, Home"><span class="brand-mark">${icon('paw', 23)}</span><span>Paw<span class="amp">&amp;</span>Box<span class="brand-dot">.</span></span></a>`
const button = (href, label, style = 'primary', glyph = 'arrow') => `<a class="button ${style}" href="${e(href)}">${e(label)}${glyph ? icon(glyph, 18) : ''}</a>`
const paths = [['/', "Home"], ['/shop', "Store"], ['/find-your-box', "Find your box"], ['/subscription', "Refills"], ['/guides', "Pet care guides"], ['/about', "About us"]]
const current = (path, href) => path === href || (href !== '/' && path.startsWith(href + '/'))
const nav = path => paths.map(([href, label]) => `<a ${current(path, href) ? 'aria-current="page"' : ''} href="${href}">${label}</a>`).join('')
function footer() {
  return `<footer class="footer"><div class="wrap footer-grid"><div>${logo}<p>Small items for life<br>With pets more easily.</p></div><div><h2>Explore</h2><a href="/shop">Store</a><a href="/starter-box">Starter Food Box</a><a href="/subscription">Subscriptions</a><a href="/find-your-box">Find your box</a><a href="/guides">Pet care guides</a></div><div><h2>Support</h2><a href="/track-order">Track your order</a><a href="/about#lien-he">Contact</a><a href="/policies#van-chuyen">Delivery</a><a href="/policies#doi-tra">Return</a><a href="/policies#rieng-tu">Privacy</a></div><div><h2>Paw&amp;Box</h2><a href="/about">About us</a><a href="/admin">Store admin</a></div></div><div class="wrap footer-bottom"><span>© Paw&amp;Box</span><span>Daily care for your pet ${icon('paw', 15)}</span></div></footer>`
}
export function layout(title, main, path, count, user) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f9f8f1"><meta name="description" content="Paw&Box has food boxes, toys, items and refills for dogs and cats."><title>${title ? e(title) + ' · ' : ''}Paw&amp;Box</title><link rel="icon" type="image/svg+xml" href="/favicon.svg?v=1"><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/style.css?v=37"><script src="/app.js?v=23" defer></script></head><body><a class="skip" href="#main">Skip to main content</a><div class="announcement">${icon('box', 15)} Food boxes and accessories for dogs and cats</div>
  <header class="header"><div class="wrap header-row"><button type="button" class="icon-button menu-toggle" aria-expanded="false" aria-controls="main-nav" aria-label="Open the menu">${icon('menu')}</button>${logo}<nav id="main-nav" class="nav" aria-label="Main navigation">${nav(path)}</nav><div class="header-actions"><a href="/track-order" class="track-order-link" ${path === '/track-order' ? 'aria-current="page"' : ''}>${icon('delivery',20)}<span>Track order</span></a><a href="/shop#tim-kiem" class="icon-button search-link" aria-label="Find products">${icon('search')}</a><a href="${user ? '/account' : '/account/login'}" class="icon-button account-link${user ? ' signed-in' : ''}" aria-label="${user ? "Your account" : "Sign in"}">${icon('user')}</a><a href="/cart" class="icon-button cart-link" aria-label="Shopping cart">${icon('bag')}<span data-cart-count>${count}</span></a></div></div></header>
  <main id="main">${main}</main>${footer()}${path === '/checkout' || path === '/subscription' ? demoCardDialog() : ''}${chatWidget()}<div id="toast" class="toast" role="status" aria-live="polite"></div></body></html>`
}
const kicker = label => `<span class="kicker">${icon('paw', 16)}${e(label)}</span>`
const heading = (section, title, sub = '') => `<div class="page-heading">${section ? kicker(section) : ''}<h1>${e(title)}</h1>${sub ? `<p>${e(sub)}</p>` : ''}</div>`
const crumb = (label, href = '/shop') => `<p class="crumb"><a href="/">Home</a>${icon('chevron', 13)}<a href="${href}">${label}</a></p>`
const photo = (p, cls = '', eager = false) => `<img class="${cls}" src="${e(p.image)}" alt="${e(p.species ? p.name + ' · ' + speciesNames[p.species] : p.name || p.title)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
const productPhoto = p => `<figure><a class="photo-link" href="${e(p.image)}" data-photo-zoom aria-haspopup="dialog" aria-label="Enlarge image of ${e(p.name)}">${photo(p,'detail-photo',true)}<span>${icon('zoom',18)} Enlarge</span></a><figcaption>Product image</figcaption>
  <dialog class="photo-dialog" aria-label="Product image for ${e(p.name)}"><div class="photo-dialog-body"><header><strong>${e(p.name)} · ${e(speciesNames[p.species])}</strong><form method="dialog"><button class="icon-button" aria-label="Close image">×</button></form></header>${photo(p)}</div></dialog>
  ${p.extraImage ? `<a href="${e(p.extraImage)}">View close-up</a>` : ''}</figure>`
const add = (p, compact = false) => p.stock > 0 ? `<form action="/cart" method="post" data-add class="add-form"><input type="hidden" name="action" value="add"><input type="hidden" name="slug" value="${e(p.slug)}"><input type="hidden" name="quantity" value="1"><button class="${compact ? 'quick-add' : 'button primary'}" aria-label="Add ${e(p.name)} to cart">${compact ? icon('plus', 21) : icon('bag', 20) + "Add to cart"}</button></form>` : `<span class="sold-out">Out of stock</span>`
const foodHighlights = {
  starter: ["For weaned puppies and kittens", "Includes label reading instruction card"],
  daily: ["Wrap individually for easy portioning", "There are refills in the same line"],
  treats: ["Use during practice or play sessions", "Individually packaged to open each package"],
  refill: ["Additional package in the same Daily Balance line", "Seal each package tightly"]
}
const productHighlights = {
  'meal-play-combo-cho': ["Meal and light tug", "Attached is a knotted cotton rope"],
  'meal-play-combo-meo': ["Meals and interactive toys", "Includes teasing rod, scratching pad and cat grass"],
  'day-hemp-cho': ["Hemp braided yarn", "Tie a knot for light tug play"],
  'bong-cao-su-cho': ["Rough surface is easy to hold", "Used for throwing and picking up the ball"],
  'bo-choi-meo': ["Set of three toys and scratchers", "Corrugated cardboard can be used separately"],
  'bat-an-cham': ["Glazed ceramic", "Grooves divide food into small clusters"],
  'khan-lau': ["Microfiber", "Perfect for wiping feet and absorbing moisture"],
  'day-cotton': ["Cotton braided and knotted", "Used for light pulling games"],
  'refill-xit-be-mat': ["Surface cleaning solution", "Load into spray bottle of the same line"],
  'hat-le-cho': ["Granules for adult dogs", "Large bag with zipper"],
  'hat-le-meo': ["Granules for adult cats", "Large bag with zipper"],
  'snack-le-cho': ["Bonus cakes purchased retail", "Small package, convenient to carry when walking"],
  'snack-le-meo': ["Bonus snack for retail purchases", "Small package to try before buying a box"],
  'luoc-chai-long-tu-don': ["Stainless steel brush head", "Push button helps remove stuck hair"],
  'kem-cat-mong': ["Stainless steel blade", "Soft covered handle"],
  'tui-ve-sinh-cuon': ["Sugar tears each bag", "Use alone or install in a carrying case"],
  'binh-nuoc-di-dao': ["Foldable drinking trough", "Attach a strap when walking"]
}
function card(p) {
  const summary = p.items[0]?.[1]
  const animal = speciesNames[p.species]
  const stage = p.stage === 'young' ? 'Young ' + animal : p.stage === 'adult' ? 'Adult ' + animal : ''
  const highlights = (Object.hasOwn(productHighlights, p.slug) && productHighlights[p.slug]) ||
    (p.stage && p.kind !== 'item' && foodHighlights[p.kind === 'refill' ? 'refill' : p.need]) || p.items.slice(0, 2).map(([name]) => name)
  const featureId = 'diem-noi-bat-' + p.slug
  const label = p.name + ' · ' + animal
  return `<article class="card product-card"><div class="card-media">
    <a href="/shop/${e(p.slug)}" aria-label="Xem ${e(label)}">${photo(p)}</a>
    ${p.badge ? `<span class="product-badge ${e(p.need)}">${e(p.badge)}</span>` : ''}
    ${p.discountPercent ? `<span class="sale-badge" aria-label="Discount: ${p.discountPercent}%">−${p.discountPercent}%</span>` : ''}
    <div class="card-features" id="${e(featureId)}"><strong>Highlights</strong><ul>${highlights.map(text => `<li>${icon('check',15)}<span>${e(text)}</span></li>`).join('')}</ul></div>
    <button type="button" class="feature-toggle" aria-label="Highlights of ${e(label)}" aria-controls="${e(featureId)}" aria-expanded="false" hidden>${icon('info',20)}</button>
    </div><div class="card-body"><span class="card-meta">${e(animal)} · ${e(needs[p.need])}</span>
    <h3><a href="/shop/${e(p.slug)}">${e(p.name)}</a></h3><p>${e(p.description)}</p>
    <ul class="card-specs" aria-label="Specifications">${[summary, stage || (p.items.length > 1 ? p.items.length + " items" : '')].filter(Boolean).map(text => `<li>${e(text)}</li>`).join('')}</ul>
    <div class="card-bottom">${displayPrice(p)}${add(p, true)}</div></div></article>`
}
const grid = ps => `<div class="product-grid">${ps.map(card).join('')}</div>`
const readTime = content => Math.max(1, Math.ceil((content.match(/[\p{L}\p{N}]+/gu)?.length || 0) / 220)) + " minutes of reading"
const guideMeta = g => `<p class="guide-meta"><span>${e(g.tag)}</span><span>${readTime(g.content)}</span></p>`
const articleCard = g => `<article class="card guide-card"><a class="card-media" href="/guides/${e(g.slug)}" aria-label="Read ${e(g.title)}">${photo(g)}</a><div class="card-body">${guideMeta(g)}<h3><a href="/guides/${e(g.slug)}">${e(g.title)}</a></h3><p>${e(g.summary)}</p></div></article>`
const sectionHeader = (label,title,desc, href, link) => `<div class="section-head"><div>${kicker(label)}<h2>${title}</h2><p>${desc}</p></div>${button(href,link,'outline')}</div>`
const values = [
  ['shield', "Choose according to each child", "According to species and needs"],
  ['box', "Convenient every day", "Gather supplies in sets"],
  ['tag', "Affordable", "Prices for each item are clear"],
  ['leaf', "Ingredient transparency", "Know clearly what's in each box"]
]
const promotions = [
  ['/images/products/food/combo-dog-v2.jpg', "Combo deals", 'Meal & Play Combo Box', "Meals and toys in the same box.", '/shop/meal-play-combo-cho'],
  ['/images/products/food/starter-cat-v2.jpg', "Explore the collection", "Welcome a new pet", "Choose a Starter Food Box for puppies or kittens.", '/starter-box'],
  ['/images/products/food/daily-dog-v2.jpg', "Outstanding product", 'Daily Balance Meal Box', "Portable meal box for adult dogs.", '/shop/daily-balance-meal-box-cho'],
  ['/images/products/supplies/travel-water-bottle.jpg', "Walking accessories", "Bring water for your pet", "350 ml water bottle with foldable drinking trough.", '/shop/binh-nuoc-di-dao']
]
function heroPromotions(christmasState) {
  const banners = christmasState ? [['/images/banners/christmas-campaign.jpg', "Christmas Paw&Box", "Reduced " + christmas.discount + '% Meal & Play', christmas.dates, christmas.path], ...promotions] : promotions
  return `<section class="hero-media hero-promotions" aria-label="Outstanding program" data-promotions>
    ${banners.map(([image,label,title,description,href], index) => `<a class="promotion-slide${href === christmas.path ? ' christmas-slide' : ''}" href="${href}" ${index ? 'inert' : 'data-active'}>
      <img src="${image}" alt="" ${index ? '' : 'fetchpriority="high"'}><div class="promotion-copy"><span>${e(label)}</span><h2>${e(title)}</h2><p>${e(description)}</p><strong>See details ${icon('arrow',16)}</strong></div></a>`).join('')}
    <div class="promotion-controls" hidden aria-label="Control banners">
      <button type="button" data-prev aria-label="Previous photo">‹</button>
      ${banners.map(([, , title], index) => `<button type="button" class="promotion-dot" data-slide="${index}" aria-label="Xem banner ${e(title)}" aria-pressed="${index === 0}"></button>`).join('')}
      <button type="button" data-next aria-label="Next photo">›</button>
      <button type="button" data-pause aria-label="Pause auto slide">Ⅱ</button>
    </div></section>`
}
export function christmasPage(products, state) {
  const message = state === 'active' ? "Reduced " + christmas.discount + "% for both Meal & Play Combo Box versions. Discount prices are automatically applied in the shopping cart." :
    state === 'upcoming' ? "The program will open on November 29, 2026." : "The program has ended. You can still see the combos on sale."
  return `<div class="wrap inner"><section class="hero campaign christmas-event"><div class="hero-copy">
    ${kicker(christmas.dates)}<h1>Christmas Paw&Box</h1><p>${e(message)}</p>
    <div class="hero-actions">${button('#combo-giang-sinh','Xem combo')}</div></div><div class="hero-media"><img src="/images/banners/christmas-campaign.jpg" alt="Paw&Box with pine branches and Christmas baubles" fetchpriority="high"></div></section>
    <section class="section" id="combo-giang-sinh"><h2>Meal &amp; Play Combo Box</h2>
    <p>Applies to dog and cat combos from ${christmas.dates}, according to Vietnam time.</p>
    ${products.length ? grid(products) : empty("There are currently no combos","See products available at the store.",'/shop',"Enter the store")}</section></div>`
}
export function home(picks, retail, articles, christmasState) {
  return `<div class="wrap"><section class="hero"><div class="hero-copy">${kicker("Food and essentials for pets")}<h1>Make everyday pet care easier.</h1><p>Find food boxes, toys and everyday essentials for your dog or cat.</p><div class="hero-actions">${button('/shop',"Explore the store")}${button('/subscription',"Subscribe to refills",'outline','box')}</div></div>${heroPromotions(christmasState)}</section>
  <section class="values" aria-label="Paw&Box value">${values.map(([glyph,title,sub]) => `<div class="value"><span class="value-icon">${icon(glyph, 24)}</span><div><strong>${title}</strong><span>${sub}</span></div></div>`).join('')}</section>
  ${picks.length ? `<section class="section home-food">${sectionHeader("Paw&Box Collection","Food for dogs and cats","Starter box, daily meals, treats and refill packs.",'/shop?group=food',"View all food boxes")}
    ${Object.entries({ dog: "Dog food", cat: "Cat food", all: "Food for dogs and cats" }).map(([species, title]) => {
      const products = picks.filter(p => p.species === species)
      return products.length ? `<section class="home-food-group ${species}" aria-label="${title}"><h3>${title}</h3>${grid(products)}</section>` : ''
    }).join('')}
  </section>` : ''}
  ${retail.length ? `<section class="section retail-food">${sectionHeader("Individual items","Select each food package","400g bag of seeds and 25g treats for dogs or cats.",'/shop?group=food&kind=item',"See retail food")}${grid(retail)}</section>` : ''}
  <section class="section"><h2>Explore in groups</h2><div class="category-grid">${Object.entries(catalogGroups).map(([key, label]) => {
    const [glyph, description] = groupDetails[key]
    return `<a class="category-card" href="/shop?group=${key}"><span class="value-icon">${icon(glyph,22)}</span><div><h3>${e(label)}</h3><p>${e(description)}</p></div>${icon('arrow',18)}</a>`
  }).join('')}</div></section>
  <section class="match-banner"><div>${kicker("Subscriptions")}<h2>Set a delivery schedule for your pet’s meals</h2><p>Choose meal boxes or refills in 2 or 4 week cycles.</p></div>${button('/subscription',"Explore subscriptions")}</section>
  ${articles.length ? `<section class="section">${sectionHeader("Pet care guides","Everyday pet care","Tips for caring for and using things for dogs and cats every day.",'/guides',"Browse pet care guides")}<div class="product-grid">${articles.map(articleCard).join('')}</div></section>` : ''}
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
  return `<div class="wrap inner">${heading('Paw&Box', "Store", "Food boxes, items for dogs and cats, combos and additional items that can be purchased.")}
  <nav class="shop-tabs" aria-label="Product group">${Object.entries({ '': "All", ...catalogGroups }).map(([group, label]) => `<a class="chip ${f.group === group ? 'selected' : ''}" href="${e(shopURL({ ...f, group, kind: '', need: '' }))}" ${f.group === group ? 'aria-current="true"' : ''}>${e(label)}</a>`).join('')}</nav>
  <form class="filters panel" action="/shop" id="tim-kiem"><input name="group" type="hidden" value="${e(f.group)}">${input('q',"Find products",f.q,"type=\"search\" placeholder=\"Product name\"")}${select('species',"Pets",{ dog:"Dog", cat:"Cat" },f.species,"All")}${select('kind',"Type",kinds,f.kind,"All")}${select('need',"Demand",needs,f.need,"All")}${select('price',"Price level",{under:"Under 150,000 VND",over:"From 150,000 VND"},f.price,"All")}<button class="button primary">${icon('search',18)} Filter</button></form>
  <div class="results-line"><span>${ps.length} product</span>${Object.values(f).some(Boolean) ? "<a href=\"/shop\">Remove filter</a>" : ''}</div>
  ${ps.length ? groups.map(([key,label]) => {
    const matches = ps.filter(p => groupOf(p) === key)
    return matches.length ? `<section class="catalog-section"><div class="catalog-heading"><h2>${e(label)}</h2>${key === 'flexible' ? button('/subscription',"Subscriptions",'outline') : ''}</div>${grid(matches)}</section>` : ''
  }).join('') : empty("No products found","You can change the filter or try a different name.",'/shop',"View the entire store",'search')}</div>`
}
const productCommitments = () => `<section class="product-commitments panel" aria-labelledby="commitments-heading"><h2 id="commitments-heading">Paw&amp;Box Commitments ${icon('shield',22)}</h2><div class="commitment-grid"><a class="commitment-item" href="/policies#van-chuyen"><span class="commitment-icon">${icon('delivery',28)}</span><span>Fast delivery within 1 hour in Hanoi.<br>2&ndash;3 days in other provinces.</span></a><a class="commitment-item" href="/policies#doi-tra"><span class="commitment-icon">${icon('exchange',28)}</span><span>Quick, free returns and exchanges.</span></a><a class="commitment-item" href="/policies#rieng-tu"><span class="commitment-icon">${icon('privacy',28)}</span><span>Your personal information is kept secure.</span></a><a class="commitment-item" href="https://zalo.me/0338730860" target="_blank" rel="noopener noreferrer"><span class="commitment-icon commitment-zalo">${icon('chat',28)}</span><span>Need advice?<br>Chat with us on Zalo.</span></a></div></section>`
const itemList = p => `<div class="items-list">${p.items.map(([name,qty,material,usage]) => {
  const label = p.details?.ingredients?.length && /illustrative example|^see (?:the )?product label\.?$/i.test(material) ? '' : material
  return `<div><h3>${e(name)}</h3><span>${e(qty)}${label ? ' · ' + e(label) : ''}</span><p>${e(usage)}</p></div>`
}).join('')}</div>`
function productDetails(p) {
  const details = p.details
  if (!details) return ''
  const { description, care, ingredients } = details
  return `<section class="panel product-details" aria-labelledby="mo-ta-chi-tiet"><h2 id="mo-ta-chi-tiet">Product details</h2>${description ? `<p>${e(description)}</p>` : ''}
    ${details.highlights?.length ? `<h3>Key features</h3><ul>${details.highlights.map(value => `<li>${e(value)}</li>`).join('')}</ul>` : ''}${details.benefits?.length ? `<h3>Benefits</h3><ul>${details.benefits.map(value => `<li>${e(value)}</li>`).join('')}</ul>` : ''}${ingredients?.length ? `<section class="product-ingredients"><h3>Ingredients</h3><ul>${ingredients.map(ingredient => `<li>${e(ingredient)}</li>`).join('')}</ul></section>` : ''}
    ${care ? `<h3>Instructions for use and storage</h3><p>${e(care)}</p>` : ''}
  </section>`
}
const relatedGrid = (items, title = "Individual items and compatible refills") => items.length ? `<section class="section"><h2>${title}</h2>${grid(items)}</section>` : ''
const recurringLink = p => isRecurring(p) ? `<p class="recurring-link">${button('/subscription?product=' + p.slug,"Choose recurring delivery",'outline')}</p>` : ''
function comboSaving(p, related) {
  if (p.need !== 'combo' || related.length !== 2 || related.some(item => !item.stock)) return ''
  const itemKeys = items => JSON.stringify(items.map(item => JSON.stringify(item.slice(0,3))).sort())
  if (itemKeys(p.items) !== itemKeys(related.flatMap(item => item.items))) return ''
  const separatePrice = related.reduce((sum, item) => sum + item.price, 0)
  return separatePrice > p.price ? `<p class="combo-saving">Savings ${money(separatePrice - p.price)} compared to buying the same items retail (${money(separatePrice)}).</p>` : ''
}
export function product(p, related) {
  return `<div class="wrap inner">${crumb(catalogGroups[groupOf(p)],'/shop?group=' + groupOf(p))}<section class="detail">${productPhoto(p)}<div class="detail-copy">${kicker(speciesNames[p.species] + ' · ' + needs[p.need])}<h1>${e(p.name)}</h1><p>${e(p.description)}</p><div class="detail-price">${displayPrice(p)}</div>${comboSaving(p,related)}<p class="stock">${p.stock ? "Also " + p.stock + " product" : "Temporarily out of stock"}</p><div class="detail-actions">${add(p)}${button('/product-guide/' + p.slug,"Instructions",'outline','qr')}</div>${recurringLink(p)}</div></section>
  <section class="detail-info"><div class="panel"><h2>${p.kind === 'box' ? "What's in the box?" : "Product information"}</h2>${itemList(p)}</div><div class="panel"><h2>Objects and usage</h2><p>${e(p.usage)}</p><h3>Note</h3><p>${e(p.caution)}</p><a class="text-link" href="/product-guide/${e(p.slug)}">Read the instructions and view the QR ${icon('arrow',17)}</a></div></section>${productDetails(p)}${productCommitments()}${relatedGrid(related)}</div>`
}
export function productGuide(p, related) {
  return `<div class="wrap inner">${crumb("Pet care guides",'/guides')}${heading("Instructions for use",p.name,p.description)}<section class="detail-info"><div class="panel"><h2>Ingredients and usage</h2>${itemList(p)}<h3>Note</h3><p>${e(p.usage)} ${e(p.caution)}</p>${p.active ? button('/shop/' + p.slug,"View products",'outline') : button('/shop',"View current catalog",'outline')}</div><aside class="panel qr-panel"><h2>QR code instructions</h2><img src="/qr/${e(p.slug)}" alt="QR code for ${e(p.name)}" width="180" height="180"><a href="/qr/${e(p.slug)}" download="pawbox-${e(p.slug)}.png">Download QR code (PNG)</a></aside></section>${productDetails(p)}${relatedGrid(related,"Related products and refills")}<p>${button('/find-your-box',"Find a box for your pet",'outline')}</p></div>`
}
export function campaign(ps) {
  return `<div class="wrap inner"><section class="hero campaign"><div class="hero-copy">${kicker("For new adopters")}<h1>First meal <em>Starter Food Box.</em></h1><p>Starter box for weaned dogs or kittens, with age-based food selection instructions.</p><div class="hero-actions">${button('#phien-ban',"Select version")}${button('/subscription',"Subscribe to refills",'outline','box')}</div></div><div class="hero-media"><img src="${e(ps[0]?.image || '/images/products/food/starter-dog-v2.jpg')}" alt="Starter Food Box" fetchpriority="high"></div></section>
  <section id="phien-ban" class="section"><h2>Choose a formula</h2><p>See ingredients, quantities and prices by species before choosing.</p>${ps.length ? grid(ps) : empty("Starter Food Box is temporarily out of stock","You can view other sets in the store.",'/shop?group=food',"See food box")}</section></div>`
}
export const profileOptions = {
  species: { dog: "Dog", cat: "Cat" }, age: { young: "Under 1 year old", adult: "1–7 years old", senior: "Over 7 years old" },
  size: { small: "Small - dog under 10 kg / cat under 4 kg", medium: "Medium - dog 10 to under 25 kg / cat 4 to under 6 kg", large: "Large - dog 25 kg or more / cat 6 kg or more" }, need: needs,
  sensitivity: { no: "Not recorded yet", yes: "There is sensitivity", unsure: "Not clear yet" }
}
const profileLabels = { species:"Is your pet a dog or a cat?", age:"How old is your pet?", size:"How big is your pet?", need:"What do you want to prioritize?", sensitivity:"Does your pet need to avoid any ingredients?" }
export function find(profile, valid, p) {
  const explanation = p && (p.need === profile.need
    ? "Box suitable for the species and needs you choose. Please look at each item to check its suitability for your pet."
    : "This is another option according to the species and age of your pet. Read the label to check ingredients and serving sizes.")
  const supplies = ['play','feeding','clean'].includes(profile.need)
  const alternatives = shopURL({ group: 'supplies', species: profile.species, need: supplies ? profile.need : '' })
  const noMatch = profile.sensitivity !== 'no' && !supplies
    ? "When your baby needs to avoid ingredients or you're not sure what your baby is sensitive to, check the product label before choosing a food."
    : "You can view items by species and check each item's information."
  return `<div class="wrap inner">${heading('Find Your Box',"Find the right box for your pet","Answer 5 questions to get suggestions by species, age, size and needs.")}<div class="find-grid"><form action="/find-your-box#goi-y" class="panel form-stack"><p class="size-help">Store size guide: dogs - small under 10 kg, medium 10 to under 25 kg, large 25 kg or more; cats - small under 4 kg, medium 4 to under 6 kg, large 6 kg or more. Use current weight. These shopping categories are not healthy-weight targets. For accessories, compare neck, chest and body measurements with the product dimensions.</p>${Object.entries(profileOptions).map(([key,opt]) => select(key,profileLabels[key],opt,profile[key],"Select answer",true)).join('')}<button class="button primary">See suggestions ${icon('spark',19)}</button><a href="/shop">See the store for yourself ${icon('arrow',16)}</a></form><div id="goi-y" class="result">${valid ? (p ? `<div class="result-card"><h2>Recommended for your pet</h2><p>${e(explanation)}</p>${card(p)}</div>` : empty("There is no suitable box yet",noMatch,alternatives,"See suitable items")) : `<div class="panel find-prompt"><span class="value-icon">${icon('spark',25)}</span><h2>Your pet?s recommendations will appear here</h2><p>Find products suited to your pet. Check the label for ingredients, age and serving size.</p></div>`}</div></div></div>`
}
export function guidesPage(gs) {
  const [lead, ...posts] = gs
  return `<div class="wrap inner guide-index">${heading('Paw&Box',"Pet care guides","Practical guides to feeding, grooming, play and everyday care for dogs and cats.")}
    ${lead ? `<article class="panel guide-lead"><a class="guide-lead-media" href="/guides/${e(lead.slug)}" aria-label="Read ${e(lead.title)}">${photo(lead,'',true)}</a>
    <div class="guide-lead-copy">${guideMeta(lead)}<h2><a href="/guides/${e(lead.slug)}">${e(lead.title)}</a></h2><p>${e(lead.summary)}</p>${button('/guides/' + lead.slug,"Read the article")}</div></article>
    ${posts.length ? `<section class="guide-more"><h2>Explore articles</h2><div class="product-grid">${posts.map(articleCard).join('')}</div></section>` : ''}` : empty("There are no posts yet","You can see instructions on each product page.",'/shop',"Enter the store")}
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
  return `<div class="wrap inner">${crumb("Pet care guides",'/guides')}
    <article class="blog-post"><header class="reading blog-head">${guideMeta(g)}<h1>${e(g.title)}</h1><p>${e(g.summary)}</p></header>
    ${photo(g,'article-photo',true)}
    <div class="reading blog-body">
    ${sections.length > 1 ? `<nav class="blog-toc" aria-label="Table of contents"><strong>In this article</strong><ol>${sections.map(section => `<li><a href="#${section.id}">${e(section.text)}</a></li>`).join('')}</ol></nav>` : ''}
    ${blocks.map(block => {
      if (block.type === 'heading') return `<h2 id="${block.id}">${e(block.text)}</h2>`
      if (block.type === 'list') return `<ul>${block.items.map(item => `<li>${e(item)}</li>`).join('')}</ul>`
      return `<p>${e(block.text)}</p>`
    }).join('')}
    </div></article>
    ${related.length ? `<section class="guide-more"><h2>Read on</h2><div class="product-grid">${related.map(articleCard).join('')}</div></section>` : ''}
  </div>`
}
export function about(sent, error = '', data = {}) {
  return `<div class="wrap about-page"><section class="about-hero"><div class="about-hero-copy">${kicker('The Paw&Box story')}<h1>Small routines.<br><em>A lifetime of love.</em></h1><p>For muddy paws, curious whiskers and all the ordinary moments that make life with a pet extraordinary.</p><p>We bring thoughtful essentials and easier routines to the people who call their pets family.</p><div class="hero-actions">${button('/shop','Meet your next essentials')}${button('#our-story','Our story','outline')}</div></div><figure class="about-hero-image"><img src="/images/site/hero.jpg" alt="A golden retriever and tabby cat beside a Paw&Box care box" width="1200" height="900" fetchpriority="high"><figcaption>${icon('paw',20)} Made for life together.</figcaption></figure></section>
  <div class="about-values-strip" aria-label="Our values"><span>${icon('paw',22)} Pets are family</span><span>${icon('leaf',22)} Thoughtful everyday choices</span><span>${icon('box',22)} Care that fits your routine</span></div>
  <section id="our-story" class="about-story-section" data-about-reveal><div class="about-story-photo"><img src="/images/site/cat.jpg" alt="A cat enjoying a quiet moment at home" loading="lazy" width="800" height="800"><span class="about-photo-note">A happier everyday,<br>one little habit at a time.</span></div><div>${kicker('Where it began')}<h2>A simple idea.<br>A more caring everyday.</h2><p>Paw&amp;Box began with the idea of making everyday pet care simpler. Welcoming a dog or cat brings joy, but also a long list of decisions about food, grooming, play and supplies.</p><p>Our starting point was the care box: useful essentials brought together, with clear information about what each set contains. We wanted owners to feel prepared, whether they were welcoming their first pet or refreshing a familiar routine.</p><p>That idea grew into a collection of food, treats, hygiene products and accessories, alongside flexible refills and practical pet care guides. Today, our focus remains the same: less guesswork in shopping and more time together.</p></div></section>
  <section class="about-purpose" data-about-reveal><div>${kicker('What drives us')}<h2>Care is in the details.</h2><p>The right portion. A clean bowl. A favourite toy. A refill that arrives when it is needed. We believe consistent small actions are at the heart of thoughtful pet care.</p></div><div class="about-purpose-cards"><article><span>01 / OUR MISSION</span><h3>Make good routines easier.</h3><p>Bring useful products, understandable information and convenient shopping together so pet owners can make confident everyday choices.</p></article><article><span>02 / OUR VISION</span><h3>Grow alongside your family.</h3><p>Become a trusted companion for pet households in Vietnam, supporting the changing needs of dogs, cats and the people who care for them.</p></article></div></section>
  <section class="about-journey" data-about-reveal>${kicker('Our journey')}<h2>One idea, always growing.</h2><div class="about-journey-grid">${[['01','The first box','Organising everyday essentials into practical sets, with an emphasis on clear contents and straightforward usage.'],['02','A wider world of care','Growing the collection with individual food, treats, grooming supplies and accessories for different household routines.'],['03','Refills that fit','Introducing custom delivery intervals, with the freedom to adjust details, skip a delivery or end a subscription.'],['04','The next chapter','Building clearer product guidance, more helpful care resources and an easier shopping experience for every pet household.']].map(([n,title,text]) => `<article><span>${n}</span><h3>${title}</h3><p>${text}</p></article>`).join('')}</div></section>
  <section class="about-promises" data-about-reveal><div>${kicker('Our commitments')}<h2>What you can count on.</h2><p>Practical promises that guide the way we present products and look after our customers.</p></div><div class="about-promise-grid">${[['info','Clarity before checkout','Clear prices, pack sizes, ingredients or materials, product instructions and availability to help you compare.'],['paw','Your pet comes first','Guidance by species, age and size, with attention to individual needs and product suitability.'],['delivery','Convenience that matters','Delivery within one hour in Hanoi and two to three days in other provinces, plus flexible refill schedules.'],['chat','People ready to help','Support for product questions, order enquiries and return requests through Zalo, phone and our contact form.'],['privacy','Respect for your information','Customer details handled in line with our privacy policy, with account tools to manage personal information.'],['book','Knowledge for everyday care','Practical guides on feeding, grooming, play and comfortable living spaces for dogs and cats.']].map(([glyph,title,text]) => `<article>${icon(glyph,28)}<h3>${title}</h3><p>${text}</p></article>`).join('')}</div></section>
<section class="about-selection" data-about-reveal><div><span class="kicker">Behind every choice</span><h2>Useful products.<br>Information that makes sense.</h2><p>A useful collection needs to be easy to navigate, compare and bring into an existing routine. We organise essentials around real activities: preparing meals, keeping coats clean, making time for play and maintaining a comfortable home.</p><p>Customers can browse individual items or choose a coordinated box. Product pages bring pack sizes, ingredients or materials and care instructions together, making it easier to understand how an item fits your household.</p></div><div class="about-selection-steps"><article><span>01</span><div><h3>Start with your pet</h3><p>Species, life stage, size and sensitivities guide the selection. Our box finder helps narrow the collection; the product label helps confirm suitability.</p></div></article><article><span>02</span><div><h3>Compare the details</h3><p>Compare quantities, dimensions and usage. Measure your pet before choosing accessories and check ingredients when introducing unfamiliar foods.</p></div></article><article><span>03</span><div><h3>Build a repeatable routine</h3><p>Introduce new items gradually and observe your pet. Replenish the essentials you use regularly and adjust quantities as routines change.</p></div></article></div></section>
<section class="about-service" data-about-reveal><span class="kicker">From first visit to next refill</span><h2>A little support at every step.</h2><div class="about-service-grid"><article><h3>Before you order</h3><p>Browse by need, read pet care guides and ask about pack sizes, materials or product usage. Our assistant helps you find catalog information and understand store policies.</p><p>Individual health concerns need a veterinarian's assessment. We focus on helping you understand the products and services available in our store.</p></article><article><h3>While your order travels</h3><p>Keep your order code and use order tracking with your checkout phone number to see the recorded order and payment status without signing in.</p><p>For delivery enquiries or an item problem, send your order code to our team so we can identify the purchase and help with the next step.</p></article><article><h3>When routines change</h3><p>Refills offer a delivery rhythm you choose for eligible products. Update delivery details, skip a cycle or cancel future refills from your subscription page.</p><p>Review quantities and suitability as your pet grows. A flexible schedule should follow your household's needs rather than become another task to manage.</p></article></div></section>
<section class="about-future" data-about-reveal><span class="kicker">Looking ahead</span><h2>Growing with purpose.</h2><p>We want Paw&amp;Box to be useful from the first welcome-home box to the familiar supplies a household orders again and again. Our next chapter is about expanding carefully, explaining clearly and listening to the people who shop with us.</p><div class="about-future-grid"><article><h3>A considered collection</h3><p>Develop a balanced range across food, play, grooming and household care, with practical options for different pets and daily routines.</p></article><article><h3>Better guidance</h3><p>Improve descriptions, size information and pet care resources so customers can compare options with less guesswork.</p></article><article><h3>More flexible service</h3><p>Make tracking, customer support and recurring deliveries easier to manage as family routines and pet needs change.</p></article></div></section>

  <section class="about-invitation" data-about-reveal><span>${icon('paw',42)}</span><h2>Your routine. Their happy place.</h2><p>Find a box for your pet, replenish the essentials or discover a new way to make everyday care easier.</p><div class="hero-actions">${button('/find-your-box','Find your box','primary','spark')}${button('/subscription','Explore refill subscriptions','outline')}</div></section>
  <section class="about-contact" data-about-reveal><div>${kicker('Let’s talk')}<h2>A little help goes a long way.</h2><p>Not sure where to start? Tell us about your pet or send your order code and we will help with the next step.</p><a href="https://zalo.me/0338730860" target="_blank" rel="noopener noreferrer">Chat on Zalo ${icon('arrow',18)}</a><a href="tel:0338730860">Call 0338 730 860 ${icon('arrow',18)}</a></div><form id="lien-he" method="post" action="/contact#lien-he" class="panel form-stack"><h2>Send us a message</h2>${notice(sent ? 'Paw&Box has noted your feedback.' : error, sent ? 'success' : 'error')}${input('name','Your name',data.name,'required maxlength="120" autocomplete="name"')}${input('email','Email',data.email,'type="email" required maxlength="200" autocomplete="email"')}${textarea('message','How can we help?',data.message,'required maxlength="3000" rows="4"')}<button class="button primary">Send message ${icon('arrow',18)}</button></form></section></div>`
}

export function policies() {
  return `<div class="wrap inner">${heading("Support","Store policy","Delivery, returns and privacy at Paw&Box.")}<div class="reading policy"><section class="panel" id="van-chuyen"><h2>Delivery</h2><p>Delivery costs 30,000 VND. Orders of 350,000 VND or more qualify for free delivery. View your order status in your account.</p></section><section class="panel" id="doi-tra"><h2>Return</h2><p>For a return request, contact our team with your order code and details of the item. We will review your request and guide you through the next steps.</p><a href="/about#lien-he">Send feedback</a></section><section class="panel" id="rieng-tu"><h2>Privacy</h2><p>The website uses cookies to maintain shopping carts and login sessions. The account stores the name and email to identify the user. If you use Google or Facebook, the website stores an identifier to identify the linked account. We store delivery details and order notes to manage your purchases and provide customer support. The response form saves name, email, and content. Register for periodic delivery to save name, phone number, product, address and delivery cycle. You can edit or cancel your subscription in your account.</p><a href="/about#lien-he">Contact about submitted data</a></section></div></div>`
}
const totalsBlock = (t, cart, showItems = false) => `${showItems ? `<ul class="order-items">${cart.map(p => `<li><span>${e(p.name)} × ${p.quantity}</span><strong>${money(p.price * p.quantity)}</strong></li>`).join('')}</ul>` : ''}<dl class="totals"><div><dt>Subtotal</dt><dd>${money(t.subtotal)}</dd></div><div><dt>Delivery fee</dt><dd>${t.shipping ? money(t.shipping) : "Free"}</dd></div><div><dt>Total</dt><dd>${money(t.total)}</dd></div></dl>`
export function cart(items, t, error) {
  const canOrder = items.every(p => p.active && p.quantity <= p.stock)
  return `<div class="wrap inner">${heading('',"Shopping cart","Review selected items and delivery costs.")}${notice(error,'error')}${items.length ? `<div class="checkout-grid"><section class="panel cart-items">${items.map(p => `<article class="cart-row">${photo(p)}<div><h2>${p.active ? `<a href="/shop/${e(p.slug)}">${e(p.name)}</a>` : e(p.name)}</h2><p>${displayPrice(p)}</p>${!p.active || p.quantity > p.stock ? notice(p.active && p.stock ? "Only " + p.stock + " product." : "The product cannot be ordered at this time.",'error') : ''}</div><form class="quantity-form" method="post" action="/cart"><input name="slug" type="hidden" value="${e(p.slug)}"><label><span>Quantity</span><input aria-label="Quantity of ${e(p.name)}" type="number" min="1" max="${Math.min(99,Math.max(p.stock,p.quantity))}" name="quantity" value="${p.quantity}" required></label><button type="submit" name="action" value="set" class="plain">Update</button><button type="submit" name="action" value="remove" class="plain remove" formnovalidate>Delete</button></form><strong class="line-price">${money(p.price * p.quantity)}</strong></article>`).join('')}</section><aside class="panel summary"><h2>Order summary</h2>${totalsBlock(t,items)}${canOrder ? button('/checkout',"Go to checkout") : notice("Update quantities for unavailable items.",'error')}<a href="/shop">Continue shopping</a></aside></div>` : empty("Your cart is empty","Explore boxes, retail items and refills for your pet.",'/shop',"Go to the store",'bag')}</div>`
}
export function checkout(items, t, form = {}, error = '', user, cards = []) {
  return `<div class="wrap inner">${heading('',"Order","Review your order and enter your delivery details.")}<div class="checkout-grid"><form action="/checkout" method="post" class="panel form-stack"><h2>Delivery information</h2>${user ? '' : "<p class=\"auth-hint\"><a href=\"/account/login?next=%2Fcheckout\">Sign in</a> to save the order to your purchase history.</p>"}${notice(error,'error')}${input('name',"Full name",form.name,'required maxlength="120" autocomplete="name"')}${input('phone',"Phone number",form.phone,'type="tel" required maxlength="20" autocomplete="tel"')}${textarea('address',"Address",form.address,'rows="2" required maxlength="350" autocomplete="street-address"')}${textarea('note',"Notes (optional)",form.note,'rows="3" maxlength="1000"')}${paymentFields(cards, user)}<label class="checkbox"><input type="checkbox" name="policy" value="yes" ${form.policy === 'yes' ? 'checked' : ''} required><span>I have read <a href="/policies" target="_blank" rel="noopener">delivery, return and privacy policies</a>.</span></label><button class="button primary">Place order ${icon('arrow',18)}</button></form><aside class="panel summary"><h2>Your order</h2>${totalsBlock(t,items,true)}<a href="/cart">Return to cart</a></aside></div></div>`
}
export const orderStates = { received: "Noted", confirmed:"Confirmed", completed:"Completed" }
export function trackOrder(form = {}, order = null, error = '') {
  const stages = [['received','Order received'],['confirmed','Preparing your order'],['completed','Completed']]
  const current = order ? stages.findIndex(([key]) => key === order.status) : -1
  return `<div class="wrap inner"><div class="reading">${heading('', 'Track your order', 'Enter your order code and the phone number used at checkout.')}<form method="post" action="/track-order" class="panel form-stack">${notice(error,'error')}${input('code','Order code',form.code,'required maxlength="40" placeholder="PB-123ABC456DEF" autocomplete="off"')}${input('phone','Phone number',form.phone,'required type="tel" maxlength="30" autocomplete="tel"')}<button class="button primary">Find order ${icon('search',18)}</button></form>${order ? `<section class="panel report-panel" aria-live="polite"><h2>Order ${e(order.code)}</h2><p>Placed: ${e(accountDate(order.created))}</p><ol>${stages.map(([key,label],i) => `<li ${i === current ? 'aria-current="step"' : ''}>${e(label)}${i === current ? ' — Current status' : i < current ? ' — Done' : ''}</li>`).join('')}</ol><h3>Payment</h3>${paymentSummary(order)}<h3>Delivery</h3><p>${order.status === 'completed' ? 'Order processing is complete. Contact the store for delivery confirmation.' : order.status === 'confirmed' ? 'Your order is confirmed and being prepared. Contact the store for dispatch updates.' : 'Your order is awaiting confirmation.'}</p><p>Delivery service: within 1 hour in Hanoi; 2&ndash;3 days in other provinces.</p>${totalsBlock(order,order.items,true)}<p><a href="https://zalo.me/0338730860" target="_blank" rel="noopener noreferrer">Contact us on Zalo</a> or <a href="tel:0338730860">0338 730 860</a> with your order code.</p></section>` : ''}</div></div>`
}
export function order(o, user) {
  return `<div class="wrap inner"><div class="reading order"><div class="empty panel"><span class="value-icon">${icon('check',28)}</span><h1>Your order has been received</h1><p>Order code <strong>${e(o.code)}</strong> · ${e(orderStates[o.status])}</p>${paymentSummary(o)}${totalsBlock(o,o.items,true)}${bankTransfer(o)}${o.address ? `<p class="shipping-address"><strong>Delivery address</strong><br>${e(o.address)}</p>` : ''}
  <p><a href="/about#lien-he">Contact support</a> and attach the order code.</p><div class="hero-actions">${user ? button('/account',"View purchase history") : button('/account/login',"Save order to your account")}${button('/shop',"Back to the shop",'outline')}</div></div></div></div>`
}
export const notFound = (sub = "The path may have changed.") => `<div class="wrap inner">${empty("The page cannot be opened",sub,'/',"Back to home page",'faq')}</div>`
export function login(error) {
  return `<div class="wrap inner">${heading('Paw&Box',"Login admin")}<form method="post" action="/admin/login" class="panel form-stack login">${notice(error,'error')}${input('password',"Password", '', 'type="password" required autocomplete="current-password" maxlength="300"')}<button class="button primary">Sign in ${icon('arrow',18)}</button></form></div>`
}
const activeField = active => `<label class="checkbox"><input type="checkbox" name="active" value="yes" ${active ? 'checked' : ''}> Shown on store</label>`
const imageField = image => `<label class="image-picker">Product photo<input type="file" name="imageFile" accept="image/jpeg,image/png,image/webp" data-image-upload ${image ? '' : 'required'}><small>JPG, PNG or WebP · up to 5 MB. ${image ? "Leave blank to keep the current photo." : "Select photo from device."}</small><img data-image-preview src="${e(image || '')}" alt="Preview photos" ${image ? '' : 'hidden'} style="max-width:240px;max-height:180px;object-fit:contain"></label>`
const productForm = (p = {}, editing = Boolean(p.slug)) => `<form class="form-stack" method="post" enctype="multipart/form-data" action="/admin/products"><div class="admin-fields">${input('slug',"Product code",p.slug,'required pattern="[a-z0-9]+(-[a-z0-9]+)*" ' + (editing ? 'readonly' : ''))}${input('name',"Product name",p.name,'required maxlength="150"')}${select('species',"Pets",speciesNames,p.species)}${select('group',"Product group",catalogGroups,groupOf(p))}${select('kind',"Product type",kinds,p.kind)}${select('need',"Demand",needs,p.need)}${select('stage',"Food intake phase",foodStages,p.stage || '')}${input('price',"Price (VND)",p.price,'required type="number" min="0" max="100000000"')}${input('stock',"Inventory",p.stock,'required type="number" min="0" max="100000"')}${imageField(p.image)}${input('badge',"Product label",p.badge,'maxlength="100"')}${input('related',"Related product codes (separated by commas)",p.related?.join(', '))}</div>${textarea('description',"Description",p.description,'required rows="2"')}${textarea('items',"One item per line according to the form Name | Quantity | Ingredients or materials | How to use",p.items?.map(item => item.join(' | ')).join('\n'),'required rows="4"')}${textarea('usage',"Objects and usage",p.usage,'required rows="2"')}${textarea('caution',"Note",p.caution,'required rows="2"')}${textarea('detail_description',"Detailed description",p.details?.description,'rows="3" maxlength="4000"')}${textarea('detail_ingredients',"Ingredients (one item per line)",p.details?.ingredients?.join('\n'),'rows="4" maxlength="4000"')}${textarea('detail_highlights',"Key features (one per line)",p.details?.highlights?.join('\n'),'rows="4" maxlength="4000"')}${textarea('detail_benefits',"Benefits (one per line)",p.details?.benefits?.join('\n'),'rows="4" maxlength="4000"')}${textarea('detail_care',"Detailed instructions for use and storage",p.details?.care,'rows="3" maxlength="4000"')}${activeField(p.active ?? true)}<label class="checkbox"><input type="checkbox" name="recurring" value="yes" ${p.recurring ? 'checked' : ''}> Offer recurring delivery</label><button class="button primary">Save product</button></form>`
const guideForm = (g = {}) => `<form class="form-stack" method="post" enctype="multipart/form-data" action="/admin/guides"><div class="admin-fields">${input('slug',"Article code",g.slug,'required pattern="[a-z0-9]+(-[a-z0-9]+)*" ' + (g.slug ? 'readonly' : ''))}${input('title',"Title",g.title,'required')}${input('tag',"Topic",g.tag,'required')}${imageField(g.image)}</div>${textarea('summary',"Summary",g.summary,'required rows="2"')}${textarea('content',"Article content. Start headings with ## and bullet points with -.",g.content,'required rows="14"')}${activeField(g.active ?? true)}<button class="button primary">Save article</button></form>`
const fold = (title, body) => `<details class="panel admin-fold"><summary>${title}</summary>${body}</details>`
const subscriptionLabel = row => row.status === 'cancelled' ? "Canceled" : ({ pending: 'Not completed', shipping: 'Out for delivery', completed: 'Completed' }[row.fulfillment_status] || 'Not completed')
const subscriptionProduct = row => row.product_name + ' · ' + speciesNames[row.species]
const subscriptionMessages = { created: "Register for periodic delivery has been saved.", cancelled: "All future refill deliveries have been cancelled.", skipped: "This refill has been skipped. Your next delivery date has been updated; your subscription remains active.", updated: "Registration updated.",
  'card-added': "Card saved.", 'card-removed': "Tag removed.", 'card-selected': "Payment card selected." }
const refillDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })
function refillSchedule(row) {
  if (row.status !== 'requested' || !Number.isFinite(row.next_at)) return ''
  const date = new Date(row.next_at)
  const hours = Math.ceil((row.next_at - Date.now()) / 3600000)
  const remaining = hours <= 0 ? "The scheduled date has arrived" : "Also " + (hours >= 24 ? Math.floor(hours / 24) + " day " : '') + (hours % 24 || (hours < 24 ? hours : 0)) + " hour"
  return `<p class="refill-schedule"><strong data-refill-time="${row.next_at}">${remaining}</strong><br>Expected delivery <time datetime="${date.toISOString()}">${refillDate.format(date)}</time></p>`
}

const cardLogo = id => id === 'visa' ? '<span class="card-logo visa" aria-label="Visa">VISA</span>' :
  '<span class="card-logo mastercard" aria-label="Mastercard"><i></i><i></i></span>'
const paymentSummary = row => `<p class="payment-summary">${row.payment_method === 'bank' ? 'Bank transfer' : row.payment_method === 'card' ? 'Card' : 'Cash on delivery (COD)'} · ${row.payment_status === 'paid' ? 'Paid' : 'Awaiting payment'}</p>`
function bankTransfer(row) {
  if (row.payment_method !== 'bank' || row.payment_status === 'paid') return ''
  const qr = "/order/" + encodeURIComponent(row.code) + "/payment-qr"
  return `<section class="bank-transfer" aria-labelledby="bank-transfer-title"><h2 id="bank-transfer-title">Scan to pay</h2><div class="transfer-card"><div class="transfer-bank-name">TECHCOMBANK</div><a class="bank-qr" href="${e(qr)}" target="_blank" rel="noopener" aria-label="Open bank transfer QR"><img src="${e(qr)}" alt="Techcombank transfer QR for NGUYEN DUC DUONG" width="480" height="480"></a><div class="transfer-card-footer"><strong>VietQR</strong><span>Bank transfer</span></div></div><p class="transfer-recipient"><strong>NGUYEN DUC DUONG</strong><span>1904 0109 9460 12</span></p><dl class="transfer-details"><div><dt>Amount</dt><dd class="transfer-amount">${money(row.total)}</dd></div><div><dt>Reference</dt><dd>${e(row.code)}</dd></div></dl><a class="transfer-download" href="${e(qr)}?download=1" download>Download QR</a><p class="transfer-note">Amount and reference are prefilled. Check the details in your banking app. Payment awaits store confirmation.</p></section>`
}
const refillPaymentSummary = row => {
  if (row.payment_method !== 'card') return '<p class="payment-summary">Cash on delivery (COD)</p>'
  const state = row.payment_status === 'paid' ? 'Payment successful' : row.payment_status === 'failed' ? 'Payment failed' : Number.isFinite(row.next_at) && row.next_at > Date.now() ? 'Scheduled for the refill date' : 'Awaiting payment result'
  return `<p class="payment-summary${row.payment_status === 'failed' ? ' payment-failed' : ''}">${row.payment_status === 'failed' ? icon('caution',18) : ''}<span>Card &middot; ${state}</span></p>`
}
const supportedCards = () => `<div class="supported-cards"><strong>Accepted cards</strong><div>${cardLogo('visa')}${cardLogo('mastercard')}</div><p>Visa and Mastercard debit or credit cards. Other networks and domestic ATM-only cards are not supported. Add your card number, expiry date and 3-digit security code.</p></div>`
function paymentFields(cards, user, refill = false) {
  return `<fieldset class="payment-choice"><legend>Payment method</legend>${supportedCards()}
    <label><input type="radio" name="payment_method" value="cod" checked> Cash on delivery (COD) — pay when you receive your order</label>
    ${refill ? '' : `<label><input type="radio" name="payment_method" value="bank"> Bank transfer (QR)</label><p data-payment-bank hidden>Transfer details will appear after you place your order. Include your order code in the transfer reference.</p>`}
    <label><input type="radio" name="payment_method" value="card"> Payment card</label>
    <div data-payment-cards hidden><div data-card-options>${cards.map(saved => `<label class="payment-card-option">${cardLogo(saved.card_id)}<input type="radio" name="payment_card" value="${saved.card_id}" ${saved.selected ? 'checked' : ''}>${e(demoCardTypes[saved.card_id].label)} •••• <span data-card-last4>${e(saved.last4 || demoCardTypes[saved.card_id].number.slice(-4))}</span></label>`).join('')}</div>
    <button type="button" class="button outline" data-payment-add>Add a card</button></div>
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
const demoCard = cards => `<section class="panel demo-wallet" id="the-mau"><h2>Payment card</h2>${supportedCards()}
  <p>Manage cards and choose payment method for refill deliveries.</p>
  <button type="button" class="button outline" data-open-card>Add a card</button><dialog class="card-dialog"><button type="button" class="icon-button" data-close-card aria-label="Close">×</button><h3>Add a card</h3>
    <form class="form-stack" method="post" action="/subscription/demo-card" data-demo-card autocomplete="off">
      <input type="hidden" name="action" value="add"><input type="hidden" name="card"><input type="hidden" name="last4">
      <label class="field"><span>Card number</span><input type="text" data-pan autocomplete="cc-number" inputmode="numeric" pattern="[0-9 ]*" maxlength="23" placeholder="0000 0000 0000 0000" required></label>
      <div data-card-brand></div><div class="demo-card-fields">
        <label class="field"><span>Expiry date</span><input type="text" data-expiry lang="en" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="cc-exp" aria-label="Expiry date MM/YY" inputmode="numeric" maxlength="5" placeholder="MM/YY" required></label>
        <label class="field"><span>CVV</span><input type="password" data-cvv autocomplete="cc-csc" inputmode="numeric" pattern="[0-9]*" maxlength="3" placeholder="123" required></label>
      </div>
      <p class="error" data-demo-card-error role="alert" hidden></p>
      <button class="button primary" data-save-demo-card disabled>Save card</button>
    </form>
  </dialog>
  <div class="demo-saved"><h3>Saved card</h3>${cards.length ? cards.map(saved => {
    const card = demoCardTypes[saved.card_id]
    if (!card) return ''
    return `<article class="demo-saved-card"><div>${cardLogo(saved.card_id)}<strong>${e(card.label)}</strong><p class="demo-card-mask">•••• •••• •••• ${e(saved.last4 || card.number.slice(-4))}</p></div>
    <form method="post" action="/subscription/demo-card"><input type="hidden" name="card" value="${e(saved.card_id)}">
    ${saved.selected ? "<span class=\"admin-status confirmed\">Selecting</span>" : "<button class=\"button outline\" name=\"action\" value=\"select\">Select payment</button>"}
    <button class="plain remove" name="action" value="remove">Delete</button></form></article>`
  }).join('') : "<p>You have not added any tags yet.</p>"}</div></section>`
export function subscriptions(products, rows, form, status, error, user, loginHref, demoCards) {
  const productOptions = Object.fromEntries(products.map(p => [p.slug, p.name + ' · ' + speciesNames[p.species] + ' · ' + money(p.price)]))
  return `<div class="wrap inner">${heading("Flexible options","Subscriptions","Select the meal box or refill package and delivery rhythm you want to try.")}<div class="find-grid">
    ${user ? `<form class="panel form-stack" method="post" action="/subscription"><h2>Sign up for regular delivery</h2>${notice(error,'error')}
    ${products.length ? `${select('slug',"Products",productOptions,form.slug,"Select product",true)}${input('interval',"Refill every (days)",form.interval || 14,'required type="number" min="1" max="365" step="1"')}<p>Choose 1 to 365 days between deliveries.</p>
    ${input('name',"Your name",form.name,'required maxlength="120" autocomplete="name"')}${input('phone',"Phone number",form.phone,'type="tel" required maxlength="20" autocomplete="tel"')}
    ${textarea('address',"Refill delivery address",form.address,'required rows="2" maxlength="350" autocomplete="shipping street-address"')}
    ${paymentFields(demoCards, user, true)}<label class="checkbox"><input type="checkbox" name="policy" value="yes" ${form.policy === 'yes' ? 'checked' : ''} required><span>I have read <a href="/policies#rieng-tu">privacy policy</a> and agree to save registration information.</span></label>
    <button class="button primary">Save registration ${icon('arrow',18)}</button>` : "<p>There are currently no products for regular delivery.</p>"}</form>` :
    `<section class="panel form-stack"><h2>Manage refills by account</h2><p>Sign in to save delivery addresses, redeem cycles, and track subscriptions on other devices.</p>${button(loginHref,"Login to register")}</section>`}
    <section class="panel subscription-list" id="dang-ky-cua-ban"><h2>Your registration</h2>${notice(typeof status === 'string' && Object.hasOwn(subscriptionMessages,status) ? subscriptionMessages[status] : '', 'success')}
    ${rows.length ? rows.map(row => `<article class="subscription-entry"><div><h3>${e(subscriptionProduct(row))}</h3><p>${e('Every ' + row.interval_days + (Number(row.interval_days) === 1 ? ' day' : ' days'))} · ${e(subscriptionLabel(row))}</p><p class="subscription-code">${e(row.code)}</p><p>${e(row.phone || "No phone number yet")}</p><p class="shipping-address">${row.address ? e(row.address) : "No delivery address yet"}</p>${refillSchedule(row)}${refillPaymentSummary(row)}</div>
      ${user && row.status === 'requested' ? `<details class="subscription-edit"><summary>Edit refill delivery information</summary>
      <form class="form-stack" method="post" action="/subscription/edit"><input type="hidden" name="code" value="${e(row.code)}">
      ${input('phone',"Phone number",row.phone,'type="tel" required maxlength="20" autocomplete="tel"')}
      ${textarea('address',"Refill delivery address",row.address,'required rows="2" maxlength="350" autocomplete="shipping street-address"')}
      ${input('interval',"Refill every (days)",row.interval_days,'required type="number" min="1" max="365" step="1"')}
      <button class="button primary">Save changes</button></form></details>
      ${row.fulfillment_status !== 'shipping' && Number.isFinite(row.next_at) ? `<form method="post" action="/subscription/skip"><input type="hidden" name="code" value="${e(row.code)}"><input type="hidden" name="next_at" value="${row.next_at}"><p>Skip this delivery and move the next refill forward by one cycle. Card payment is scheduled for the new refill date.</p><button class="button outline">Skip this refill</button></form>` : ''}<details class="subscription-edit"><summary>Cancel all future refills</summary><p>This ends your recurring delivery schedule. Any payment already made must be resolved with the store.</p><form method="post" action="/subscription/cancel"><input type="hidden" name="code" value="${e(row.code)}"><button class="plain remove" aria-label="Cancel subscription for ${e(subscriptionProduct(row))}">Cancel subscription permanently</button></form></details>` : ''}</article>`).join('') : "<p>You have not signed up for regular delivery yet.</p>"}</section></div></div>`
}
export function accountAuth(mode, form, message, providers) {
  const register = mode === 'register'
  const title = register ? "Create a Paw&Box account" : "Log in to Paw&Box"
  const query = '?' + new URLSearchParams({ next: form.next || '/account' })
  return `<div class="wrap inner"><div class="auth-view">${heading("Account",title,"View your purchases and manage refill delivery schedules across your devices.")}
    <div class="panel">
    <form class="form-stack" method="post" action="/account/${mode}"><input type="hidden" name="next" value="${e(form.next)}">${notice(message,'error')}
      ${register ? input('name',"Full name",form.name,'required maxlength="120" autocomplete="name"') : ''}
      ${input('email','Email',form.email,'type="email" required maxlength="200" autocomplete="username"')}
      ${input('password',"Password",'','type="password" required minlength="10" maxlength="128" autocomplete="' + (register ? 'new-password' : 'current-password') + '"')}
      ${register ? "<p class=\"auth-hint\">Use a password with at least 10 characters.</p>" : ''}
      <button class="button primary">${register ? "Create an account" : "Sign in"} ${icon('arrow',18)}</button>
    </form>
    ${providers.length ? `<div class="social-auth"><p>Or continue with</p>${providers.map(({key,label}) => `<a class="button outline" href="/auth/${key}${e(query)}">${e(label)}</a>`).join('')}</div>` : ''}
    <p class="auth-switch">${register ? "Already have an account?" : "Don't have an account yet?"} <a href="/account/${register ? 'login' : 'register'}${e(query)}">${register ? "Sign in" : "Create an account"}</a></p>
    </div></div></div>`
}
const accountDate = date => new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh' })
  .format(new Date(date.replace(' ', 'T') + 'Z'))
export function account(user, orders, providers, connected, error, linked) {
  return `<div class="wrap inner">${heading("Account","Your account")}<div class="account-grid">
    <aside class="panel form-stack"><h2>${e(user.name)}</h2>${user.email ? `<p class="account-email">${e(user.email)}</p>` : ''}
    ${button('/subscription',"Manage refills")}${button('/account/settings',"Account settings",'outline')}<form method="post" action="/account/logout"><button class="button outline">Sign out</button></form>
    ${notice(error,'error')}${linked ? notice("Account linked.",'success') : ''}
    ${providers.length ? `<div class="account-connections"><h3>Login method</h3>${providers.map(({key,label}) => connected.has(key)
      ? `<p>${e(label)} · Linked</p>`
      : `<form method="post" action="/account/connect/${key}"><button class="button outline">Link ${e(label)}</button></form>`).join('')}</div>` : ''}
    </aside><section class="panel account-orders"><h2>Purchase history</h2>${orders.length ? orders.map(o => `<a class="history-row" href="/order/${e(o.code)}">
      <div><strong>${e(o.code)}</strong><p>${e(accountDate(o.created))} · ${e(orderStates[o.status])}</p>${paymentSummary(o)}<p>${o.items.map(item => e(item.name) + " × " + item.quantity).join(', ')}</p></div><span>${money(o.total)} ${icon('chevron',18)}</span></a>`).join('') :
      `<p>You don't have any orders yet.</p>${button('/shop',"Explore the store",'outline')}`}</section></div></div>`
}
export function accountSettings(name, hasPassword, saved, error, cards) {
  return `<div class="wrap inner">${crumb("Account",'/account')}${heading('',"Account settings")}
    ${notice(error,'error')}${saved === 'name' ? notice("Name updated.",'success') : ''}
    ${saved === 'password' ? notice("Changed password and logged out other sessions.",'success') : ''}
    <div class="find-grid"><form class="panel form-stack" method="post" action="/account/settings/name">
    <h2>Display name</h2>${input('name',"Full name",name,'required maxlength="120" autocomplete="name"')}
    <button class="button primary">Save name</button></form>
    ${hasPassword ? `<form class="panel form-stack" method="post" action="/account/settings/password"><h2>Change password</h2>
    ${input('current',"Current password",'','type="password" required maxlength="128" autocomplete="current-password"')}
    ${input('password',"New password",'','type="password" required minlength="10" maxlength="128" autocomplete="new-password"')}
    ${input('confirmation',"Re-enter the new password",'','type="password" required minlength="10" maxlength="128" autocomplete="new-password"')}
    <button class="button primary">Change password</button></form>` :
    "<section class=\"panel\"><h2>Password</h2><p>Login account via Google or Facebook. Change your password at the service you are using.</p></section>"}
    </div>${demoCard(cards)}</div>`
}
export const adminReports = r => {
  const filter = `<form class="panel report-filter" action="/admin/reports"><label class="field"><span>From</span><input type="date" name="from" value="${e(r.start)}" required></label><label class="field"><span>To</span><input type="date" name="to" value="${e(r.end)}" required></label><button class="button primary">Apply dates</button><a href="/admin/reports">Last 30 days</a></form>`
  if (r.error) return filter + `<p role="alert">${e(r.error)}</p>`
  const max = Math.max(1, ...r.chart.map(b => b.revenue))
  return `<section><h2>Management reports</h2>${filter}<p class="muted">Dates use Vietnam time. Revenue includes paid orders and shipping, grouped by order date. Best sellers count items in paid orders.</p><div class="report-stats">${[['Revenue received',money(r.revenue)],['Orders',r.count],['Paid orders',r.paidCount],['Awaiting payment',money(r.unpaidTotal)]].map(([label,value]) => `<article class="panel"><span>${label}</span><strong>${value}</strong></article>`).join('')}</div><section class="panel report-panel"><h3>Revenue by ${r.monthly ? 'month' : 'day'}</h3>${r.paidCount ? `<div class="revenue-chart" role="list" aria-label="Revenue chart">${r.chart.map(b => `<div class="revenue-column" role="listitem" tabindex="0" aria-label="${e(b.date)}: ${money(b.revenue)}"><span class="revenue-bar" style="height:${Math.max(1,b.revenue/max*160)}px"></span><small>${e(b.date.slice(r.monthly ? 0 : 5))}</small><span class="revenue-tooltip">${e(b.date)}<br>${money(b.revenue)}</span></div>`).join('')}</div>` : '<p>No paid orders in this period.</p>'}</section><section class="panel report-panel"><h3>Top 10 best-selling products</h3><div class="report-table-wrap"><table class="report-table"><thead><tr><th>Product</th><th>Units sold</th><th>Item revenue</th></tr></thead><tbody>${r.products.map(p => `<tr><td>${e(p.name)}</td><td>${p.quantity}</td><td>${money(p.revenue)}</td></tr>`).join('') || '<tr><td colspan="3">No product sales in this period.</td></tr>'}</tbody></table></div></section><section class="panel report-panel"><h3>Unpaid orders (${r.pending.length})</h3><div class="report-table-wrap"><table class="report-table"><thead><tr><th>Order</th><th>Customer</th><th>Method</th><th>Total</th></tr></thead><tbody>${r.pending.map(o => `<tr><td><a href="/admin/orders?q=${encodeURIComponent(o.code)}">${e(o.code)}</a></td><td>${e(o.name)}</td><td>${e(o.payment_method === 'bank' ? 'Bank transfer' : o.payment_method === 'card' ? 'Card' : 'COD')}</td><td>${money(o.total)}</td></tr>`).join('') || '<tr><td colspan="4">No unpaid orders in this period.</td></tr>'}</tbody></table></div></section></section>`
}
export const adminTitles = { reports: "Management reports", products: "Product management", orders: "Order management", refills: "Manage refill orders", guides: "Manage handbook articles" }
export function adminShell(tab, content, saved, error) {
  return `<div class="wrap inner admin">${heading("Paw&Box Administration",adminTitles[tab])}
    <nav class="admin-nav" aria-label="Admin navigation">${Object.entries(adminTitles).map(([key,label]) => `<a class="chip ${key===tab ? 'selected' : ''}" href="/admin/${key}"${key===tab ? ' aria-current="page"' : ''}>${e(label)}</a>`).join('')}<form method="post" action="/admin/logout"><button class="button outline">Sign out</button></form></nav>
    ${notice(error || (saved ? "Changes saved." : ''), error ? 'error' : 'success')}${content}</div>`
}
export const adminProducts = (ps, filters) => `<section id="san-pham"><div class="admin-toolbar"><h2>Products and inventory</h2>${button('/admin/products/new',"Add products",'primary','plus')}</div>
  <form class="panel admin-filters" method="get" action="/admin/products">
    ${input('q',"Search by name or code",filters.q,"type=\"search\" placeholder=\"Product name or code\"")}
    ${select('group',"Product group",catalogGroups,filters.group,"All groups")}
    <button class="button primary">Filter</button>${(filters.q || filters.group) ? button('/admin/products',"Clear filtering",'outline',null) : ''}
  </form><p class="admin-result-count">${ps.length} product</p>
  ${ps.length ? `<div class="product-grid admin-product-grid">${ps.map(p => `<article class="panel admin-product-card">
    <a href="/admin/products/edit/${e(p.slug)}" aria-label="Edit ${e(p.name)} · ${e(speciesNames[p.species])}">${photo(p)}</a>
    <div><p class="card-meta">${e(catalogGroups[groupOf(p)])} · ${e(speciesNames[p.species])}</p><h3>${e(p.name)}</h3><p class="admin-sku">${e(p.slug)}</p>
    <dl><div><dt>Listed price</dt><dd>${money(p.price)}</dd></div><div><dt>Inventory</dt><dd>${p.stock}</dd></div></dl>
    <div class="admin-card-actions"><span class="admin-status ${p.active ? 'confirmed' : ''}">${p.active ? "Showing" : "Hidden"}</span>${button('/admin/products/edit/' + p.slug,"Edit",'outline',null)}</div></div></article>`).join('')}</div>` :
    empty("No products found","Try a different name, code, or group.",'/admin/products',"Clear filter",'search')}</section>`
export const adminEditProduct = (p, editing) => `<section class="panel admin-editor"><div class="admin-toolbar"><h2>${editing ? "Edit " + e(p.name) : "Add products"}</h2>${button('/admin/products',"About the list",'outline',null)}</div>${productForm(p, editing)}</section>`
export const adminGuides = gs => `<section id="bai-viet"><div class="admin-toolbar"><h2>Guides article</h2>${button('/admin/guides/new',"Add articles",'primary','plus')}</div>${gs.map(g => fold(e(g.title) + (g.active ? '' : " · Hidden"),guideForm(g))).join('') || "<p>There are no posts yet.</p>"}</section>`
export const adminNewGuide = () => `<section class="panel admin-editor"><div class="admin-toolbar"><h2>Add articles</h2>${button('/admin/guides',"About the list",'outline',null)}</div>${guideForm()}</section>`
const adminOrderDate = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh'
})
const adminOrderSummary = o => `<span class="admin-order-heading"><span><strong>${e(o.code)}</strong><small>${e(adminOrderDate.format(new Date(o.created.replace(' ', 'T') + 'Z')))} · ${e(o.name)}</small></span><span class="admin-order-meta"><span class="admin-status ${e(o.status)}">${e(orderStates[o.status])}</span>${paymentSummary(o)}<strong>${money(o.total)}</strong></span></span>`
const orderTabs = (query, status, counts) => {
  const tabs = { '': 'All orders', received: 'New orders', confirmed: 'Confirmed', completed: 'Completed' }
  return '<nav class="order-tabs" aria-label="Filter orders by status">' + Object.entries(tabs).map(([key, label]) => {
    const params = new URLSearchParams()
    if (key) params.set('status', key)
    if (query) params.set('q', query)
    const href = '/admin/orders' + (params.size ? '?' + params : '')
    return `<a class="chip ${key === status ? 'selected' : ''}" href="${e(href)}"${key === status ? ' aria-current="page"' : ''}>${label}<span class="order-tab-count">${counts[key || 'all'] || 0}</span></a>`
  }).join('') + '</nav>'
}
export const adminOrders = (os, ms, query = '', status = '', counts = {}) => `<section id="don-hang"><h2>Orders</h2>${orderTabs(query, status, counts)}<form class="panel admin-filters" method="get" action="/admin/orders"><input type="hidden" name="status" value="${e(status)}">${input('q','Find by order code',query,'type="search" placeholder="PB-123ABC" maxlength="80"')}<button class="button primary">Search</button>${query ? button('/admin/orders' + (status ? '?status=' + status : ''),'Clear search','outline',null) : ''}</form><p>${os.length} orders</p>${os.length ? os.map(o => fold(adminOrderSummary(o),`<p>${e(o.name)} · ${e(o.phone)} · ${e(o.address)}</p>${o.note ? `<p>${e(o.note)}</p>` : ''}${totalsBlock(o,o.items,true)}${adminPayment('order',o)}<form method="post" action="/admin/orders" class="order-status"><input type="hidden" name="code" value="${e(o.code)}">${select('status',"Status",orderStates,o.status)}<button class="button primary">Save status</button></form>`)).join('') : "<p class=\"order-empty\">No orders match this tab or search.</p>"}</section>
  <section id="phan-hoi"><h2>Feedback</h2>${ms.length ? ms.map(m => fold(e(m.name) + ' · ' + e(m.email),`<p class="message">${e(m.message)}</p>`)).join('') : "<p>No response yet.</p>"}</section>`
const refillProgress = row => {
  if (row.status !== 'requested') return '<p class="refill-progress-paused">Schedule cancelled</p>'
  if (!Number.isFinite(row.next_at) || !(Number.isInteger(Number(row.interval_days)) && Number(row.interval_days) >= 1 && Number(row.interval_days) <= 365)) return '<p>No refill date scheduled.</p>'
  const duration = Number(row.interval_days) * 86400000
  const remaining = row.next_at - Date.now()
  const percent = Math.round(Math.max(0, Math.min(100, (1 - remaining / duration) * 100)))
  const days = Math.ceil(Math.abs(remaining) / 86400000)
  const label = remaining <= 0 ? `Overdue by ${days} day${days === 1 ? '' : 's'}` : remaining < 86400000 ? 'Due within 24 hours' : `${days} days until refill`
  return `<div data-refill-progress="${row.next_at}" data-cycle-days="${row.interval_days}" class="refill-progress ${remaining <= 0 ? 'overdue' : remaining < 3 * 86400000 ? 'due-soon' : ''}"><div class="refill-progress-label"><strong>${label}</strong><span>${percent}%</span></div><progress max="100" value="${percent}" aria-label="Refill cycle elapsed: ${e(label)}">${percent}%</progress><div class="refill-progress-label"><small>Cycle start</small><small>Refill date</small></div></div>`
}
export const adminRefills = ss => `<section id="dinh-ky"><h2>Register periodically</h2>${ss.length ? `<div class="product-grid">${ss.map(row => `<article class="panel admin-refill">
  <span class="admin-status ${row.status === 'requested' ? 'confirmed' : ''}">${e(subscriptionLabel(row))}</span>
  ${Number.isFinite(row.skipped_at) ? `<div class="refill-skip-notice"><strong>${row.fulfillment_status === 'completed' ? 'Previously skipped a cycle' : 'Skipped this cycle'}</strong><p>Skipped delivery: ${Number.isFinite(row.skipped_delivery_at) ? e(refillDate.format(new Date(row.skipped_delivery_at))) : 'Not recorded'}</p><p>Requested on: ${e(refillDate.format(new Date(row.skipped_at)))}</p>${Number.isFinite(row.next_at) ? `<p>Rescheduled delivery: ${e(refillDate.format(new Date(row.next_at)))}</p>` : ''}</div>` : ''}
  <h3>${e(row.name)}</h3><p>${e(row.phone || "No phone number yet")}</p><p><strong>${e(subscriptionProduct(row))}</strong></p>
  <p>${e(row.code)} · ${e('Every ' + row.interval_days + (Number(row.interval_days) === 1 ? ' day' : ' days'))}</p><p class="shipping-address">${e(row.address || "No delivery address yet")}</p>${refillProgress(row)}${refillSchedule(row)}${refillPaymentSummary(row)}${row.status === 'requested' ? `<form method="post" action="/admin/refills/delivery" class="order-status"><input type="hidden" name="code" value="${e(row.code)}"><input type="hidden" name="next_at" value="${row.next_at}">${select('fulfillment_status',"Delivery status",{ pending: 'Not completed', shipping: 'Out for delivery', completed: 'Completed' },row.fulfillment_status || 'pending')}<button class="button outline">Save delivery status</button></form>` : ''}
  </article>`).join('')}</div>` : "<p>No recurring subscriptions yet.</p>"}</section>`

function chatWidget() {
  return `<nav class="contact-shortcuts" aria-label="Contact Paw&Box"><a class="contact-circle contact-zalo" href="https://zalo.me/0338730860" target="_blank" rel="noopener noreferrer" aria-label="Chat with Paw&Box on Zalo" title="Chat on Zalo"><span>Zalo</span></a><a class="contact-circle contact-phone" href="tel:0338730860" aria-label="Call Paw&Box on 033 873 0860" title="Call 033 873 0860"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L8.1 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.6 1.9Z"/></svg></a></nav><button class="chat-launcher" type="button" data-chat-toggle aria-controls="shop-chat" aria-expanded="false">${icon('paw',18)} Ask Paw&Box</button>
  <section id="shop-chat" class="shop-chat" aria-labelledby="chat-title" hidden><header><div><strong id="chat-title">Paw&Box assistant</strong><small>AI help for your shopping</small></div><button type="button" data-chat-close aria-label="Close chat">?</button></header><div class="chat-messages" role="log" aria-live="polite" aria-relevant="additions" data-chat-messages><p class="chat-bubble">Hi! Ask me about Paw&Box products, ordering or store policies. Please leave out personal or payment details.</p></div><div class="chat-suggestions"><button type="button" data-chat-prompt="Help me choose food for my cat">Food for my cat</button><button type="button" data-chat-prompt="How do QR payments work?">QR payments</button></div><form data-chat-form><label class="sr-only" for="chat-message">Your question</label><input id="chat-message" name="message" maxlength="600" placeholder="Ask about Paw&Box?" required autocomplete="off"><button type="submit">Send</button></form><p class="chat-disclaimer">AI can make mistakes. Check product labels and store details.</p></section>`
}
