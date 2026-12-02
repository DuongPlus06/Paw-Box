export const needs = {
  starter: 'Mới bắt đầu', daily: 'Bữa ăn hằng ngày', treats: 'Ăn thưởng',
  combo: 'Ăn uống & vui chơi', play: 'Vui chơi', feeding: 'Dụng cụ ăn uống', clean: 'Vệ sinh'
}
export const speciesNames = { dog: 'Chó', cat: 'Mèo', all: 'Chó & mèo' }

export const products = [
  {
    slug: 'starter-box-cho', name: 'Starter Box', species: 'dog', kind: 'box', need: 'starter',
    price: 189000, stock: 24, image: '/images/products/food/starter.jpg', badge: 'Dành cho người mới',
    description: 'Những món cơ bản giúp bạn làm quen với việc chăm sóc cún trong những ngày đầu.',
    items: [
      ['Khăn lau', '1 chiếc · 25 × 25 cm', 'Sợi microfiber', 'Lau chân và lông bằng khăn ẩm, rồi giặt và phơi khô.'],
      ['Dây thừng nút', '1 chiếc · 18 cm', 'Sợi cotton', 'Chơi cùng cún dưới sự giám sát. Thay khi sợi bị tưa.'],
      ['Chai tạo bọt', '1 chai · 150 ml', 'Chai nhựa PET, rỗng', 'Dùng theo hướng dẫn pha của dung dịch tương thích.'],
      ['Thẻ hướng dẫn', '1 thẻ', 'Giấy kraft', 'Quét QR để đọc hướng dẫn và tìm món mua lại.']
    ],
    usage: 'Dành cho chó. Tập cho bé làm quen từng món trong thời gian ngắn.',
    caution: 'Kiểm tra kích thước đồ chơi trước khi dùng. Tránh cho bé nuốt sợi vải.',
    related: ['khan-lau', 'day-cotton']
  },
  {
    slug: 'fresh-clean-box', name: 'Fresh & Clean Box', species: 'dog', kind: 'box', need: 'clean',
    price: 229000, stock: 20, image: '/images/products/supplies/clean.jpg', badge: 'Vệ sinh hằng ngày',
    description: 'Bộ vệ sinh gọn gàng cho cún và góc sinh hoạt của bé trong căn hộ.',
    items: [
      ['Dầu gội cho chó', '1 chai · 200 ml', 'Công thức theo nhãn nhà cung cấp', 'Dùng trên lông chó theo nhãn, tránh mắt và tai rồi xả sạch.'],
      ['Xịt làm sạch bề mặt', '1 chai · 250 ml', 'Dung dịch enzyme theo nhãn nhà cung cấp', 'Chỉ dùng cho bề mặt tương thích. Để khô trước khi bé quay lại.'],
      ['Khăn lau', '2 chiếc · 25 × 25 cm', 'Sợi microfiber', 'Dùng riêng một khăn cho bé và một khăn cho bề mặt.']
    ],
    usage: 'Dầu gội dùng cho chó. Xịt làm sạch chỉ dùng cho môi trường sống.',
    caution: 'Đọc nhãn từng món. Khi bé có da nhạy cảm, hỏi bác sĩ thú y trước khi chọn dầu gội.',
    related: ['khan-lau', 'refill-xit-be-mat']
  },
  {
    slug: 'eco-play-box', name: 'Eco-Play Box', species: 'dog', kind: 'box', need: 'play',
    price: 159000, stock: 18, image: '/images/products/supplies/play.jpg', badge: 'Vui chơi có giám sát',
    description: 'Dây thừng và bóng để bạn dành thêm vài phút chơi cùng cún mỗi ngày.',
    items: [
      ['Dây thừng nút', '1 chiếc · 18 cm', 'Sợi cotton', 'Dùng để chơi kéo nhẹ, thay khi tưa sợi.'],
      ['Bóng nhám', '1 quả · Ø 6,5 cm', 'Cao su', 'Chơi ném và nhặt dưới sự giám sát, thay khi nứt.']
    ],
    usage: 'Dành cho chó. Chọn kích thước lớn hơn mức cún có thể nuốt.',
    caution: 'Cất đồ chơi sau mỗi lần chơi. Bỏ món bị rách, nứt hoặc mất mảnh.',
    related: ['day-cotton']
  },
  {
    slug: 'starter-box-meo', name: 'Starter Box cho mèo', species: 'cat', kind: 'box', need: 'starter',
    price: 189000, stock: 18, image: '/images/site/cat.jpg', badge: 'Dành cho mèo',
    description: 'Một bộ khởi đầu gọn nhẹ để bạn làm quen với những thói quen chăm sóc mèo.',
    items: [
      ['Khăn lau', '1 chiếc · 25 × 25 cm', 'Sợi microfiber', 'Lau nhẹ bàn chân bằng khăn ẩm.'],
      ['Cần chơi', '1 chiếc · 35 cm', 'Cán gỗ, dây cotton', 'Chơi cùng mèo và cất cần ngay sau khi chơi.'],
      ['Thẻ hướng dẫn', '1 thẻ', 'Giấy kraft', 'Quét QR để đọc hướng dẫn.']
    ],
    usage: 'Dành cho mèo. Cho bé tự tiếp cận đồ chơi, giám sát trong suốt buổi chơi.',
    caution: 'Cất dây và các bộ phận nhỏ ngoài tầm với của bé.',
    related: ['khan-lau']
  },
  {
    slug: 'khan-lau', name: 'Khăn lau microfiber', species: 'all', kind: 'item', need: 'clean',
    price: 39000, stock: 40, image: '/images/products/supplies/towel.jpg', badge: 'Mua lẻ',
    description: 'Khăn lau mềm, vừa tay, tiện lau chân sau khi bé đi chơi về.',
    items: [['Khăn lau', '1 chiếc · 25 × 25 cm', 'Sợi microfiber', 'Lau bằng khăn ẩm, giặt và phơi khô sau khi dùng.']],
    usage: 'Dùng cho chó và mèo.', caution: 'Dùng khăn riêng cho từng bé.', related: []
  },
  {
    slug: 'day-cotton', name: 'Dây thừng cotton', species: 'dog', kind: 'item', need: 'play',
    price: 49000, stock: 30, image: '/images/products/supplies/rope.jpg', badge: 'Mua lẻ',
    description: 'Đồ chơi thắt nút cho các buổi chơi kéo nhẹ có giám sát.',
    items: [['Dây thừng nút', '1 chiếc · 18 cm', 'Sợi cotton', 'Dùng để chơi kéo nhẹ.']],
    usage: 'Dành cho chó. Chọn đồ chơi theo kích thước của bé.',
    caution: 'Thay khi tưa sợi, rách hoặc có phần rời.', related: []
  },
  {
    slug: 'refill-xit-be-mat', name: 'Refill xịt làm sạch bề mặt', species: 'all', kind: 'refill', need: 'clean',
    price: 79000, stock: 25, image: '/images/products/food/refill.jpg', badge: 'Refill',
    description: 'Gói đóng kín tương thích với chai xịt 250 ml trong Fresh & Clean Box.',
    items: [['Gói refill', '1 gói · 250 ml', 'Dung dịch enzyme theo nhãn nhà cung cấp', 'Chỉ nạp vào chai xịt tương thích theo hướng dẫn trên nhãn.']],
    usage: 'Dùng cho bề mặt tương thích ở khu sinh hoạt. Để bề mặt khô trước khi cho bé quay lại.',
    caution: 'Không xịt lên thú cưng. Không trộn với chất làm sạch khác.', related: ['fresh-clean-box']
  }
]

export const guides = [
  {
    slug: 'nhung-ngay-dau', title: 'Đón bé về nhà cần chuẩn bị gì?', tag: 'Mới bắt đầu', image: '/images/guides/guide-welcome.jpg',
    summary: 'Sắp xếp góc nghỉ, thức ăn và đồ dùng trước ngày đầu ở nhà mới.',
    content: 'Chuẩn bị một góc yên tĩnh với nước sạch và chỗ nằm. Cho bé tự khám phá từng khu vực và giữ lịch sinh hoạt ổn định.\nChọn khăn lau và đồ chơi theo loài, kích thước và tính cách. Kiểm tra nhãn và cho bé làm quen dần với từng món.'
  },
  {
    slug: 've-sinh-can-ho', title: 'Giữ góc của bé sạch và gọn', tag: 'Vệ sinh', image: '/images/guides/guide-clean.jpg',
    summary: 'Phân biệt đồ dùng cho bé với đồ làm sạch khu sinh hoạt.',
    content: 'Dùng khăn riêng cho thú cưng và bề mặt. Giặt và phơi khô khăn sau mỗi lượt dùng.\nĐọc hướng dẫn sản phẩm vệ sinh và để bề mặt khô theo nhãn trước khi cho bé tiếp xúc.'
  },
  {
    slug: 'chon-do-choi', title: 'Chọn đồ chơi phù hợp cho bé', tag: 'Vui chơi', image: '/images/guides/guide-play.jpg',
    summary: 'Kiểm tra kích thước, cách chơi và dấu hiệu cần thay đồ chơi.',
    content: 'Chọn kích thước phù hợp, tránh món có thể lọt sâu vào miệng. Luôn giám sát khi chơi, nhất là với dây và món có bộ phận rời.\nCất đồ chơi sau khi dùng. Thay món nứt, rách hoặc có sợi bị tưa.'
  }
]
