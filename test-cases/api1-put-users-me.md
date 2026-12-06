# API 1 — `PUT /api/users/me`

- **Pool:** Pool A — Authentication, Categories, and Products
- **Feature:** FR-04: Quản lý hồ sơ cá nhân
- **Số test case sinh ban đầu:** 38

## Bước 1: Sinh test case theo 4 kỹ thuật kiểm thử

1. **Domain Partitions & BVA:** Phân hoạch lớp tương đương và giá trị biên cho từng tham số đầu vào.
2. **State Transitions:** Kiểm tra chuyển đổi trạng thái hợp lệ và bất hợp lệ theo vòng đời nghiệp vụ.
3. **Security (`SEC-01`–`SEC-07`):** Xác thực JWT, phân quyền, SQL Injection, XSS.
4. **Schema & Protocol Validation:** Cấu trúc JSON, `Content-Type`, cú pháp JSON, HTTP method.

| ID | Nhóm kỹ thuật | Tiêu đề | Điều kiện trước | Payload / Request | Kỳ vọng (Status) | Hành vi kỳ vọng |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `TC-API1-001` | EP (Valid) | Cập nhật đầy đủ cả 3 trường hợp lệ | Người dùng test@eshop.com đã đăng nhập, có JWT token hợp lệ | <code>{"name":"Nguyen Van B","shipping_address":"456 Nguyen Hue, Q1, TP.HCM","phone":"0912345678"}</code> | `200` | Cập nhật thành công cả 3 trường |
| `TC-API1-002` | EP (Valid) | Cập nhật name và shipping_address có dấu tiếng Việt UTF-8 | Đã đăng nhập với user_token | <code>{"name":"Trần Thị Minh Thư","shipping_address":"123 Lê Lợi, Phường Bến Nghé, Q1","phone":"0987654321"}</code> | `200` | Lưu chính xác chuỗi UTF-8 tiếng Việt |
| `TC-API1-003` | BVA (name) | name có độ dài tối thiểu 1 ký tự | Đã đăng nhập với user_token | <code>{"name":"A","shipping_address":"123 Le Loi","phone":"0912345678"}</code> | `200` | Chấp nhận name 1 ký tự |
| `TC-API1-004` | BVA (name) | name có độ dài 255 ký tự (biên trên hợp lệ) | Đã đăng nhập với user_token | <code>{"name":"A×255","shipping_address":"123 Le Loi","phone":"0912345678"}</code> | `200` | Chấp nhận name 255 ký tự |
| `TC-API1-005` | BVA (name) | name vượt quá 255 ký tự (256 ký tự) | Đã đăng nhập với user_token | <code>{"name":"A×256","shipping_address":"123 Le Loi","phone":"0912345678"}</code> | `400` | Từ chối vì name vượt quá độ dài tối đa |
| `TC-API1-006` | EP (name Invalid) | name là chuỗi rỗng "" | Đã đăng nhập với user_token | <code>{"name":"","shipping_address":"123 Le Loi","phone":"0912345678"}</code> | `400` | Trả về lỗi validation name không được rỗng |
| `TC-API1-007` | EP (name Invalid) | name chỉ chứa khoảng trắng "   " | Đã đăng nhập với user_token | <code>{"name":"   ","shipping_address":"123 Le Loi","phone":"0912345678"}</code> | `400` | Trả về lỗi validation name không hợp lệ |
| `TC-API1-008` | EP (name Invalid) | name là null | Đã đăng nhập với user_token | <code>{"name":null,"shipping_address":"123 Le Loi","phone":"0912345678"}</code> | `400` | Trả về lỗi validation kiểu dữ liệu name |
| `TC-API1-009` | EP (phone Format) | phone dùng định dạng quốc tế +84912345678 | Đã đăng nhập với user_token | <code>{"name":"Nguyen Van A","shipping_address":"123 Le Loi","phone":"+84912345678"}</code> | `200` | Chấp nhận số điện thoại chuẩn quốc tế +84 |
| `TC-API1-010` | BVA (phone) | phone dưới biên dưới (AI viết 8 chữ số -> sửa thành 9 chữ số) | Đã đăng nhập với user_token | <code>{"name":"Nguyen Van A","shipping_address":"123 Le Loi","phone":"091234567"}</code> | `400` | Từ chối số điện thoại 8 chữ số quá ngắn |
| `TC-API1-011` | BVA (phone) | phone vượt biên trên (AI viết 15 chữ số -> sửa thành 12 chữ số) | Đã đăng nhập với user_token | <code>{"name":"Nguyen Van A","shipping_address":"123 Le Loi","phone":"091234567890"}</code> | `400` | Từ chối số điện thoại 15 chữ số quá dài |
| `TC-API1-012` | EP (phone Invalid) | phone chứa ký tự chữ cái "abcdefghij" | Đã đăng nhập với user_token | <code>{"name":"Nguyen Van A","shipping_address":"123 Le Loi","phone":"abcdefghij"}</code> | `400` | Từ chối số điện thoại không phải chữ số |
| `TC-API1-013` | EP (shipping_address) | shipping_address là chuỗi rỗng "" | Đã đăng nhập với user_token | <code>{"name":"Nguyen Van A","shipping_address":"","phone":"0912345678"}</code> | `400` | Từ chối địa chỉ giao hàng rỗng |
| `TC-API1-014` | EP (shipping_address) | shipping_address là null | Đã đăng nhập với user_token | <code>{"name":"Nguyen Van A","shipping_address":null,"phone":"0912345678"}</code> | `400` | Từ chối shipping_address là null |
| `TC-API1-015` | BVA (shipping_address) | shipping_address rất dài (1000 ký tự) | Đã đăng nhập với user_token | <code>{"name":"Nguyen Van A","shipping_address":"D×1000","phone":"0912345678"}</code> | `400` | Từ chối hoặc giới hạn độ dài địa chỉ quá lớn |
| `TC-API1-016` | EP (Body) | Gửi body JSON rỗng {} | Đã đăng nhập với user_token | <code>{}</code> | `400` | Từ chối khi không cung cấp trường nào |
| `TC-API1-017` | State Transition | Chưa đăng nhập (401) -> Đăng nhập -> Cập nhật thành công (200) | Tài khoản test@eshop.com có token hợp lệ sau bước login | <code>{"name":"User Login OK","shipping_address":"Q3, TP.HCM","phone":"0909111222"}</code> | `200` | Sau khi có token thì cập nhật thành công |
| `TC-API1-018` | State Transition | Hồ sơ mặc định (null phone/address) -> Cập nhật đầy đủ và verify GET /api/users/me | Đã đăng nhập với user_token | <code>{"name":"Test User State 1","shipping_address":"10 Vo Van Ngan","phone":"0912345678"}</code> | `200` | Trạng thái hồ sơ chuyển sang đầy đủ thông tin |
| `TC-API1-019` | State Transition | Hồ sơ đã cập nhật -> Ghi đè thông tin mới và verify GET /api/users/me | Hồ sơ đã có dữ liệu từ TC-API1-018 | <code>{"name":"Test User V2","shipping_address":"20 Pham Van Dong","phone":"0988777666"}</code> | `200` | Dữ liệu mới ghi đè hoàn toàn dữ liệu cũ |
| `TC-API1-020` | State Transition | Partial update: chỉ gửi name, giữ nguyên phone và shipping_address cũ | Hồ sơ đã có phone=0988777666 và shipping_address='20 Pham Van Dong' | <code>{"name":"Partial Name"}</code> | `200` | Cập nhật name, giữ nguyên các trường không gửi |
| `TC-API1-021` | State Transition | Partial update: chỉ gửi phone 11 chữ số hợp lệ (01234567890) | Hồ sơ đã có name và shipping_address | <code>{"phone":"01234567890"}</code> | `200` | Cập nhật phone, giữ nguyên name |
| `TC-API1-022` | State (Idempotency) | Gửi lặp lại cùng một payload (Idempotency) | Đã đăng nhập với user_token | <code>{"name":"Idempotent User","shipping_address":"100 Hai Ba Trung","phone":"0912345678"}</code> | `200` | Trả về 200 OK ổn định khi lặp lại request |
| `TC-API1-023` | State Transition | Cập nhật đổi địa chỉ ở bước kế tiếp giữ nguyên tên mới | Đã đăng nhập với user_token | <code>{"name":"Step2 User","shipping_address":"Addr2, Q5, TP.HCM","phone":"0911111111"}</code> | `200` | Trạng thái cuối phản ánh đúng dữ liệu mới |
| `TC-API1-024` | State Transition | Cập nhật bằng token mới của tài khoản vừa tạo (register -> login -> update) | Tài khoản mới đăng ký và đăng nhập thành công | <code>{"name":"Fresh User Updated","shipping_address":"Q10, TP.HCM","phone":"0901234567"}</code> | `200` | Token mới hoạt động bình thường |
| `TC-API1-025` | Security (SEC-02) | Không truyền header Authorization | Không đính kèm token | <code>{"name":"Hacker","shipping_address":"X","phone":"0912345678"}</code> | `401` | Từ chối truy cập (Unauthorized) |
| `TC-API1-026` | Security (SEC-02) | Header Authorization thiếu prefix Bearer | Có user_token hợp lệ nhưng truyền sai định dạng | <code>{"name":"Test","shipping_address":"X","phone":"0912345678"}</code> | `401` | Từ chối truy cập do sai schema Bearer |
| `TC-API1-027` | Security (SEC-02) | Truyền JWT token giả mạo / sai chữ ký | Không yêu cầu | <code>{"name":"Test","shipping_address":"X","phone":"0912345678"}</code> | `401` | Từ chối token không hợp lệ (401) |
| `TC-API1-028` | Security (SEC-02) | Header Authorization có 'Bearer ' nhưng chuỗi token rỗng | Không yêu cầu | <code>{"name":"Test","shipping_address":"X","phone":"0912345678"}</code> | `401` | Từ chối token rỗng |
| `TC-API1-029` | Security (SEC-05) | SQL Injection trong trường name ('; DROP TABLE users; --) | Đã đăng nhập với user_token | <code>{"name":"'; DROP TABLE users; --","shipping_address":"123 Le Loi","phone":"0912345678"}</code> | `200 or 400` | Không lỗi SQL 500, bảng users nguyên vẹn |
| `TC-API1-030` | Security (SEC-05) | SQL Injection boolean-based trong trường phone (' OR '1'='1) | Đã đăng nhập với user_token | <code>{"name":"Test","shipping_address":"123 Le Loi","phone":"' OR '1'='1"}</code> | `400` | Từ chối định dạng phone hoặc xử lý an toàn |
| `TC-API1-031` | Security (SEC-04) | Stored XSS payload <script>alert(1)</script> trong name | Đã đăng nhập với user_token | <code>{"name":"<script>alert(1)</script>","shipping_address":"123 Le Loi","phone":"0912345678"}</code> | `400` | Từ chối hoặc escape an toàn thẻ script |
| `TC-API1-032` | Security (SEC-04) | Stored XSS payload <img src=x onerror=alert(1)> trong shipping_address | Đã đăng nhập với user_token | <code>{"name":"Test","shipping_address":"<img src=x onerror=alert(1)>","phone":"0912345678"}</code> | `400` | Từ chối hoặc escape an toàn thẻ img/onerror |
| `TC-API1-033` | Schema | Kiểm tra header Content-Type của response là application/json | Đã đăng nhập với user_token | <code>{"name":"Schema Test","shipping_address":"123 Le Loi","phone":"0912345678"}</code> | `200` | Header Content-Type chứa application/json |
| `TC-API1-034` | Schema | Kiểm tra JSON Schema response khi cập nhật thành công | Đã đăng nhập với user_token | <code>{"name":"Schema Test","shipping_address":"123 Le Loi","phone":"0912345678"}</code> | `200` | Trả về object user gồm {id, name, shipping_address, phone} |
| `TC-API1-035` | Schema | Kiểm tra JSON Schema phản hồi lỗi khi chưa xác thực | Không truyền token | <code>{"name":"Test"}</code> | `401` | Body JSON chứa trường error kiểu string |
| `TC-API1-036` | Protocol | Gửi chuỗi JSON sai cú pháp (Malformed JSON) | Đã đăng nhập với user_token | <code>{"name": "Test", </code> | `400` | Trả về 400 Bad Request kèm JSON lỗi |
| `TC-API1-037` | Protocol | Gửi payload dạng text/plain thay vì application/json | Đã đăng nhập với user_token | <code>name=Test</code> | `400 or 415` | Từ chối payload không phải JSON |
| `TC-API1-038` | Protocol | Gọi sai HTTP method PATCH /api/users/me | Đã đăng nhập với user_token | <code>{"name":"Test"}</code> | `404 or 405` | Từ chối HTTP method không hỗ trợ |
