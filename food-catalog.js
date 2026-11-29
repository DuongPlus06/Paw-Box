export const catalogGroups = {
  food: 'Hộp đồ ăn & dinh dưỡng',
  supplies: 'Vật phẩm & phụ kiện',
  flexible: 'Combo & tùy chọn linh hoạt'
}
export const foodStages = { '': 'Không áp dụng', young: 'Chó/mèo con', adult: 'Chó/mèo trưởng thành' }
export const intervals = { 14: 'Mỗi 2 tuần', 28: 'Mỗi 4 tuần' }
export const legacyBoxes = ['starter-box-cho', 'starter-box-meo', 'fresh-clean-box', 'eco-play-box']
export const groupOf = product => product.group || (product.kind === 'refill' ? 'flexible' : 'supplies')
export const isRecurring = p => p?.active && p.stock > 0 && p.recurring === true

const variant = { dog: 'chó', cat: 'mèo' }
const slugSuffix = { dog: 'cho', cat: 'meo' }
const packaging = {
  starter: { file: 'starter', previous: '/images/food-starter.jpg' },
  daily: { file: 'daily', previous: '/images/food-daily.jpg' },
  treats: { file: 'treat', previous: '/images/food-treat.jpg' },
  refill: { file: 'refill', previous: '/images/food-refill.jpg' },
  combo: { file: 'combo', previous: { dog: '/images/meal-play.jpg', cat: '/images/cat-combo.jpg' } }
}
const packagingImage = (line, species) => '/images/' + packaging[line].file + '-' + species + '.jpg'
const foodCaution = 'Đây là cấu hình minh họa. Đọc nhãn về độ tuổi, thành phần, khẩu phần và hạn dùng trước khi chọn sản phẩm thật.'
const snackCaution = 'Đồ thưởng là phần bổ sung bên cạnh bữa ăn chính. Kiểm tra thành phần trên nhãn nếu bé có tiền sử nhạy cảm.'
const foodItem = (label, amount, example) => [label, amount, example, 'Chọn và dùng theo hướng dẫn của nhà sản xuất trên bao bì.']
const food = {
  starter: {
    slug: 'starter-food-box', name: 'Starter Food Box', price: 149000, stage: 'young',
    badge: 'Khởi đầu cùng bé', recurring: false,
    description: animal => 'Hộp làm quen đồ ăn dành cho ' + animal + ' con đã cai sữa, kèm thẻ giúp người mới nuôi đọc nhãn.',
    items: animal => [
      foodItem('Gói thức ăn mẫu cho ' + animal + ' con', '4 gói · 40 g/gói', 'Thành phần theo nhãn; ví dụ minh họa gồm thịt gà và gạo.'),
      ['Thẻ bắt đầu', '1 thẻ', 'Giấy kraft', 'Xem hướng dẫn đọc nhãn, chọn đúng giai đoạn và theo dõi khi đổi món.']
    ]
  },
  daily: {
    slug: 'daily-balance-meal-box', name: 'Daily Balance Meal Box', price: 219000, stage: 'adult',
    badge: 'Bữa ăn hằng ngày', recurring: true,
    description: animal => 'Hộp gói bữa ăn dành cho ' + animal + ' trưởng thành. Khẩu phần thực tế tùy nhãn sản phẩm và thể trạng của bé.',
    items: animal => [foodItem('Gói bữa ăn cho ' + animal + ' trưởng thành', '7 gói · 60 g/gói', 'Thành phần theo nhãn; ví dụ minh họa gồm thịt gà và dầu cá.')]
  },
  treats: {
    slug: 'healthy-treat-box', name: 'Healthy Treat Box', price: 119000, stage: 'adult',
    badge: 'Đồ ăn thưởng', recurring: false,
    description: animal => 'Hộp thử các gói snack cho ' + animal + ' trưởng thành. Xem nguyên liệu trên từng gói trước khi chọn.',
    items: () => [foodItem('Gói snack thưởng', '3 gói · 25 g/gói', 'Ví dụ minh họa gồm snack gà hoặc cá; đối chiếu nguyên liệu từng gói trên nhãn.')]
  }
}
const makeFoodBox = (need, species) => {
  const spec = food[need]
  const animal = variant[species]
  const suffix = slugSuffix[species]
  return {
    slug: spec.slug + '-' + suffix, name: spec.name, species, kind: 'box', group: 'food', need,
    price: spec.price, stock: 20, image: packagingImage(need, species), badge: spec.badge, stage: spec.stage, recurring: spec.recurring,
    description: spec.description(animal), items: spec.items(animal),
    usage: 'Dành cho ' + animal + (spec.stage === 'young' ? ' con đã cai sữa.' : ' trưởng thành.'),
    caution: need === 'treats' ? snackCaution : foodCaution,
    related: spec.recurring ? ['refill-bua-an-' + suffix] : []
  }
}
const rope = ['Dây thừng nút', '1 chiếc · 18 cm', 'Sợi cotton', 'Chơi dưới sự giám sát và thay khi dây tưa hoặc mất mảnh.']
const catTeaser = ['Cần trêu mèo', '1 cần · 35 cm', 'Gỗ và dây cotton', 'Chơi có giám sát, cất cần ngoài tầm với sau khi chơi.']
const scratcher = ['Miếng cào móng', '1 miếng · 24 × 15 cm', 'Bìa carton sóng', 'Đặt nằm phẳng và thay khi bìa bị rách thành mảnh.']
const catHerb = ['Gói cỏ mèo', '1 gói · 2 g', 'Catnip khô theo cấu hình mẫu', 'Dùng lượng theo nhãn trên miếng cào khi mèo đã quen.']
const catPlayItems = [catTeaser, scratcher, catHerb]
const refillItem = animal => foodItem('Gói bữa ăn cho ' + animal + ' trưởng thành', '3 gói · 60 g/gói', 'Ví dụ minh họa gồm thịt gà và dầu cá; xem nhãn từng gói.')
const makeCombo = species => {
  const animal = variant[species]
  const suffix = slugSuffix[species]
  const isDog = species === 'dog'
  const toys = isDog ? [rope] : catPlayItems
  return {
    slug: 'meal-play-combo-' + suffix, name: 'Meal & Play Combo Box', species, kind: 'box', group: 'flexible', need: 'combo',
    price: isDog ? 129000 : 179000, stock: 16, image: packagingImage('combo', species),
    badge: 'Bữa ăn + đồ chơi', stage: 'adult', recurring: false,
    description: 'Ba gói bữa ăn và đồ chơi cho ' + animal + ' trưởng thành trong cùng một hộp.',
    items: [refillItem(animal), ...toys],
    usage: 'Dành cho ' + animal + ' trưởng thành. Tách riêng thức ăn khỏi đồ chơi khi cất.',
    caution: foodCaution + ' Chơi có giám sát.',
    related: ['refill-bua-an-' + suffix, isDog ? 'day-cotton' : 'bo-choi-meo']
  }
}
const makeRefill = species => {
  const animal = variant[species]
  const suffix = slugSuffix[species]
  return {
    slug: 'refill-bua-an-' + suffix, name: 'Refill bữa ăn', species, kind: 'refill', group: 'flexible', need: 'daily',
    price: 95000, stock: 30, image: packagingImage('refill', species), badge: 'Gói đóng kín', stage: 'adult', recurring: true,
    description: 'Gói bổ sung cùng dòng với Daily Balance Meal Box cho ' + animal + ' trưởng thành.',
    items: [refillItem(animal)],
    usage: 'Chọn gói đúng loài và đúng dòng sản phẩm đang dùng.', caution: foodCaution,
    related: ['daily-balance-meal-box-' + suffix]
  }
}
const accessory = (p) => ({ kind: 'item', group: 'supplies', stock: 22, related: [], ...p })
export const newProducts = [
  ...Object.keys(food).flatMap(need => Object.keys(variant).map(species => makeFoodBox(need, species))),
  accessory({
    slug: 'day-hemp-cho', name: 'Dây gặm sợi hemp', species: 'dog', need: 'play', price: 59000, image: '/images/hemp-toy.jpg',
    badge: 'Đồ chơi cho chó', description: 'Dây thắt nút để chơi kéo nhẹ và gặm dưới sự giám sát.',
    items: [['Dây gặm', '1 dây · 20 cm', 'Sợi hemp theo cấu hình mẫu', 'Chơi có giám sát và thay khi sợi tưa.']],
    usage: 'Chọn đồ chơi lớn hơn mức chó có thể nuốt.', caution: 'Cất dây sau khi chơi và bỏ món bị rách.', related: ['day-cotton']
  }),
  accessory({
    slug: 'bong-cao-su-cho', name: 'Bóng cao su tự nhiên', species: 'dog', need: 'play', price: 69000, image: '/images/rubber-ball.jpg',
    badge: 'Đồ chơi cho chó', description: 'Bóng màu cam đất dành cho trò ném và nhặt.',
    items: [['Bóng nhám', '1 quả · Ø 6,5 cm', 'Cao su tự nhiên theo cấu hình mẫu', 'Chọn kích thước phù hợp. Chơi có giám sát.']],
    usage: 'Dành cho chó có kích thước miệng phù hợp.', caution: 'Thay khi có vết nứt hoặc mất mảnh.'
  }),
  accessory({
    slug: 'bo-choi-meo', name: 'Bộ tương tác & cào móng', species: 'cat', need: 'play', price: 99000, image: '/images/cat-play.jpg',
    badge: 'Đồ chơi cho mèo', description: 'Cần tương tác, bìa cào móng và gói thảo mộc để dùng kèm theo hướng dẫn.',
    items: catPlayItems,
    usage: 'Dành cho mèo. Cho bé tiếp cận từng món và quan sát phản ứng.',
    caution: 'Cất dây và gói thảo mộc ngoài tầm với sau khi dùng.'
  }),
  accessory({
    slug: 'bat-an-cham', name: 'Bát ăn chậm', species: 'all', need: 'feeding', price: 129000, image: '/images/slow-bowl.jpg',
    badge: 'Dụng cụ ăn uống', description: 'Bát có rãnh chia thức ăn thành các khoảng nhỏ, giúp kéo dài thời gian ăn.',
    items: [['Bát có rãnh', '1 bát · Ø 18 cm', 'Gốm tráng men theo cấu hình mẫu', 'Chia thức ăn vào các rãnh và rửa sạch sau bữa.']],
    usage: 'Chọn độ sâu theo mõm và cách ăn của bé. Quan sát khi dùng lần đầu.',
    caution: 'Thay bát nếu nứt hoặc sứt men.'
  }),
  ...Object.keys(variant).flatMap(species => [makeCombo(species), makeRefill(species)])
]

export function migrateFoodPackaging(db) {
  if (!db.prepare("INSERT OR IGNORE INTO metadata VALUES ('food-packaging-1')").run().changes) return 0
  const updateImage = db.prepare(`UPDATE catalog SET document=json_set(document,'$.image',?)
    WHERE slug=? AND json_extract(document,'$.image')=?`)
  let changed = 0
  for (const p of newProducts.filter(p => p.stage)) {
    const { previous } = packaging[p.kind === 'refill' ? 'refill' : p.need]
    const previousImage = typeof previous === 'string' ? previous : previous[p.species]
    changed += Number(updateImage.run(p.image, p.slug, previousImage).changes)
  }
  return changed
}
