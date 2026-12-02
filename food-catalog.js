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
  starter: { file: 'starter', previous: '/images/products/food/food-starter.jpg' },
  daily: { file: 'daily', previous: '/images/products/food/food-daily.jpg' },
  treats: { file: 'treat', previous: '/images/products/food/food-treat.jpg' },
  refill: { file: 'refill', previous: '/images/products/food/food-refill.jpg' },
  combo: { file: 'combo', previous: { dog: '/images/products/food/meal-play.jpg', cat: '/images/products/food/cat-combo.jpg' } }
}
const previousPackagingImage = (line, species) => '/images/products/food/' + packaging[line].file + '-' + species + '.jpg'
const packagingImage = (line, species) => '/images/products/food/' + packaging[line].file + '-' + species + '-v2.jpg'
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
function makeRetailFood(type, species) {
  const animal = variant[species]
  const suffix = slugSuffix[species]
  const treat = type === 'treat'
  const description = treat
    ? 'Gói thưởng nhỏ 25 g cho ' + animal + ' trưởng thành, thuận tiện cất trong túi khi chơi hoặc tập cùng bé.'
    : 'Túi hạt 400 g dành cho ' + animal + ' trưởng thành, có khóa kéo để đóng kín sau mỗi lần lấy.'
  return {
    slug: (treat ? 'snack-le-' : 'hat-le-') + suffix,
    name: treat ? (species === 'dog' ? 'Bánh thưởng cho chó' : 'Snack thưởng cho mèo') : 'Hạt cho ' + animal + ' trưởng thành',
    species, kind: 'item', group: 'food', need: treat ? 'treats' : 'daily', stage: 'adult',
    price: treat ? 45000 : 185000, stock: 26, image: '/images/products/food/retail-' + type + '-' + species + '.jpg',
    badge: 'Mua lẻ', description,
    items: [foodItem(treat ? 'Gói đồ ăn thưởng' : 'Túi thức ăn hạt', treat ? '1 gói · 25 g' : '1 túi · 400 g', 'Xem nhãn sản phẩm.')],
    usage: 'Dành cho ' + animal + ' trưởng thành. ' + (treat ? 'Dùng làm phần thưởng.' : 'Chia khẩu phần theo hướng dẫn trên nhãn.'),
    caution: treat ? snackCaution : foodCaution,
    related: treat ? ['healthy-treat-box-' + suffix] : ['daily-balance-meal-box-' + suffix, 'refill-bua-an-' + suffix]
  }
}

export const expandedProducts = [
  ...Object.keys(variant).flatMap(species => [makeRetailFood('kibble', species), makeRetailFood('treat', species)]),
  accessory({
    slug: 'luoc-chai-long-tu-don', name: 'Lược chải lông có nút gỡ', species: 'all', need: 'clean', price: 109000,
    image: '/images/products/supplies/grooming-brush.jpg', badge: 'Chăm sóc lông',
    description: 'Lược cán chắc tay với đầu chải rộng và nút đẩy giúp gỡ phần lông bám sau khi chải.',
    items: [['Lược chải lông', '1 chiếc · 17 cm', 'Thân nhựa ABS, chân kim thép không gỉ', 'Chải nhẹ theo chiều lông. Nhấn nút gỡ sau khi chải.']],
    usage: 'Xem độ dài đầu lược có phù hợp với lớp lông và kích thước của bé.',
    caution: 'Tránh vùng da tổn thương và ngừng dùng nếu đầu kim cong.',
    related: ['khan-lau']
  }),
  accessory({
    slug: 'kem-cat-mong', name: 'Kềm cắt móng thú cưng', species: 'all', need: 'clean', price: 79000,
    image: '/images/products/supplies/pet-nail-clippers.jpg', badge: 'Chăm sóc móng',
    description: 'Kềm nhỏ với lưỡi cong và quai cầm bọc mềm, dễ cầm trong lúc chăm sóc móng.',
    items: [['Kềm cắt móng', '1 chiếc · 12 cm', 'Lưỡi thép không gỉ, tay cầm bọc mềm', 'Dùng theo hướng dẫn kèm theo. Lau sạch và để khô trước khi cất.']],
    usage: 'Chọn cỡ kềm phù hợp với móng. Nếu chưa quen, nhờ người có kinh nghiệm hướng dẫn.',
    caution: 'Cất kềm ở nơi khô ráo, ngoài tầm với của trẻ và thú cưng.'
  }),
  accessory({
    slug: 'tui-ve-sinh-cuon', name: 'Túi vệ sinh dạng cuộn', species: 'all', need: 'clean', price: 49000,
    image: '/images/products/supplies/waste-bag-refills.jpg', badge: 'Vệ sinh hằng ngày',
    description: 'Ba cuộn túi nhỏ gọn, có đường xé từng túi để mang đi dạo hoặc dọn khu vệ sinh.',
    items: [['Túi vệ sinh', '3 cuộn · 15 túi/cuộn', 'Màng PE · cỡ túi 22 × 30 cm', 'Xé theo đường răng cưa, buộc kín sau khi dùng.']],
    usage: 'Có thể dùng riêng hoặc với hộp đựng cuộn có kích cỡ phù hợp.',
    caution: 'Bỏ vào thùng rác sau khi dùng. Cất túi ngoài tầm với của trẻ và thú cưng.'
  }),
  accessory({
    slug: 'binh-nuoc-di-dao', name: 'Bình nước dã ngoại', species: 'all', need: 'feeding', price: 139000,
    image: '/images/products/supplies/travel-water-bottle.jpg', badge: 'Đi dạo & du lịch',
    description: 'Bình 350 ml có máng uống gập gọn và dây đeo, thuận tiện chuẩn bị nước khi ra ngoài.',
    items: [['Bình nước có máng', '1 bình · 350 ml', 'Thân nhựa, máng silicone', 'Mở máng và rót nước vừa đủ. Xả nước thừa sau khi dùng.']],
    usage: 'Dùng với nước sạch ở nhiệt độ thường. Rửa bình và máng sau mỗi chuyến đi.',
    caution: 'Kiểm tra nắp và khớp gập trước khi bỏ bình vào túi.',
    related: ['bat-an-cham']
  })
]

export const newProducts = [
  ...Object.keys(food).flatMap(need => Object.keys(variant).map(species => makeFoodBox(need, species))),
  accessory({
    slug: 'day-hemp-cho', name: 'Dây gặm sợi hemp', species: 'dog', need: 'play', price: 59000, image: '/images/products/supplies/hemp-toy.jpg',
    badge: 'Đồ chơi cho chó', description: 'Dây thắt nút để chơi kéo nhẹ và gặm dưới sự giám sát.',
    items: [['Dây gặm', '1 dây · 20 cm', 'Sợi hemp theo cấu hình mẫu', 'Chơi có giám sát và thay khi sợi tưa.']],
    usage: 'Chọn đồ chơi lớn hơn mức chó có thể nuốt.', caution: 'Cất dây sau khi chơi và bỏ món bị rách.', related: ['day-cotton']
  }),
  accessory({
    slug: 'bong-cao-su-cho', name: 'Bóng cao su tự nhiên', species: 'dog', need: 'play', price: 69000, image: '/images/products/supplies/rubber-ball.jpg',
    badge: 'Đồ chơi cho chó', description: 'Bóng màu cam đất dành cho trò ném và nhặt.',
    items: [['Bóng nhám', '1 quả · Ø 6,5 cm', 'Cao su tự nhiên theo cấu hình mẫu', 'Chọn kích thước phù hợp. Chơi có giám sát.']],
    usage: 'Dành cho chó có kích thước miệng phù hợp.', caution: 'Thay khi có vết nứt hoặc mất mảnh.'
  }),
  accessory({
    slug: 'bo-choi-meo', name: 'Bộ tương tác & cào móng', species: 'cat', need: 'play', price: 99000, image: '/images/products/supplies/cat-play.jpg',
    badge: 'Đồ chơi cho mèo', description: 'Cần tương tác, bìa cào móng và gói thảo mộc để dùng kèm theo hướng dẫn.',
    items: catPlayItems,
    usage: 'Dành cho mèo. Cho bé tiếp cận từng món và quan sát phản ứng.',
    caution: 'Cất dây và gói thảo mộc ngoài tầm với sau khi dùng.'
  }),
  accessory({
    slug: 'bat-an-cham', name: 'Bát ăn chậm', species: 'all', need: 'feeding', price: 129000, image: '/images/products/supplies/slow-bowl.jpg',
    badge: 'Dụng cụ ăn uống', description: 'Bát có rãnh chia thức ăn thành các khoảng nhỏ, giúp kéo dài thời gian ăn.',
    items: [['Bát có rãnh', '1 bát · Ø 18 cm', 'Gốm tráng men theo cấu hình mẫu', 'Chia thức ăn vào các rãnh và rửa sạch sau bữa.']],
    usage: 'Chọn độ sâu theo mõm và cách ăn của bé. Quan sát khi dùng lần đầu.',
    caution: 'Thay bát nếu nứt hoặc sứt men.'
  }),
  ...Object.keys(variant).flatMap(species => [makeCombo(species), makeRefill(species)])
]

export function migrateFoodPackaging(db) {
  if (!db.prepare("INSERT OR IGNORE INTO metadata VALUES ('food-packaging-2')").run().changes) return 0
  const updateImage = db.prepare(`UPDATE catalog SET document=json_set(document,'$.image',?)
    WHERE slug=? AND json_extract(document,'$.image') IN (?,?)`)
  let changed = 0
  for (const p of newProducts.filter(p => p.stage)) {
    const line = p.kind === 'refill' ? 'refill' : p.need
    const { previous } = packaging[line]
    const original = typeof previous === 'string' ? previous : previous[p.species]
    changed += Number(updateImage.run(p.image, p.slug, original, previousPackagingImage(line, p.species)).changes)
  }
  return changed
}

export function migrateCatalogExpansion(db) {
  if (!db.prepare("INSERT OR IGNORE INTO metadata VALUES ('catalog-expansion-1')").run().changes) return 0
  const insert = db.prepare('INSERT OR IGNORE INTO catalog VALUES (?,?,?)')
  let added = 0
  for (const { stock, ...p } of expandedProducts) added += Number(insert.run(p.slug, JSON.stringify({ ...p, active: true }), stock).changes)
  return added
}
