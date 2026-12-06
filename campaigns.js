const starts = Date.parse('2026-11-29T00:00:00+07:00')
const ends = Date.parse('2026-12-26T00:00:00+07:00')
const eligible = new Set(['meal-play-combo-cho', 'meal-play-combo-meo'])

export const christmas = { discount: 10, dates: '29 Nov–25 Dec 2026', path: '/su-kien/giang-sinh' }
export const christmasStatus = (now = Date.now()) => now < starts ? 'upcoming' : now < ends ? 'active' : 'ended'
export const christmasProduct = p => eligible.has(p.slug)

export function campaignPrice(product, now = Date.now()) {
  if (!christmasProduct(product) || christmasStatus(now) !== 'active') return product
  const price = Math.ceil(product.price * (100 - christmas.discount) / 100)
  return price < product.price ? { ...product, originalPrice: product.price, discountPercent: christmas.discount, price } : product
}
