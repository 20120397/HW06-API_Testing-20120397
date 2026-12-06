# Báo Cáo Lỗi Hệ Thống (Bug Report — EShop SUT)

Qua quá trình kiểm thử tự động 131 test case trên `http://localhost:3000` (kết hợp rà soát mã nguồn và kiểm chứng HTTP trực tiếp), tôi phát hiện **8 lỗi thật (genuine bugs)** trên cả ba API đã chọn, trong đó có các lỗ hổng nghiêm trọng về bảo mật (`SEC-01`, `SEC-02`, `SEC-03`, `SEC-06`) và sai lệch trạng thái nghiệp vụ (`FR-04`, `FR-08`, `FR-17`).

---

## Bảng Tổng Hợp 8 Lỗi Phát Hiện

| Bug ID | API liên quan | Mức độ | Phân loại | Tóm tắt lỗi | Test case phát hiện |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **BUG-01** | `PUT /api/users/me` | **Critical** | Security (`SEC-06`) | Mass Assignment: user thường gửi `"role": "admin"` tự nâng quyền quản trị | `TC-API1-EXT-01` |
| **BUG-02** | `GET /api/users/me` | **High** | Security (`SEC-01`) | Trả về trường `password` plaintext và `reset_token` trong JSON hồ sơ | `TC-API1-EXT-02` |
| **BUG-03** | `PUT /api/users/me` | **Medium** | Validation & State (`FR-04`) | Không kiểm tra đầu vào (nhận chuỗi rỗng, SĐT sai định dạng, mảng JSON) và partial update ghi đè `null` | `TC-API1-005..016`, `TC-API1-020`, `TC-API1-EXT-03`, `TC-API1-EXT-06` |
| **BUG-04** | `POST /api/checkout` | **Critical** | Business Logic (`FR-08`) | Tin tưởng mù quáng `total_amount` từ client (cho phép đặt đơn 30 triệu với giá `1,000 ₫` hoặc số âm) | `TC-API2-002..008`, `TC-API2-EXT-01` |
| **BUG-05** | `POST /api/checkout` | **High** | State Machine (`FR-08`) | Cho phép checkout khi giỏ hàng rỗng và không xóa giỏ hàng sau khi checkout thành công | `TC-API2-EXT-02`, `TC-API2-EXT-03`, `TC-API2-EXT-04` |
| **BUG-06** | `GET /api/orders/:id` | **High** | Security (`SEC-02` / IDOR) | Truy cập chi tiết bất kỳ đơn hàng nào không cần JWT Token | `TC-API2-EXT-05` |
| **BUG-07** | `POST /api/admin/coupons` | **Critical** | Security (`SEC-03`, `FR-12`) | Broken RBAC: tài khoản `role = 'user'` vẫn tạo được coupon giảm giá phía Admin | `TC-API3-029`, `TC-API3-EXT-01`, `TC-API3-EXT-02` |
| **BUG-08** | `POST /api/admin/coupons` | **Medium** | Validation & Error Leak (`FR-17`) | Ép ngầm `max_uses_per_user = 0` thành `1`, cho tạo coupon `code = null` và rò rỉ HTTP `500 SQLITE_CONSTRAINT` | `TC-API3-021`, `TC-API3-EXT-03..06` |

---

## Chi Tiết Từng Lỗi & Bằng Chứng HTTP Thực Tế

### BUG-01: Leo thang đặc quyền (Mass Assignment `role = "admin"`) qua `PUT /api/users/me`
- **Mức độ:** Critical | **Liên quan:** `SEC-06`, `FR-04`
- **Các bước tái hiện:**
  1. Đăng nhập tài khoản khách hàng `test@eshop.com` (`role = 'user'`) để lấy JWT.
  2. Gửi `PUT /api/users/me` kèm body `{"name":"Test User","shipping_address":"123 Le Loi","phone":"0912345678","role":"admin"}`.
  3. Gọi `GET /api/users/me` với chính token đó.
- **Kết quả kỳ vọng:** Từ chối bằng `400`/`403` hoặc bỏ qua hoàn toàn trường `role`, giữ nguyên `role = "user"`.
- **Kết quả thực tế:** API trả `200 OK` (`{"message":"Profile updated"}`) và cập nhật cột `role` trong DB thành `"admin"`.

![BUG-01 Evidence](../evidence/bug-01.png)

---

### BUG-02: Lộ mật khẩu plaintext trong phản hồi `GET /api/users/me`
- **Mức độ:** High | **Liên quan:** `SEC-01`
- **Các bước tái hiện:** Đăng nhập và gọi `GET http://localhost:3000/api/users/me` kèm `Authorization: Bearer <user_token>`.
- **Kết quả kỳ vọng:** Chỉ trả về thông tin hồ sơ an toàn (`id`, `name`, `email`, `role`, `shipping_address`, `phone`), tuyệt đối không chứa `password` và `reset_token`.
- **Kết quả thực tế:** Trả về nguyên dòng bản ghi bảng `users` bao gồm `"password":"Test1234!"` dưới dạng văn bản thuần.

![BUG-02 Evidence](../evidence/bug-02.png)

---

### BUG-03: Thiếu validation `FR-04`, ép kiểu mảng JSON và partial update ghi đè `null` ở `PUT /api/users/me`
- **Mức độ:** Medium | **Liên quan:** `FR-04`
- **Các bước tái hiện:**
  1. Gửi `PUT /api/users/me` với `phone: "1912345678"` (không bắt đầu bằng `0`) hoặc `name: ""`, `name: ["array"]`.
  2. Gửi partial update chỉ chứa `{"name": "Partial Name"}`.
- **Kết quả kỳ vọng:** Từ chối input sai định dạng bằng `400 Bad Request`; partial update phải giữ nguyên `shipping_address` và `phone` hiện có.
- **Kết quả thực tế:** Tất cả input sai định dạng đều trả `200 OK`, mảng `["array"]` bị ép thành chuỗi lưu vào DB, và partial update ghi đè `shipping_address = null`, `phone = null`.

![BUG-03 Evidence](../evidence/bug-03.png)

---

### BUG-04: Chấp nhận `total_amount` giả mạo từ client (Price Tampering) ở `POST /api/checkout`
- **Mức độ:** Critical | **Liên quan:** `FR-08`
- **Các bước tái hiện:**
  1. Thêm `iPhone 15 Pro Max` (giá `30,000,000 ₫`) vào giỏ hàng qua `POST /api/cart`.
  2. Gửi `POST /api/checkout` với body `{"total_amount": 1000, "shipping_address": "123 Le Loi, Q1"}`.
- **Kết quả kỳ vọng:** Backend tự tính lại tổng tiền từ giỏ hàng (`30,000,000 ₫`) hoặc từ chối bằng `400`.
- **Kết quả thực tế:** API trả `200 OK` và lưu đơn hàng mới với `total_amount = 1000` (tương tự khi gửi `0` hoặc `-500000`).

![BUG-04 Evidence](../evidence/bug-04.png)

---

### BUG-05: Cho phép checkout với giỏ hàng rỗng và không xóa giỏ hàng sau checkout
- **Mức độ:** High | **Liên quan:** `FR-08`
- **Các bước tái hiện:**
  1. Dùng tài khoản mới chưa thêm sản phẩm gọi `POST /api/checkout`.
  2. Sau khi một tài khoản có giỏ hàng checkout thành công, gọi `GET /api/cart`.
- **Kết quả kỳ vọng:** Giỏ hàng rỗng phải bị từ chối `400`; sau khi checkout thành công, `GET /api/cart` phải trả về `[]`.
- **Kết quả thực tế:** Checkout khi giỏ rỗng vẫn trả `200 OK`, và giỏ hàng sau checkout vẫn giữ nguyên các mặt hàng cũ.

![BUG-05 Evidence](../evidence/bug-05.png)

---

### BUG-06: Truy cập chi tiết đơn hàng `GET /api/orders/:id` không cần JWT (IDOR)
- **Mức độ:** High | **Liên quan:** `SEC-02`, `FR-11`
- **Các bước tái hiện:** Gửi `GET http://localhost:3000/api/orders/<orderId>` không kèm header `Authorization`.
- **Kết quả kỳ vọng:** Từ chối bằng `401 Unauthorized` và kiểm tra quyền sở hữu `user_id` của đơn hàng.
- **Kết quả thực tế:** Trả về `200 OK` cùng toàn bộ thông tin đơn hàng (`user_id`, `total_amount`, `shipping_address`) cho bất kỳ ai dò ID.

![BUG-06 Evidence](../evidence/bug-06.png)

---

### BUG-07: Thiếu kiểm tra `role = 'admin'` (Broken RBAC) trên `POST /api/admin/coupons`
- **Mức độ:** Critical | **Liên quan:** `SEC-03`, `FR-12`, `FR-17`
- **Các bước tái hiện:**
  1. Đăng nhập tài khoản khách hàng thường (`role = 'user'`).
  2. Gửi `POST /api/admin/coupons` với payload tạo mã giảm `100%` (`discount_value: 100`, `min_order_amount: 0`).
- **Kết quả kỳ vọng:** Trả về `403 Forbidden` vì endpoint Admin bắt buộc `role === 'admin'`.
- **Kết quả thực tế:** API chỉ kiểm tra token hợp lệ (`authenticateToken`) mà không kiểm tra `req.user.role`, cho phép khách hàng tự tạo mã giảm giá `200 OK`.

![BUG-07 Evidence](../evidence/bug-07.png)

---

### BUG-08: Ép ngầm `max_uses_per_user = 0` thành `1`, nhận `code = null` và rò rỉ HTTP `500`
- **Mức độ:** Medium | **Liên quan:** `FR-17`
- **Các bước tái hiện:**
  1. Gửi `POST /api/admin/coupons` với `max_uses_per_user: 0` hoặc `code: null`.
  2. Gửi `POST /api/admin/coupons` với mã đã tồn tại `"SAVE10"`.
- **Kết quả kỳ vọng:** Từ chối bằng `400 Bad Request` (hoặc `409 Conflict` khi trùng mã).
- **Kết quả thực tế:** `max_uses_per_user: 0` bị biểu thức `max_uses_per_user || 1` âm thầm đổi thành `1` và trả `200 OK`; `code: null` tạo nhiều coupon rỗng tên; còn trùng `"SAVE10"` đẩy nguyên thông báo nội bộ `500 SQLITE_CONSTRAINT: UNIQUE constraint failed: coupons.code`.

![BUG-08 Evidence](../evidence/bug-08.png)
