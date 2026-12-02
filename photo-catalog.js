const item = ({ slug, name, species, group, need, price, description, contents, usage, caution, related = [], extraImage }) => ({
  slug, name, species, group, need, price, description, usage, caution, related, extraImage,
  kind: 'item',
  stock: 0,
  stage: group === 'food' ? 'adult' : '',
  image: '/images/products/' + group + '/' + slug + '.jpg',
  items: [[name, ...contents, usage]]
})

export const photoCatalog = [
  item({
    slug: 'ca-hoi-say', name: 'Cá hồi sấy 40 g', species: 'all', group: 'food', need: 'treats', price: 59000,
    description: 'Cá hồi sấy dạng viên nhỏ dành cho chó và mèo. Gói 40 g tiện chia thành từng phần để thưởng trong lúc chơi hoặc tập lệnh.',
    contents: ['1 gói · 40 g', 'Cá hồi sấy, xem thành phần đầy đủ trên nhãn'],
    usage: 'Cho ăn từng phần nhỏ theo hướng dẫn trên bao bì và đậy kín túi sau khi mở.',
    caution: 'Dùng làm món thưởng. Kiểm tra nhãn nếu thú cưng nhạy cảm với cá.',
    related: ['uc-ga-say', 'pate-vi-ga-ca-hoi'],
    extraImage: '/images/products/food/ca-hoi-say-can-canh.jpg'
  }),
  item({
    slug: 'uc-ga-say', name: 'Ức gà sấy 40 g', species: 'dog', group: 'food', need: 'treats', price: 49000,
    description: 'Ức gà sấy dạng miếng có thể bẻ nhỏ để thưởng cho cún sau khi tập lệnh hoặc khi đi dạo.',
    contents: ['1 gói · 40 g', 'Ức gà sấy, xem thành phần đầy đủ trên nhãn'],
    usage: 'Bẻ miếng vừa miệng, cho ăn theo hướng dẫn trên bao bì và luôn chuẩn bị nước sạch.',
    caution: 'Dùng làm món thưởng. Theo dõi cún khi ăn và kiểm tra nhãn nếu cún nhạy cảm với thịt gà.',
    related: ['ca-hoi-say']
  }),
  item({
    slug: 'pate-vi-ga-ca-hoi', name: 'Patê cho mèo vị gà và cá hồi', species: 'cat', group: 'food', need: 'daily', price: 35000,
    description: 'Patê ướt vị gà và cá hồi cho mèo. Có thể dùng riêng hoặc trộn với hạt tùy hướng dẫn trên bao bì.',
    contents: ['1 phần', 'Vị gà và cá hồi, xem thành phần đầy đủ trên nhãn'],
    usage: 'Kiểm tra khẩu phần trên nhãn và bảo quản phần đã mở theo hướng dẫn của nhà sản xuất.',
    caution: 'Kiểm tra nhãn để biết sản phẩm được dùng như bữa chính hay thức ăn bổ sung. Ảnh minh họa nhiều kiểu bao bì.',
    related: ['ca-hoi-say', 'co-meo']
  }),
  item({
    slug: 'co-meo', name: 'Cỏ mèo dạng viên 40 g', species: 'cat', group: 'food', need: 'treats', price: 39000,
    description: 'Cỏ mèo dạng viên trong gói 40 g, tiện lấy từng ít để cho mèo làm quen.',
    contents: ['1 gói · 40 g', 'Cỏ mèo dạng viên, xem thành phần đầy đủ trên nhãn'],
    usage: 'Cho mèo thử từng ít theo hướng dẫn trên bao bì và cất gói ở nơi khô ráo.',
    caution: 'Dùng như món bổ sung. Ngừng cho ăn nếu mèo có dấu hiệu khó chịu.',
    related: ['pate-vi-ga-ca-hoi']
  }),
  item({
    slug: 'cat-dau-phu', name: 'Cát đậu phụ hương trà xanh 15 L', species: 'cat', group: 'supplies', need: 'clean', price: 209000,
    description: 'Cát vệ sinh đậu phụ dạng hạt dài, hương trà xanh matcha. Túi 15 lít dùng để đổ mới hoặc châm thêm vào khay của mèo.',
    contents: ['1 túi · 15 L', 'Cát đậu phụ hương trà xanh matcha'],
    usage: 'Đổ vào khay theo mức ghi trên bao bì. Xúc phần bẩn hằng ngày và châm thêm khi cần.',
    caution: 'Giữ túi ở nơi khô ráo. Bỏ cát đã dùng vào thùng rác.',
    related: ['khay-ve-sinh-co-nap', 'cat-khoang']
  }),
  item({
    slug: 'cat-khoang', name: 'Cát khoáng hương phấn em bé 10 L', species: 'cat', group: 'supplies', need: 'clean', price: 139000,
    description: 'Cát vệ sinh khoáng dạng hạt, hương phấn em bé. Túi 10 lít thích hợp để dùng với khay vệ sinh cho mèo.',
    contents: ['1 túi · 10 L', 'Cát khoáng hương phấn em bé'],
    usage: 'Đổ cát từ từ vào khay, xúc phần bẩn mỗi ngày và thay cát định kỳ.',
    caution: 'Bảo quản nơi khô ráo và bỏ cát đã dùng vào thùng rác. Tránh làm bụi bay khi đổ cát.',
    related: ['khay-ve-sinh-co-nap', 'cat-dau-phu']
  }),
  item({
    slug: 'khay-ve-sinh-co-nap', name: 'Khay vệ sinh mèo có nắp', species: 'cat', group: 'supplies', need: 'clean', price: 349000,
    description: 'Khay vệ sinh có cửa trước và nắp che giúp giữ cát trong khay khi mèo đào bới. Ảnh minh họa khay màu xanh olive cùng xẻng xúc và tấm hứng cát.',
    contents: ['1 khay', 'Khay nhựa có nắp và cửa trước'],
    usage: 'Đặt khay ở chỗ yên tĩnh, dễ tiếp cận. Nhấc nắp để xúc cát và rửa khay định kỳ.',
    caution: 'Kiểm tra để mèo có đủ chỗ xoay người và ra vào thoải mái.',
    related: ['cat-dau-phu', 'cat-khoang']
  }),
  item({
    slug: 'chuong-mai', name: 'Chuồng thú cưng kiểu mái nhà', species: 'all', group: 'supplies', need: 'starter', price: 990000,
    description: 'Chuồng kiểu mái dốc, khung tông gỗ và song tối màu. Có thể đặt đệm bên trong để tạo chỗ nghỉ riêng cho thú cưng.',
    contents: ['1 chuồng', 'Khung tông gỗ, mái dốc và vách song'],
    usage: 'Đặt trên nền bằng phẳng, khô ráo. Chọn kích cỡ đủ để thú cưng đứng, xoay người và nằm thoải mái.',
    caution: 'Kiểm tra cửa và các mối nối trước khi dùng. Tránh nhốt thú cưng trong thời gian dài.'
  })
]
