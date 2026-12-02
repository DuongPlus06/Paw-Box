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
    description: 'Cá hồi sấy cắt thành khối nhỏ, đóng gói 40 g cho chó và mèo trưởng thành. Có thể bẻ vụn để rắc lên thức ăn quen thuộc hoặc chia thành từng miếng nhỏ để thưởng khi tập lệnh.',
    contents: ['1 gói · 40 g', 'Trên mặt gói: cá hồi sấy. Công thức PureBites dùng thịt cá hồi làm nguyên liệu duy nhất. Tỷ lệ cá và phụ gia của Paw&Box chưa được xác nhận.'],
    usage: 'Cho ăn từng phần nhỏ theo hướng dẫn trên bao bì và đậy kín túi sau khi mở.',
    caution: 'Dùng làm món thưởng. Kiểm tra nhãn nếu thú cưng nhạy cảm với cá.',
    related: ['uc-ga-say', 'pate-vi-ga-ca-hoi'],
    extraImage: '/images/products/food/ca-hoi-say-can-canh.jpg'
  }),
  item({
    slug: 'uc-ga-say', name: 'Ức gà sấy 40 g', species: 'dog', group: 'food', need: 'treats', price: 49000,
    description: 'Ức gà sấy dạng miếng cho chó trưởng thành, đóng gói 40 g. Miếng sấy dễ chia thành phần nhỏ để mang theo khi đi dạo, dùng trong buổi tập hoặc rắc một ít lên bữa ăn.',
    contents: ['1 gói · 40 g', 'Trên mặt gói: ức gà sấy. Công thức tham khảo của PureBites dùng thịt ức gà. Tỷ lệ thịt và phụ gia của Paw&Box chưa được xác nhận.'],
    usage: 'Bẻ miếng vừa miệng, cho ăn theo hướng dẫn trên bao bì và luôn chuẩn bị nước sạch.',
    caution: 'Dùng làm món thưởng. Theo dõi cún khi ăn và kiểm tra nhãn nếu cún nhạy cảm với thịt gà.',
    related: ['ca-hoi-say']
  }),
  item({
    slug: 'pate-vi-ga-ca-hoi', name: 'Patê vị gà và cá hồi cho chó và mèo', species: 'all', group: 'food', need: 'daily', price: 35000,
    description: 'Patê ướt vị gà và cá hồi dành cho chó và mèo trưởng thành. Kết cấu mềm dễ chia khẩu phần và trộn đều với thức ăn khô. Khi cho thử lần đầu, trộn một ít vào bữa quen thuộc.',
    contents: ['1 phần', 'Trên mặt gói: vị gà và cá hồi. Các công thức patê cùng vị có thể gồm thịt gà, cá hồi, gan gà, nước dùng, vitamin và khoáng chất. Công thức Paw&Box chưa được xác nhận.'],
    usage: 'Kiểm tra khẩu phần trên nhãn và bảo quản phần đã mở theo hướng dẫn của nhà sản xuất.',
    caution: 'Cho ăn theo hướng dẫn dành cho từng loài trên nhãn. Chỉ dùng làm bữa chính nếu nhãn xác nhận đủ dinh dưỡng cho loài và giai đoạn tương ứng. Ảnh minh họa nhiều kiểu bao bì.',
    related: ['ca-hoi-say', 'co-meo']
  }),
  item({
    slug: 'co-meo', name: 'Cỏ mèo dạng viên 40 g', species: 'cat', group: 'food', need: 'treats', price: 39000,
    description: 'Cỏ mèo dạng viên 40 g là món bổ sung cho mèo trưởng thành. Dạng viên tiện chia từng ít theo hướng dẫn trên bao bì. Đóng kín túi sau khi mở để viên tránh bị ẩm.',
    contents: ['1 gói · 40 g', 'Trên mặt gói: cỏ mèo. Các loại cỏ mèo thường gặp gồm cỏ lúa mì, yến mạch và đại mạch. Giống cỏ, tỷ lệ và chất kết dính của viên Paw&Box chưa được xác nhận.'],
    usage: 'Cho mèo thử từng ít theo hướng dẫn trên bao bì và cất gói ở nơi khô ráo.',
    caution: 'Dùng như món bổ sung. Ngừng cho ăn nếu mèo có dấu hiệu khó chịu.',
    related: ['pate-vi-ga-ca-hoi']
  }),
  item({
    slug: 'cat-dau-phu', name: 'Cát đậu phụ hương trà xanh 15 L', species: 'cat', group: 'supplies', need: 'clean', price: 209000,
    description: 'Cát đậu phụ hương trà xanh matcha dạng hạt dài, đóng túi 15 lít. Khi đổi loại cát, có thể trộn dần với cát cũ để mèo làm quen với mùi và kết cấu mới.',
    contents: ['1 túi · 15 L', 'Cát đậu phụ hương trà xanh matcha'],
    usage: 'Đổ vào khay theo mức ghi trên bao bì. Xúc phần bẩn hằng ngày và châm thêm khi cần.',
    caution: 'Giữ túi ở nơi khô ráo. Bỏ cát đã dùng vào thùng rác.',
    related: ['khay-ve-sinh-co-nap', 'cat-khoang']
  }),
  item({
    slug: 'cat-khoang', name: 'Cát khoáng hương phấn em bé 10 L', species: 'cat', group: 'supplies', need: 'clean', price: 139000,
    description: 'Cát khoáng dạng hạt hương phấn em bé, đóng túi 10 lít. Dùng xẻng có khe phù hợp để xúc phần bẩn và giữ lại phần cát sạch. Đặt khay ở nơi thông thoáng.',
    contents: ['1 túi · 10 L', 'Cát khoáng hương phấn em bé'],
    usage: 'Đổ cát từ từ vào khay, xúc phần bẩn mỗi ngày và thay cát định kỳ.',
    caution: 'Bảo quản nơi khô ráo và bỏ cát đã dùng vào thùng rác. Tránh làm bụi bay khi đổ cát.',
    related: ['khay-ve-sinh-co-nap', 'cat-dau-phu']
  }),
  item({
    slug: 'khay-ve-sinh-co-nap', name: 'Khay vệ sinh mèo có nắp', species: 'cat', group: 'supplies', need: 'clean', price: 349000,
    description: 'Khay cho mèo có cửa trước và nắp che giúp giữ cát khi mèo đào bới. Có thể nhấc nắp để thay cát hoặc rửa đáy khay. Ảnh minh họa màu xanh olive cùng xẻng xúc và tấm hứng cát.',
    contents: ['1 khay', 'Khay nhựa có nắp và cửa trước'],
    usage: 'Đặt khay ở chỗ yên tĩnh, dễ tiếp cận. Nhấc nắp để xúc cát và rửa khay định kỳ.',
    caution: 'Kiểm tra để mèo có đủ chỗ xoay người và ra vào thoải mái.',
    related: ['cat-dau-phu', 'cat-khoang']
  }),
  item({
    slug: 'chuong-mai', name: 'Chuồng thú cưng kiểu mái nhà', species: 'all', group: 'supplies', need: 'starter', price: 990000,
    description: 'Chuồng mái dốc với khung tông gỗ và vách song, tạo chỗ nghỉ riêng cho thú cưng. Vách song giúp dễ quan sát bên trong. Có thể lót đệm tháo rời để vệ sinh thuận tiện.',
    contents: ['1 chuồng', 'Khung tông gỗ, mái dốc và vách song'],
    usage: 'Đặt trên nền bằng phẳng, khô ráo. Chọn kích cỡ đủ để thú cưng đứng, xoay người và nằm thoải mái.',
    caution: 'Kiểm tra cửa và các mối nối trước khi dùng. Tránh nhốt thú cưng trong thời gian dài.'
  })
]
