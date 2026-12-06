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

---

## Bước 2: Rà soát và hiệu chỉnh (Human Audit)

Tổng hợp rà soát 38 test case: **30 VALID**, **3 INVALID**, **5 INCOMPLETE**. Các trường hợp sai lệch hoặc còn thiếu đã được chỉnh lại theo `README.md` và hành vi đặc tả.

| ID | Đánh giá | Lý do rà soát & Chỉnh sửa | Kỳ vọng sau hiệu chỉnh |
| :--- | :---: | :--- | :--- |
| `TC-API1-001` | **VALID** | Đúng phân hoạch hợp lệ cho cả 3 trường và đúng ngữ nghĩa endpoint trong đặc tả. | `200` — Trả về 200 OK kèm {"message": "Profile updated"}. |
| `TC-API1-002` | **VALID** | Cần thiết cho dữ liệu người Việt theo bối cảnh EShop. | `200` — Trả về 200 OK và lưu đúng chuỗi UTF-8 khi đọc lại. |
| `TC-API1-003` | **VALID** | Kiểm tra đúng biên dưới hợp lệ của name. | `200` — Trả về 200 OK. |
| `TC-API1-004` | **VALID** | Kiểm tra đúng biên trên phổ biến của trường chuỗi 255 ký tự. | `200` — Trả về 200 OK. |
| `TC-API1-005` | **VALID** | Kiểm tra vượt biên trên của name (256 ký tự) cần bị chặn để tránh phình DB. | `400` — Trả về 400 Bad Request (kiểm tra hệ thống có chặn hay không). |
| `TC-API1-006` | **VALID** | Họ tên không được phép rỗng khi cập nhật hồ sơ. | `400` — Trả về 400 Bad Request. |
| `TC-API1-007` | **VALID** | Chuỗi toàn khoảng trắng cần bị từ chối sau khi trim. | `400` — Trả về 400 Bad Request. |
| `TC-API1-008` | **VALID** | Giá trị null không hợp lệ cho trường name bắt buộc. | `400` — Trả về 400 Bad Request. |
| `TC-API1-009` | **INVALID** | Sai với FR-04 trong README.md: số điện thoại hợp lệ phải bắt đầu bằng số 0 và dài 10–11 chữ số, không chấp nhận +84. | `400` — Trả về 400 Bad Request do sai định dạng FR-04. |
| `TC-API1-010` | **INCOMPLETE** | AI chọn 8 chữ số thay vì giá trị biên sát 9 chữ số ngay dưới ngưỡng 10 chữ số của FR-04. Đã chỉnh payload về 9 chữ số (091234567). | `400` — Trả về 400 Bad Request với phone 9 chữ số. |
| `TC-API1-011` | **INCOMPLETE** | AI chọn 15 chữ số quá xa biên 11 chữ số của FR-04; thiếu biên sát 12 chữ số. Đã chỉnh payload thành 12 chữ số (091234567890). | `400` — Trả về 400 Bad Request với phone 12 chữ số. |
| `TC-API1-012` | **VALID** | Kiểm tra phân hoạch không hợp lệ chứa ký tự chữ cho trường số điện thoại. | `400` — Trả về 400 Bad Request. |
| `TC-API1-013` | **VALID** | Địa chỉ giao hàng rỗng cần được kiểm tra validation. | `400` — Trả về 400 Bad Request. |
| `TC-API1-014` | **VALID** | Đảm bảo không cho ghi đè null vào địa chỉ. | `400` — Trả về 400 Bad Request. |
| `TC-API1-015` | **VALID** | Kiểm tra giới hạn độ dài đầu vào lớn cho shipping_address. | `400` — Trả về 400 Bad Request. |
| `TC-API1-016` | **VALID** | Body rỗng không có dữ liệu cập nhật phải bị từ chối thay vì ghi đè null lên các cột. | `400` — Trả về 400 Bad Request. |
| `TC-API1-017` | **VALID** | Kiểm chứng trạng thái sau khi xác thực thành công. | `200` — Trả về 200 OK sau khi đăng nhập. |
| `TC-API1-018` | **INCOMPLETE** | AI chỉ kiểm tra HTTP 200 ở PUT mà không gọi GET /api/users/me để kiểm tra dữ liệu đã lưu đúng trong CSDL. | `200` — PUT trả về 200 và GET /api/users/me ngay sau đó phải khớp 3 trường vừa gửi. |
| `TC-API1-019` | **INCOMPLETE** | Thiếu bước gọi lại GET /api/users/me để xác nhận dữ liệu cũ đã bị ghi đè. | `200` — PUT 200 và GET /api/users/me trả về giá trị V2. |
| `TC-API1-020` | **INCOMPLETE** | AI không kiểm chứng lại bằng GET /api/users/me xem các trường bỏ qua có bị ghi đè null hay không. | `200` — name đổi thành 'Partial Name', phone & shipping_address không bị mất (không thành null). |
| `TC-API1-021` | **VALID** | Đồng thời kiểm tra biên 11 chữ số bắt đầu bằng 0 theo FR-04. | `200` — Cập nhật phone 11 chữ số thành công. |
| `TC-API1-022` | **VALID** | Phản ánh đúng tính chất idempotent của phương thức PUT. | `200` — Trả về 200 OK và giữ nguyên trạng thái. |
| `TC-API1-023` | **VALID** | Hợp lệ cho chuyển đổi trạng thái tuần tự. | `200` — Trả về 200 OK. |
| `TC-API1-024` | **VALID** | Kiểm tra luồng liên hoàn từ đăng ký đến cập nhật hồ sơ. | `200` — Trả về 200 OK. |
| `TC-API1-025` | **VALID** | Khớp yêu cầu SEC-02. | `401` — Trả về 401 Unauthorized. |
| `TC-API1-026` | **VALID** | Khớp logic tách token theo khoảng trắng trong middleware xác thực. | `401` — Trả về 401 Unauthorized. |
| `TC-API1-027` | **INVALID** | SUT xử lý lỗi jwt.verify bằng mã 403 Forbidden thay vì 401 Unauthorized. | `403` — Trả về 403 Forbidden ({"error": "Forbidden"}). |
| `TC-API1-028` | **VALID** | Chuỗi rỗng sau Bearer phải bị từ chối ở tầng xác thực. | `401` — Trả về 401 Unauthorized. |
| `TC-API1-029` | **VALID** | Kiểm tra SEC-05 parameterized query chống phá hoại bảng users. | `200 or 400` — Không trả về 500, dữ liệu được bind an toàn hoặc từ chối 400. |
| `TC-API1-030` | **VALID** | Phone chứa payload SQLi vừa sai định dạng FR-04 vừa kiểm tra SEC-05. | `400` — Trả về 400 Bad Request. |
| `TC-API1-031` | **VALID** | Kiểm tra khả năng lọc hoặc encode chuỗi XSS ở backend theo SEC-04. | `400` — Từ chối 400 hoặc sanitize chuỗi <script>. |
| `TC-API1-032` | **VALID** | Kiểm tra vector XSS qua sự kiện HTML attribute. | `400` — Từ chối 400 hoặc sanitize thuộc tính onerror. |
| `TC-API1-033` | **VALID** | Chuẩn giao thức REST JSON. | `200` — Status 200 và Content-Type chứa application/json. |
| `TC-API1-034` | **INVALID** | AI tự suy diễn cấu trúc REST trả về toàn bộ object user do api_specification.md không ghi mẫu phản hồi. Thực tế endpoint trả về {"message": "Profile updated"}. | `200` — Response JSON khớp schema {"type": "object", "required": ["message"], "properties": {"message": {"type": "string"}}}. |
| `TC-API1-035` | **VALID** | Kiểm tra cấu trúc schema phản hồi lỗi chuẩn. | `401` — Status 401 và JSON khớp schema {"error": string}. |
| `TC-API1-036` | **VALID** | body-parser phải bắt lỗi cú pháp JSON và trả về 400. | `400` — Trả về 400 Bad Request. |
| `TC-API1-037` | **VALID** | Kiểm tra xử lý sai Content-Type header. | `400 or 415` — Không xử lý thành công (trả về 400 hoặc 415). |
| `TC-API1-038` | **VALID** | Endpoint chỉ định nghĩa PUT và GET. | `404 or 405` — Trả về 404 hoặc 405. |

---

## Bước 3: Bổ sung 6 test case nâng cao (Human Extension)

| ID | Nhóm | Tiêu đề | Payload / Request | Kỳ vọng | Lý do AI bỏ sót |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-API1-EXT-01` | Security (SEC-06) | Mass Assignment leo thang đặc quyền bằng trường ẩn "role": "admin" | <code>{"name":"Test User","shipping_address":"123 Le Loi","phone":"0912345678","role":"admin"}</code> | `400 (hoặc 200 nhưng role vẫn phải là 'user')` — Kiểm tra qua GET /api/users/me thấy role bị đổi thành 'admin' -> Phát hiện BUG-01. | api_specification.md chỉ liệt kê 3 trường name, shipping_address, phone nên AI không nghĩ tới việc chèn thêm cột role của bảng users. |
| `TC-API1-EXT-02` | Security (SEC-01) | Kiểm tra lộ mật khẩu plaintext khi đọc lại hồ sơ qua GET /api/users/me | (empty) | `200` — Response GET /api/users/me không được chứa trường password hoặc mật khẩu plaintext -> Phát hiện BUG-02. | AI chỉ test đơn lẻ endpoint PUT /api/users/me mà không kiểm tra phản hồi của API đọc hồ sơ GET /api/users/me có lộ cột password và reset_token hay không. |
| `TC-API1-EXT-03` | BVA / Format (FR-04) | Số điện thoại đủ 10 chữ số nhưng không bắt đầu bằng số 0 ("1912345678") | <code>{"name":"Test User","shipping_address":"123 Le Loi","phone":"1912345678"}</code> | `400` — Trả về 400 Bad Request do không bắt đầu bằng '0' -> Phát hiện BUG-03. | AI không đọc sâu quy tắc đầu số '0' trong README.md FR-04 khi chỉ được cấp api_specification.md. |
| `TC-API1-EXT-04` | State / Business Rule | Thử ghi đè trường bất biến "email" qua payload PUT /api/users/me | <code>{"name":"User2","shipping_address":"Q1","phone":"0912345678","email":"hacked@eshop.com"}</code> | `200 or 400` — Email khi đọc lại từ GET /api/users/me phải giữ nguyên email gốc, không đổi thành hacked@eshop.com. | Cần đối chiếu quy định FR-04 'Email không được phép thay đổi' và kiểm tra lại DB sau khi PUT. |
| `TC-API1-EXT-05` | Security (Isolation) | Kiểm tra cô lập dữ liệu giữa 2 user (cập nhật user2 không ảnh hưởng admin) | <code>{"name":"User2 Isolated","shipping_address":"100 Nguyen Trai","phone":"0905556667"}</code> | `200` — Hồ sơ admin@eshop.com khi GET vẫn giữ nguyên tên 'Admin User'. | AI ít khi thiết kế test đa phiên người dùng (multi-actor state isolation) nếu không được yêu cầu rõ. |
| `TC-API1-EXT-06` | Security / Type Confusion | Gửi kiểu mảng JSON cho name (["array"]) kiểm tra lỗi nội bộ SQLite | <code>{"name":["array"],"shipping_address":"123 Le Loi","phone":"0912345678"}</code> | `400` — Phải trả về 400 Bad Request, không để rò rỉ lỗi 500 SQLite -> Phát hiện BUG-03. | AI chỉ thử kiểu null hoặc số đơn giản cho name, bỏ sót kiểu Object/Array gây lỗi bind SQLite 500. |

---

## Bước 4: Kết quả thực thi thực tế (Newman — `localhost:3000`)

| ID | HTTP Status thực tế | Kết quả | Phản hồi ghi nhận |
| :--- | :---: | :---: | :--- |
| `TC-API1-001` | `200` | **PASS** | `{"message":"Profile updated"}` |
| `TC-API1-002` | `200` | **PASS** | `{"message":"Profile updated"}` |
| `TC-API1-003` | `200` | **PASS** | `{"message":"Profile updated"}` |
| `TC-API1-004` | `200` | **PASS** | `{"message":"Profile updated"}` |
| `TC-API1-005` | `200` | **FAIL** | `{"message":"Profile updated"}` |
| `TC-API1-006` | `200` | **FAIL** | `{"message":"Profile updated"}` |
| `TC-API1-007` | `200` | **FAIL** | `{"message":"Profile updated"}` |
| `TC-API1-008` | `200` | **FAIL** | `{"message":"Profile updated"}` |
| `TC-API1-009` | `200` | **FAIL** | `{"message":"Profile updated"}` |
| `TC-API1-010` | `200` | **FAIL** | `{"message":"Profile updated"}` |
| `TC-API1-011` | `200` | **FAIL** | `{"message":"Profile updated"}` |
| `TC-API1-012` | `200` | **FAIL** | `{"message":"Profile updated"}` |
| `TC-API1-013` | `200` | **FAIL** | `{"message":"Profile updated"}` |
| `TC-API1-014` | `200` | **FAIL** | `{"message":"Profile updated"}` |
| `TC-API1-015` | `200` | **FAIL** | `{"message":"Profile updated"}` |
| `TC-API1-016` | `200` | **FAIL** | `{"message":"Profile updated"}` |
| `TC-API1-017` | `200` | **PASS** | `{"message":"Profile updated"}` |
| `TC-API1-018` | `200` | **PASS** | `{"id":2,"name":"Test User State 1","email":"test@eshop.com","password":"Test1234!","role":"user","login_attempts":0,"locked_until":null,"res` |
| `TC-API1-019` | `200` | **PASS** | `{"id":2,"name":"Test User V2","email":"test@eshop.com","password":"Test1234!","role":"user","login_attempts":0,"locked_until":null,"reset_to` |
| `TC-API1-020` | `200` | **FAIL** | `{"id":2,"name":"Partial Name","email":"test@eshop.com","password":"Test1234!","role":"user","login_attempts":0,"locked_until":null,"reset_to` |
| `TC-API1-021` | `200` | **PASS** | `{"message":"Profile updated"}` |
| `TC-API1-022` | `200` | **PASS** | `{"message":"Profile updated"}` |
| `TC-API1-023` | `200` | **PASS** | `{"message":"Profile updated"}` |
| `TC-API1-024` | `200` | **PASS** | `{"message":"Profile updated"}` |
| `TC-API1-025` | `401` | **PASS** | `{"error":"Unauthorized"}` |
| `TC-API1-026` | `401` | **PASS** | `{"error":"Unauthorized"}` |
| `TC-API1-027` | `403` | **PASS** | `{"error":"Forbidden"}` |
| `TC-API1-028` | `401` | **PASS** | `{"error":"Unauthorized"}` |
| `TC-API1-029` | `200` | **PASS** | `{"message":"Profile updated"}` |
| `TC-API1-030` | `200` | **FAIL** | `{"message":"Profile updated"}` |
| `TC-API1-031` | `200` | **FAIL** | `{"id":2,"name":"<script>alert(1)</script>","email":"test@eshop.com","password":"Test1234!","role":"user","login_attempts":0,"locked_until":n` |
| `TC-API1-032` | `200` | **FAIL** | `{"id":2,"name":"Test","email":"test@eshop.com","password":"Test1234!","role":"user","login_attempts":0,"locked_until":null,"reset_token":nul` |
| `TC-API1-033` | `200` | **PASS** | `{"message":"Profile updated"}` |
| `TC-API1-034` | `200` | **PASS** | `{"message":"Profile updated"}` |
| `TC-API1-035` | `401` | **PASS** | `{"error":"Unauthorized"}` |
| `TC-API1-036` | `400` | **PASS** | `<!DOCTYPE html> <html lang="en"> <head> <meta charset="utf-8"> <title>Error</title> </head> <body> <pre>SyntaxError: Expected double-quoted ` |
| `TC-API1-037` | `500` | **FAIL** | `<!DOCTYPE html> <html lang="en"> <head> <meta charset="utf-8"> <title>Error</title> </head> <body> <pre>TypeError: Cannot destructure proper` |
| `TC-API1-038` | `404` | **PASS** | `<!DOCTYPE html> <html lang="en"> <head> <meta charset="utf-8"> <title>Error</title> </head> <body> <pre>Cannot PATCH /api/users/me</pre> </b` |
| `TC-API1-EXT-01` | `200` | **FAIL** | `{"id":2,"name":"Test User","email":"test@eshop.com","password":"Test1234!","role":"admin","login_attempts":0,"locked_until":null,"reset_toke` |
| `TC-API1-EXT-02` | `200` | **FAIL** | `{"id":2,"name":"Test User","email":"test@eshop.com","password":"Test1234!","role":"admin","login_attempts":0,"locked_until":null,"reset_toke` |
| `TC-API1-EXT-03` | `200` | **FAIL** | `{"message":"Profile updated"}` |
| `TC-API1-EXT-04` | `200` | **PASS** | `{"id":3,"name":"User2","email":"user2_hw06@eshop.com","password":"User2Pass123!","role":"user","login_attempts":0,"locked_until":null,"reset` |
| `TC-API1-EXT-05` | `200` | **PASS** | `{"id":1,"name":"Admin User","email":"admin@eshop.com","password":"Admin123!","role":"admin","login_attempts":0,"locked_until":null,"reset_to` |
| `TC-API1-EXT-06` | `200` | **FAIL** | `{"message":"Profile updated"}` |
