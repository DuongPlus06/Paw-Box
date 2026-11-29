const ingredientsByType = {
  puppy: ['Bột phụ phẩm gà', 'Gạo xay và ngô', 'Mỡ gà và dầu cá', 'Xơ củ cải đường và hỗn hợp vitamin, khoáng'],
  kitten: ['Bột phụ phẩm gà và sản phẩm từ trứng', 'Gạo lứt và gạo xay', 'Mỡ gà và dầu cá', 'Taurine và hỗn hợp vitamin, khoáng'],
  adultDog: ['Thịt gà', 'Gạo', 'Nguồn chất béo và hỗn hợp vitamin, khoáng'],
  adultCat: ['Thịt gà và bột cá', 'Gạo và bột protein ngô', 'Mỡ bò và trứng khô', 'Taurine và hỗn hợp vitamin, khoáng'],
  dogTreat: ['Bí đỏ', 'Yến mạch, lúa mạch và lúa mạch đen', 'Hạt lanh và cà rốt'],
  catTreat: ['Bột phụ phẩm gà', 'Ngô xay, bột mì và gạo xay', 'Mỡ động vật, men bia khô và taurine']
}

const food = (type, description, care) => ({
  description, care, ingredients: ingredientsByType[type]
})
const item = (description, care) => ({ description, care })
const checkMainFood = 'Nếu muốn dùng làm bữa chính, hãy đối chiếu loài, giai đoạn và tuyên bố đáp ứng dinh dưỡng trên nhãn sản phẩm.'
const keepLabel = 'Giữ gói gốc, thông tin số lô và hạn dùng. Cất kín theo hướng dẫn trên nhãn.'
const useTreats = 'Dùng làm phần thưởng, theo giới hạn ghi trên nhãn. Chọn kích thước miếng theo cách nhai của bé.'
const watchRope = 'Chơi dưới sự giám sát. Bỏ đồ chơi khi nút lỏng, dây tưa hoặc có phần bị đứt.'
const details = {
  'hat-le-cho': food('adultDog',
    'Túi hạt 400 g dành cho chó trưởng thành, cùng dòng với Daily Balance Meal Box bản chó. Túi có khóa kéo, thích hợp khi muốn mua riêng thức ăn với khối lượng lớn hơn một gói dùng thử.',
    checkMainFood + ' ' + keepLabel),
  'hat-le-meo': food('adultCat',
    'Túi hạt 400 g cho mèo trưởng thành, cùng dòng với Daily Balance Meal Box bản mèo. Túi khóa kéo giúp dễ lấy lượng cần dùng rồi đóng kín.',
    checkMainFood + ' ' + keepLabel),
  'snack-le-cho': food('dogTreat',
    'Gói bánh thưởng 25 g cho chó trưởng thành, cùng dòng với Healthy Treat Box. Quy cách nhỏ tiện mang khi đi dạo hoặc dùng trong những buổi chơi có thưởng.',
    useTreats + ' ' + keepLabel),
  'snack-le-meo': food('catTreat',
    'Gói snack 25 g dành cho mèo trưởng thành. Có thể chọn mua một gói riêng để thử trước khi chọn hộp Healthy Treat Box.',
    useTreats + ' ' + keepLabel),
  'luoc-chai-long-tu-don': item(
    'Lược dài khoảng 17 cm, đầu chải làm bằng thép không gỉ và thân nhựa ABS. Nút gỡ đẩy phần lông mắc giữa các chân kim ra sau khi chải.',
    'Chải nhẹ theo chiều lông. Gỡ lông và lau khô lược trước khi cất. Tránh dùng trên vùng da tổn thương.'),
  'kem-cat-mong': item(
    'Kềm dài khoảng 12 cm với lưỡi cong bằng thép không gỉ và hai vòng cầm bọc mềm. Chọn sản phẩm theo cỡ móng của chó hoặc mèo.',
    'Dùng theo hướng dẫn đi kèm. Nếu lần đầu cắt móng, nhờ người có kinh nghiệm hướng dẫn. Lau sạch và cất ở nơi khô.'),
  'tui-ve-sinh-cuon': item(
    'Ba cuộn với 15 túi mỗi cuộn. Mỗi túi cỡ 22 × 30 cm, có đường răng cưa để tách khỏi cuộn khi cần.',
    'Để cuộn trong túi đi dạo hoặc hộp đựng vừa cỡ. Buộc kín và bỏ túi đã dùng vào thùng rác.'),
  'binh-nuoc-di-dao': item(
    'Bình dung tích 350 ml kèm máng uống silicone gập được và dây đeo. Dùng khi đi dạo hoặc khi cần chuẩn bị nước trên đường.',
    'Dùng với nước sạch. Đổ bỏ nước thừa, rửa bình và máng rồi để khô sau khi dùng.'),
  'starter-food-box-cho': food('puppy',
    'Bốn gói 40 g và một thẻ đọc nhãn cho người mới chăm chó con đã cai sữa. Các gói nhỏ giúp mở từng gói khi cần so sánh kích thước hạt và mức độ bé chấp nhận thức ăn.',
    'Kiểm tra thức ăn có nhãn dành cho giai đoạn tăng trưởng và đáp ứng cỡ giống ghi trên bao bì. Khối lượng mỗi gói là khối lượng đóng gói.'),
  'starter-food-box-meo': food('kitten',
    'Bốn gói 40 g cho mèo con đã cai sữa, kèm thẻ đối chiếu giai đoạn, thành phần và hướng dẫn cho ăn. Dùng thẻ để ghi lại loại bé đã thử.',
    'Đọc nhãn dành riêng cho mèo con và làm theo hướng dẫn đổi thức ăn của hãng.'),
  'daily-balance-meal-box-cho': food('adultDog',
    'Bảy gói hạt 60 g cho chó trưởng thành, đóng riêng để dễ cất và mang theo. Phù hợp để xem thử một dòng bữa ăn trước khi chọn gói refill cùng loài.',
    checkMainFood + ' Cân theo lượng phù hợp trên nhãn vì một gói có thể không bằng một bữa.'),
  'daily-balance-meal-box-meo': food('adultCat',
    'Bảy gói hạt 60 g cho mèo trưởng thành, giúp cân và chia lượng thức ăn theo thói quen của từng bé. Có gói refill dành riêng cho phiên bản mèo.',
    checkMainFood + ' Đối chiếu cả thành phần lẫn bảng phân tích dinh dưỡng khi chọn mua.'),
  'healthy-treat-box-cho': food('dogTreat',
    'Ba gói bánh thưởng 25 g cho chó trưởng thành, phù hợp để dự trữ cho các buổi tập ngắn hoặc những lần chơi có thưởng.',
    useTreats + ' Kiểm tra ngũ cốc nếu chó đang ăn theo chế độ giới hạn thành phần.'),
  'healthy-treat-box-meo': food('catTreat',
    'Ba gói snack hạt nhỏ 25 g cho mèo trưởng thành. Có thể mở từng gói khi tập tương tác hoặc làm quen đồ chơi.',
    useTreats + ' Nếu mèo cần tránh một nguồn đạm, hãy kiểm tra toàn bộ nhãn và thông tin sản xuất.'),
  'meal-play-combo-cho': food('adultDog',
    'Combo có ba gói hạt 60 g cùng dòng với refill cho chó và một dây thừng nút cotton 18 cm. Phần thành phần bên dưới chỉ áp dụng cho gói thức ăn.',
    keepLabel + ' Tách đồ chơi khỏi bao thức ăn khi cất. ' + watchRope),
  'meal-play-combo-meo': food('adultCat',
    'Combo gồm ba gói hạt 60 g như bản refill cho mèo, cần trêu và một bộ cào móng kèm gói cỏ mèo. Phần thành phần bên dưới chỉ áp dụng cho gói thức ăn.',
    'Cất cần và gói cỏ mèo riêng khỏi thức ăn. Giám sát buổi chơi và ngừng dùng cỏ mèo nếu bé phản ứng bất thường.'),
  'refill-bua-an-cho': food('adultDog',
    'Ba gói bổ sung 60 g dành cho phiên bản Daily Balance Meal Box cho chó trưởng thành. Giữ nguyên từng gói và dùng khi cần mua thêm phần thức ăn trong box.',
    keepLabel + ' Đối chiếu tên dòng, loài và nhãn trước khi mua lại.'),
  'refill-bua-an-meo': food('adultCat',
    'Ba gói bổ sung 60 g cho mèo trưởng thành, cùng dòng với Daily Balance Meal Box cho mèo. Quy cách đóng riêng giúp thay từng gói khi dùng hết.',
    keepLabel + ' Gói có dấu hiệu hở hoặc hư hỏng nên được bỏ.'),
  'day-hemp-cho': item(
    'Dây thắt nút dài khoảng 20 cm, dùng để chơi kéo nhẹ với chó. Dây bện từ sợi gai dầu (hemp). Chọn theo kích thước miệng và thói quen chơi của bé.',
    watchRope + ' Giặt theo nhãn và để khô hẳn trước khi cất.'),
  'bong-cao-su-cho': item(
    'Bóng tròn bề mặt nhám, đường kính khoảng 6,5 cm, bằng cao su tự nhiên theo mẫu. Bề mặt có vân giúp dễ cầm khi ném và nhặt.',
    'Chọn bóng lớn hơn mức chó có thể ngậm nuốt. Kiểm tra vết nứt trước mỗi buổi chơi. Rửa theo nhãn và để ráo sau khi dùng.'),
  'bo-choi-meo': item(
    'Bộ gồm cần trêu cán gỗ dây cotton dài 35 cm, tấm carton sóng 24 × 15 cm và gói cỏ mèo 2 g. Có thể dùng tấm cào riêng để quan sát bé có thích mặt carton hay không.',
    'Đặt tấm cào trên mặt phẳng. Cất dây và gói cỏ sau khi chơi, kiểm tra các mảnh rời và theo dõi phản ứng với cỏ mèo.'),
  'bat-an-cham': item(
    'Bát gốm tráng men đường kính khoảng 18 cm, có rãnh chia thức ăn thành các cụm nhỏ. Chọn độ rộng và độ sâu của rãnh theo mõm của chó hoặc mèo.',
    'Đặt trên mặt phẳng và quan sát ở lần dùng đầu. Rửa bát sau mỗi bữa, kiểm tra chỗ sứt hoặc rạn trước khi dùng lại.'),
  'khan-lau': item(
    'Khăn microfiber 25 × 25 cm để thấm ẩm ở bàn chân hoặc lau nhẹ lông bẩn. Kích thước nhỏ thuận tiện để riêng một chiếc cho từng bé.',
    'Lau bằng khăn sạch hơi ẩm, giặt riêng sau khi dùng và phơi khô. Dùng khăn khác cho mặt sàn hay khay vệ sinh.'),
  'day-cotton': item(
    'Dây cotton bện có nút, dài khoảng 18 cm. Cầm một đầu khi chơi kéo nhẹ và chọn cỡ phù hợp với miệng chó.',
    watchRope + ' Phơi khô hoàn toàn sau khi làm sạch.'),
  'refill-xit-be-mat': item(
    'Gói refill 250 ml cho chai xịt làm sạch bề mặt cùng mẫu. Nhãn thực tế cần ghi rõ dòng chai tương thích, bề mặt dùng được và cách nạp.',
    'Thử ở một góc khuất theo hướng dẫn. Dùng trên bề mặt theo nhãn; cho chó mèo quay lại khu vực sau khi bề mặt khô.'),
  'starter-box-cho': item(
    'Bộ chăm sóc cơ bản cũ dành cho chó, gồm khăn microfiber, dây cotton, chai tạo bọt rỗng và thẻ hướng dẫn.',
    'Dùng khăn riêng cho thú cưng. Chỉ nạp dung dịch tương thích vào chai. ' + watchRope),
  'starter-box-meo': item(
    'Bộ chăm sóc cơ bản cũ dành cho mèo, gồm khăn microfiber, cần trêu cán gỗ dây cotton và thẻ hướng dẫn.',
    'Giữ khăn sạch và khô giữa các lần dùng. Cất cần chơi ngoài tầm với sau buổi chơi.'),
  'fresh-clean-box': item(
    'Bộ vệ sinh cũ gồm chai dầu gội cho chó 200 ml, chai xịt 250 ml để làm sạch bề mặt và hai khăn microfiber.',
    'Đọc nhãn của từng chai. Dùng khăn riêng cho bề mặt và lông. Đợi bề mặt đã xịt khô hẳn trước khi cho thú cưng quay lại.'),
  'eco-play-box': item(
    'Bộ đồ chơi cũ gồm dây cotton 18 cm và bóng cao su nhám đường kính 6,5 cm để luân phiên giữa trò kéo và trò ném nhặt.',
    watchRope + ' Chọn bóng theo kích thước miệng và ngừng dùng nếu bóng nứt hoặc mất mảnh.')
}
export const detailsFor = slug => Object.hasOwn(details, slug) ? details[slug] : undefined
