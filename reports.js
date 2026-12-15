const dayMs = 86400000
const dateKey = date => date.toISOString().slice(0, 10)
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && dateKey(new Date(value)) === value
export function managementReport(orders, query = {}, now = new Date()) {
  const today = dateKey(new Date(now.getTime() + 7 * 3600000))
  const end = validDate(query.to) ? query.to : today
  const start = validDate(query.from) ? query.from : dateKey(new Date(Date.parse(end) - 29 * dayMs))
  if (start > end) return { error: 'Start date must be on or before end date.', start, end }
  if (Date.parse(end) - Date.parse(start) > 3660 * dayMs) return { error: 'Choose a period of 10 years or less.', start, end }
  const filtered = orders.filter(o => {
    const timestamp = Date.parse(o.created.replace(' ', 'T') + (/[Z+]/.test(o.created) ? '' : 'Z'))
    if (!Number.isFinite(timestamp)) return false
    const day = dateKey(new Date(timestamp + 7 * 3600000))
    return day >= start && day <= end
  })
  const paid = filtered.filter(o => o.payment_status === 'paid')
  const pending = filtered.filter(o => o.payment_status !== 'paid')
  const sum = list => list.reduce((n, o) => n + Number(o.total || 0), 0)
  const buckets = new Map(), products = new Map()
  const monthly = (Date.parse(end) - Date.parse(start)) / dayMs > 90
  for (let time = Date.parse(start); time <= Date.parse(end); time += dayMs) {
    const key = dateKey(new Date(time)).slice(0, monthly ? 7 : 10)
    if (!buckets.has(key)) buckets.set(key, 0)
  }
  for (const o of paid) {
    const day = dateKey(new Date(Date.parse(o.created.replace(' ', 'T') + (/[Z+]/.test(o.created) ? '' : 'Z')) + 7 * 3600000))
    const key = day.slice(0, monthly ? 7 : 10)
    buckets.set(key, (buckets.get(key) || 0) + Number(o.total || 0))
    for (const item of o.items || []) {
      const p = products.get(item.slug) || { slug: item.slug, name: item.name, quantity: 0, revenue: 0 }
      p.quantity += Number(item.quantity || 0)
      p.revenue += Number(item.price || 0) * Number(item.quantity || 0)
      products.set(item.slug, p)
    }
  }
  return { start, end, count: filtered.length, revenue: sum(paid), paidCount: paid.length,
    unpaidTotal: sum(pending), pending: pending.sort((a,b) => b.created.localeCompare(a.created)),
    products: [...products.values()].sort((a,b) => b.quantity - a.quantity || b.revenue - a.revenue).slice(0,10),
    chart: [...buckets].map(([date, revenue]) => ({ date, revenue })), monthly }
}
