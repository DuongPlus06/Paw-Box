# Paw&Box

Cửa hàng mẫu cho chó và mèo, xây bằng Node.js 24, Express và SQLite. Giao diện tiếng Việt có ba nhóm sản phẩm gồm hộp đồ ăn và dinh dưỡng, vật phẩm và phụ kiện, combo và tùy chọn linh hoạt. Website hỗ trợ mua lẻ, refill, gợi ý theo hồ sơ thú cưng, hướng dẫn QR, đặt đơn và đăng ký giao định kỳ demo.

## Chạy trên máy Windows này

Mở PowerShell trong thư mục dự án và chạy:

```powershell
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

Mở [cửa hàng](http://127.0.0.1:3000/) hoặc [trang quản trị](http://127.0.0.1:3000/admin). Lần chạy đầu tạo cơ sở dữ liệu tại `data/pawbox.sqlite` và mật khẩu quản trị ngẫu nhiên tại `data/admin-password.txt`. Bạn cũng có thể đặt biến môi trường `ADMIN_PASSWORD` trước khi khởi động.

Trên máy khác đã có Node.js 24 trở lên, dùng `npm ci` rồi `npm start`. Máy chủ mặc định lắng nghe tại `127.0.0.1:3000`. Biến `PORT` đổi cổng, `HOST` đổi địa chỉ lắng nghe và `PAWBOX_DATA` đổi thư mục dữ liệu.

## Triển khai trên Railway

- Kết nối nhánh `main` và dùng lệnh chạy `npm start`. Khi chạy trên Railway, ứng dụng mặc định lắng nghe tại `0.0.0.0` và dùng cổng từ `PORT`. Nếu domain có Target Port cố định, đặt biến `PORT` trùng cổng đó, ví dụ `8080`. Có thể dùng `/health` làm Healthcheck Path.
- Ứng dụng lấy domain HTTPS từ `RAILWAY_PUBLIC_DOMAIN` để tạo mã QR và kiểm tra nguồn của các biểu mẫu. Có thể đặt `PUBLIC_URL` nếu cần chỉ định địa chỉ khác. Đặt biến `ADMIN_PASSWORD` cho trang quản trị.
- Gắn Railway Volume tại `/data` để giữ SQLite và dữ liệu sau khi triển khai lại. Ứng dụng dùng thư mục mount Railway tự cung cấp. Nếu đã đặt `PAWBOX_DATA`, trỏ biến này đến cùng thư mục.

## Dùng bản trải nghiệm

- Đặt hàng chỉ ghi nhận đơn và cập nhật tồn kho demo. Dùng thông tin nhận hàng mẫu khi thử. Phí giao hàng demo là 30.000 ₫ và miễn phí từ 350.000 ₫.
- Quản trị viên có thể thêm, chỉnh sửa hoặc ẩn sản phẩm và bài viết, chỉnh giá và tồn kho, xem phản hồi và cập nhật trạng thái đơn. Ảnh sản phẩm đặt trong `public/images` và được tham chiếu bằng đường dẫn như `/images/products/food/starter.jpg`.
- [Giao định kỳ](http://127.0.0.1:3000/subscription) lưu yêu cầu mỗi 2 hoặc 4 tuần cho hộp bữa ăn hoặc refill theo loài. Khách chỉnh địa chỉ, đổi chu kỳ hoặc hủy trong tài khoản. Quản trị viên xem yêu cầu trong mục Đăng ký định kỳ.
- Cơ sở dữ liệu mới có danh mục và cẩm nang trống. Thêm nội dung qua trang quản trị.
- Mã QR tải được trên trang hướng dẫn của từng sản phẩm. Đặt `PUBLIC_URL` thành địa chỉ gốc mà thiết bị quét truy cập được trước khi tải mã để in hoặc chia sẻ. Khi thử qua mạng nội bộ, đặt thêm `HOST=0.0.0.0` và dùng địa chỉ IP nội bộ trong `PUBLIC_URL`. Mã tạo với cấu hình mặc định dẫn đến máy đang chạy website.
- Ảnh, cấu hình sản phẩm, tồn kho và giá là dữ liệu minh họa. Thông tin thành phần và điều kiện giao dịch cần được xác nhận trước khi mở bán.

## Tài khoản khách hàng

Đăng ký và đăng nhập bằng email tại `/account/login`. Đơn tạo khi đăng nhập xuất hiện trong lịch sử mua hàng. Khi đăng nhập, hệ thống gắn các đơn và đăng ký khách đã tạo trên trình duyệt hiện tại vào tài khoản. Trang `/subscription` cho phép chọn địa chỉ và chu kỳ 2 hoặc 4 tuần, cập nhật thông tin hoặc hủy đăng ký. Hệ thống ghi nhận lịch mong muốn và chưa thực hiện giao hàng hay thu tiền.

Đặt `PUBLIC_URL` là địa chỉ HTTPS của cửa hàng hoặc dùng domain Railway có sẵn. Thêm thông tin ứng dụng dưới đây để bật từng nút đăng nhập. Nhập khóa bí mật trong biến môi trường của máy chủ.

| Phương thức | Biến môi trường | Callback cần đăng ký |
|---|---|---|
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | `https://<domain>/auth/google/callback` |
| Facebook | `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET` | `https://<domain>/auth/facebook/callback` |

Khách đã có tài khoản nên đăng nhập trước rồi chọn **Liên kết** trong trang tài khoản để dùng Google hoặc Facebook với cùng lịch sử. Khi triển khai lại, gắn Volume cho SQLite để giữ lịch sử đơn hàng, địa chỉ refill và tài khoản.

Trên Railway, dùng `PUBLIC_URL=https://paw-box-production.up.railway.app`. Đăng ký hai callback sau trong bảng điều khiển của từng ứng dụng, rồi lưu các biến tương ứng trong **Railway → Variables** và triển khai lại.

- Google — `https://paw-box-production.up.railway.app/auth/google/callback`
- Facebook — `https://paw-box-production.up.railway.app/auth/facebook/callback`

Trong **Tài khoản → Cài đặt tài khoản**, khách có thể sửa tên hiển thị. Tài khoản email cần nhập mật khẩu hiện tại để đổi mật khẩu. Khi đổi thành công, phiên hiện tại được giữ và các phiên đăng nhập khác được thu hồi.

## Ảnh giao diện

`public/images/banners/christmas-campaign.jpg` được tạo bằng ImageGen từ ảnh Meal & Play Combo Box. Prompt giữ nguyên hộp kraft và ba túi thức ăn, đặt trên nền xanh thông với cành thông, quả châu đỏ và ánh đèn vàng. Phần dưới ảnh để tối và thoáng để đặt nội dung banner.

Ảnh trong [public/images](public/images) được tạo bằng ImageGen tích hợp và tối ưu sang JPEG. Bộ prompt dùng các mô tả sau.

| Ảnh | Nội dung prompt |
|---|---|
| `hero.jpg` | Ảnh thương mại chân thực, chó golden và mèo mướp ngồi cạnh hộp kraft mở có biểu tượng chân thú và chữ PAW&BOX, nền xanh olive, ánh sáng mềm từ trái. |
| `starter.jpg`, `clean.jpg`, `play.jpg` | Ảnh sản phẩm khung ngang trên nền trơn. Ba hộp kraft mở lần lượt chứa khăn, chai bơm, dây nút và thẻ; dầu gội, xịt và khăn; dây cotton và bóng cao su cam đất. |
| `cat.jpg`, `towel.jpg`, `rope.jpg`, `refill.jpg` | Ảnh danh mục tối giản với ánh sáng ban ngày. Hộp mèo có khăn, cần chơi gỗ và thẻ kraft. Các ảnh còn lại chụp khăn microfiber màu kem, dây cotton xanh kem và túi refill xanh cạnh chai xịt. |
| `guide-welcome.jpg`, `guide-clean.jpg`, `guide-play.jpg` | Ba ảnh cẩm nang chụp mèo mướp khám phá phòng khách, tay gấp khăn cạnh chai xịt và chó golden chơi dây cotton cùng người, dùng tông kem và xanh lá dịu. |
| `food-hero.jpg` | Chó golden và mèo mướp trên nền xanh sage, cạnh hộp PAW&BOX có gói thức ăn, bát đất nung và dây cotton. |
| `food-starter.jpg`, `food-daily.jpg`, `food-treat.jpg`, `food-refill.jpg` | Ảnh catalogue với các gói thức ăn đóng kín tông kem, xanh sage và cam đất. Hộp khởi đầu có thẻ, hộp bữa ăn có bát hạt, hộp thưởng có đĩa snack và refill có các gói đứng cạnh nhau. |
| `meal-play.jpg`, `cat-combo.jpg`, `cat-play.jpg`, `slow-bowl.jpg`, `hemp-toy.jpg`, `rubber-ball.jpg` | Ảnh combo đồ ăn với dây cotton hoặc cần trêu mèo và ảnh phụ kiện chụp riêng trên nền trơn, với ánh sáng tự nhiên dịu. |
| `{starter,daily,treat,refill,combo}-{dog,cat}.jpg` | Chỉnh ảnh sản phẩm bằng ImageGen. Giữ phối cảnh catalogue, ánh sáng mềm và vật liệu kraft. In dấu chân và chữ **PAW&BOX** trực tiếp trên hộp hoặc túi. Bản chó dùng mặt chó tai cụp trên nền xanh sage. Bản mèo dùng mặt mèo tai nhọn có ria trên nền cam đất. |
| `{starter,daily,treat,refill,combo}-{dog,cat}-v2.jpg`, `retail-{kibble,treat}-{dog,cat}.jpg` | Dựa trên ảnh túi thức ăn bán lẻ do người dùng cung cấp. Bao bì Paw&Box dùng nhãn kem viền vàng, chân dung thú cưng, tên và khối lượng ngắn gọn. Bản chó xanh thông và bản mèo cam đất. Phối cảnh quầy gỗ, ánh sáng ấm và nền kệ mờ. |
| `grooming-brush.jpg`, `pet-nail-clippers.jpg`, `waste-bag-refills.jpg`, `travel-water-bottle.jpg` | Ảnh chụp lược có nút gỡ, kềm móng, ba cuộn túi vệ sinh và bình nước có máng gập. Dùng nền sage hoặc kem và làm rõ chi tiết vật liệu. |

Ảnh được phân loại trong `public/images`: `products/food` (đồ ăn), `products/supplies` (phụ kiện), `guides` (cẩm nang), `banners` và `site` (giao diện). Máy chủ tự chuyển các đường dẫn cũ trong SQLite khi khởi động.

Trong admin, thêm/sửa sản phẩm hoặc bài viết bằng cách chọn ảnh JPG, PNG hay WebP tối đa 5 MB. Khi sửa, để trống để giữ ảnh cũ. Ảnh mới được đặt tên ngẫu nhiên và lưu tại `<PAWBOX_DATA>/uploads/products/<nhóm>` hoặc `<PAWBOX_DATA>/uploads/guides`, phục vụ qua `/images/uploads/`. Thư mục này nằm cùng vùng dữ liệu SQLite; khi sao lưu hoặc triển khai cần giữ cả thư mục dữ liệu trên Volume.

## AI shop assistant

Set `CEREBRAS_API_KEY` in Railway service Variables to enable the assistant. For local development it can be placed in `data/.env`, which is ignored by Git. The assistant calls `https://api.cerebras.ai/v1/chat/completions` using `inkling-2-small`, with streaming and strict JSON Schema output. Create an API key at https://cloud.cerebras.ai/. An OpenRouter key cannot authenticate with Cerebras. Usage and billing follow your Cerebras account plan.

The assistant receives public catalog and policy information plus the customer's chat messages. It has no access to account records or order details. Conversation context is held in server memory for 15 minutes. Chat messages and public store facts are sent to Cerebras, subject to their data policies. No personal account records or payment details are included in the store context. An instruction and server-validated JSON response gate restrict replies to Paw&Box topics, but model classification is probabilistic and should be verified against real off-topic prompts before launch. The service limits requests to eight per IP per minute and six concurrent requests per server process.
