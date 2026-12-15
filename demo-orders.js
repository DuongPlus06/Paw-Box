import { createHash } from 'node:crypto'
import { campaignPrice } from './campaigns.js'

export function addDemoOrders(db, now = Date.now()) {
  const products = db.prepare("SELECT document FROM catalog WHERE json_extract(document,'$.active')=1 ORDER BY slug").all()
    .map(row => JSON.parse(row.document))
  if (!products.length) throw new Error('A product catalog is required to create demo orders')
  const scenarios = [
    { method: 'cod', status: 'received', paid: false },
    { method: 'cod', status: 'confirmed', paid: false },
    { method: 'cod', status: 'completed', paid: true },
    { method: 'bank', status: 'received', paid: false },
    { method: 'bank', status: 'confirmed', paid: true },
    { method: 'bank', status: 'completed', paid: true },
    { method: 'card', status: 'received', paid: false },
    { method: 'card', status: 'confirmed', paid: true },
    { method: 'card', status: 'completed', paid: true }
  ]
  const cities = ['Ho Chi Minh City', 'Hanoi', 'Da Nang', 'Can Tho', 'Hai Phong', 'Hue']
  const names = ['Minh Anh Nguyen', 'Hoang Nam Tran', 'Thu Ha Le', 'Duc Huy Pham', 'Ngoc Linh Vo', 'Thanh Tung Do', 'Bao Chau Dang', 'Quang Minh Bui', 'Phuong Thao Ho', 'Gia Bao Ngo', 'Mai Chi Duong', 'Anh Khoa Truong']
  const streets = ['Lotus Street', 'Riverside Avenue', 'Garden Street', 'Park Lane', 'Sunrise Street', 'Lake Road']
  const notes = ['Please call before delivery.', 'Please deliver in the afternoon.', 'Leave the parcel with reception.', 'Please keep the food packs sealed.', 'Please deliver during office hours.', '']
  const insert = db.prepare('INSERT INTO orders(code,sid,document,status,created,user_id) VALUES (?,?,?,?,?,NULL) ON CONFLICT(code) DO NOTHING')
  let added = 0
  for (let index = 0; index < 36; index++) {
    const number = String(index + 1).padStart(3, '0')
    const code = 'PB-' + createHash('sha256').update('pawbox-seeded-order-v1-' + number).digest('hex').slice(0, 12).toUpperCase()
    const scenario = scenarios[index % scenarios.length]
    const createdAt = now - (35 - index) * 18 * 3600000
    const items = Array.from({ length: 1 + index % 4 }, (_, itemIndex) => {
      const product = campaignPrice(products[(index * 5 + itemIndex * 3) % products.length], createdAt)
      return { slug: product.slug, name: product.name, price: product.price, quantity: 1 + (index + itemIndex) % 3 }
    })
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
    const shipping = subtotal >= 350000 ? 0 : 30000
    const document = {
      name: names[index % names.length],
      phone: '0000000000',
      address: (12 + index * 7) + ' ' + streets[index % streets.length] + ', ' + cities[index % cities.length],
      note: notes[index % notes.length], source: 'admin_seed_v1',
      items, subtotal, shipping, total: subtotal + shipping,
      payment_method: scenario.method, payment_status: scenario.paid ? 'paid' : 'pending',
      ...(scenario.method === 'card' ? { card_label: index % 2 ? 'Mastercard' : 'Visa' } : {})
    }
    const sid = createHash('sha256').update('pawbox-demo-order-' + number).digest('hex').slice(0, 48)
    const created = new Date(createdAt).toISOString().slice(0, 19).replace('T', ' ')
    added += Number(insert.run(code, sid, JSON.stringify(document), scenario.status, created).changes)
  }
  return added
}
