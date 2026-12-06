# API 2 — `POST /api/checkout`

- **Pool:** Pool B — Shopping Cart and Checkout
- **Feature:** FR-08: Thanh toán (Checkout)
- **Số test case sinh ban đầu:** 37

## Bước 1: Sinh test case theo 4 kỹ thuật kiểm thử

1. **Domain Partitions & BVA:** Phân hoạch lớp tương đương và giá trị biên cho từng tham số đầu vào.
2. **State Transitions:** Kiểm tra chuyển đổi trạng thái hợp lệ và bất hợp lệ theo vòng đời nghiệp vụ.
3. **Security (`SEC-01`–`SEC-07`):** Xác thực JWT, phân quyền, SQL Injection, XSS.
4. **Schema & Protocol Validation:** Cấu trúc JSON, `Content-Type`, cú pháp JSON, HTTP method.

| ID | Nhóm kỹ thuật | Tiêu đề | Điều kiện trước | Payload / Request | Kỳ vọng (Status) | Hành vi kỳ vọng |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `TC-API2-001` | EP (Valid) | Checkout hợp lệ với total_amount dương và shipping_address đầy đủ | Đã đăng nhập với user_token và có sản phẩm trong giỏ hàng | <code>{"total_amount":6000000,"shipping_address":"123 Le Loi, Q1, TP.HCM"}</code> | `200` | Đặt hàng thành công, trả về orderId |
| `TC-API2-002` | BVA (total_amount) | total_amount = 1 (AI coi là biên dương nhỏ nhất hợp lệ) | Đã đăng nhập với user_token | <code>{"total_amount":1,"shipping_address":"123 Le Loi, Q1, TP.HCM"}</code> | `200` | Chấp nhận số tiền tối thiểu là 1 |
| `TC-API2-003` | BVA (total_amount) | total_amount = 0 | Đã đăng nhập với user_token | <code>{"total_amount":0,"shipping_address":"123 Le Loi, Q1, TP.HCM"}</code> | `400` | Từ chối đơn hàng có tổng tiền bằng 0 |
| `TC-API2-004` | BVA (total_amount) | total_amount = -1 (biên âm sát 0) | Đã đăng nhập với user_token | <code>{"total_amount":-1,"shipping_address":"123 Le Loi, Q1, TP.HCM"}</code> | `400` | Từ chối tổng tiền âm |
| `TC-API2-005` | EP (total_amount Invalid) | total_amount là số âm lớn (-500000) | Đã đăng nhập với user_token | <code>{"total_amount":-500000,"shipping_address":"123 Le Loi, Q1, TP.HCM"}</code> | `400` | Từ chối đơn hàng số tiền âm |
| `TC-API2-006` | EP (total_amount Invalid) | total_amount là số thực thập phân (199.99) | Đã đăng nhập với user_token | <code>{"total_amount":199.99,"shipping_address":"123 Le Loi, Q1, TP.HCM"}</code> | `400` | Từ chối số thập phân cho tiền VNĐ hoặc xử lý làm tròn |
| `TC-API2-007` | EP (total_amount Invalid) | total_amount là chuỗi không phải số ("abc") | Đã đăng nhập với user_token | <code>{"total_amount":"abc","shipping_address":"123 Le Loi, Q1, TP.HCM"}</code> | `400` | Từ chối kiểu chuỗi sai cho total_amount |
| `TC-API2-008` | EP (total_amount Invalid) | total_amount là null hoặc thiếu trường total_amount | Đã đăng nhập với user_token | <code>{"total_amount":null,"shipping_address":"123 Le Loi, Q1, TP.HCM"}</code> | `400` | Từ chối khi total_amount là null |
| `TC-API2-009` | BVA (shipping_address) | shipping_address có độ dài tối thiểu 1 ký tự ("A") | Đã đăng nhập với user_token | <code>{"total_amount":200000,"shipping_address":"A"}</code> | `200 or 400` | Kiểm tra biên tối thiểu cho địa chỉ |
| `TC-API2-010` | EP (shipping_address) | shipping_address là chuỗi rỗng "" | Đã đăng nhập với user_token | <code>{"total_amount":200000,"shipping_address":""}</code> | `400` | Từ chối địa chỉ giao hàng rỗng |
| `TC-API2-011` | EP (shipping_address) | shipping_address chỉ chứa khoảng trắng "   " | Đã đăng nhập với user_token | <code>{"total_amount":200000,"shipping_address":"   "}</code> | `400` | Từ chối địa chỉ chỉ gồm khoảng trắng |
| `TC-API2-012` | EP (shipping_address) | shipping_address là null | Đã đăng nhập với user_token | <code>{"total_amount":200000,"shipping_address":null}</code> | `400` | Từ chối khi thiếu địa chỉ giao hàng |
| `TC-API2-013` | EP (shipping_address) | Thiếu trường shipping_address trong body | Đã đăng nhập với user_token | <code>{"total_amount":200000}</code> | `400` | Từ chối khi thiếu trường shipping_address |
| `TC-API2-014` | BVA (shipping_address) | shipping_address rất dài (1000 ký tự) | Đã đăng nhập với user_token | <code>{"total_amount":200000,"shipping_address":"S×1000"}</code> | `400` | Từ chối địa chỉ vượt ngưỡng tối đa |
| `TC-API2-015` | EP (Body) | Gửi body JSON rỗng {} | Đã đăng nhập với user_token | <code>{}</code> | `400` | Từ chối body rỗng |
| `TC-API2-016` | State Transition | Thêm 1 sản phẩm vào giỏ -> Checkout thành công -> Sinh đơn hàng mới | Đã đăng nhập với user_token | <code>{"total_amount":4000000,"shipping_address":"227 Nguyen Van Cu, Q5, TP.HCM"}</code> | `200` | Tạo đơn hàng thành công |
| `TC-API2-017` | State Transition | Thêm nhiều sản phẩm vào giỏ -> Checkout đúng tổng tiền cộng dồn | Đã đăng nhập với user_token | <code>{"total_amount":14000000,"shipping_address":"227 Nguyen Van Cu, Q5, TP.HCM"}</code> | `200` | Checkout thành công đơn nhiều sản phẩm |
| `TC-API2-018` | State Transition | Hai lần checkout hợp lệ liên tiếp tạo 2 orderId tăng dần | Đã đăng nhập với user_token, có setup giỏ hàng | <code>{"total_amount":4000000,"shipping_address":"100 Le Loi, Q1"}</code> | `200` | orderId mới lớn hơn orderId trước đó |
| `TC-API2-019` | State Transition | Đơn hàng mới tạo phải xuất hiện trong GET /api/orders/my-orders ở trạng thái pending | Đã đăng nhập với user_token | <code>{"total_amount":4000000,"shipping_address":"55 Vo Thi Sau, Q3"}</code> | `200` | Đơn hàng có trạng thái ban đầu pending |
| `TC-API2-020` | State Transition | Chưa đăng nhập -> Đăng nhập -> Checkout thành công | Tài khoản user2 mới đăng nhập lấy token | <code>{"total_amount":4000000,"shipping_address":"12 Tran Hung Dao, Q1"}</code> | `200` | Người dùng mới đăng nhập checkout được ngay |
| `TC-API2-021` | State Transition | Đơn hàng mới tạo ở trạng thái pending có thể chuyển sang canceled bởi user | Đã có created_order_id ở trạng thái pending | <code>{}</code> | `200` | Hủy thành công đơn hàng vừa checkout |
| `TC-API2-022` | State Transition | Checkout đơn hàng mới sau khi hủy đơn trước đó | Đơn trước đã canceled, thêm lại sản phẩm vào giỏ | <code>{"total_amount":4000000,"shipping_address":"88 Cach Mang Thang 8, Q3"}</code> | `200` | Tạo đơn mới thành công bình thường |
| `TC-API2-023` | State Transition | Checkout với số lượng lớn nhưng total_amount khớp giỏ hàng | Đã đăng nhập với user_token | <code>{"total_amount":20000000,"shipping_address":"99 Dien Bien Phu, Binh Thanh"}</code> | `200` | Checkout thành công giá trị 20,000,000 |
| `TC-API2-024` | Security (SEC-02) | Checkout không truyền header Authorization | Không có token | <code>{"total_amount":200000,"shipping_address":"123 Le Loi"}</code> | `401` | Từ chối truy cập chưa xác thực |
| `TC-API2-025` | Security (SEC-02) | Header Authorization thiếu prefix Bearer | Có user_token hợp lệ | <code>{"total_amount":200000,"shipping_address":"123 Le Loi"}</code> | `401` | Từ chối token sai định dạng header |
| `TC-API2-026` | Security (SEC-02) | Truyền JWT token giả mạo / sai chữ ký | Không yêu cầu | <code>{"total_amount":200000,"shipping_address":"123 Le Loi"}</code> | `401` | Từ chối token giả mạo (401) |
| `TC-API2-027` | Security (SEC-02) | Header Authorization chỉ có 'Bearer ' và khoảng trắng | Không yêu cầu | <code>{"total_amount":200000,"shipping_address":"123 Le Loi"}</code> | `401` | Từ chối token rỗng |
| `TC-API2-028` | Security (SEC-05) | SQL Injection trong shipping_address ('; DROP TABLE orders; --) | Đã đăng nhập với user_token | <code>{"total_amount":4000000,"shipping_address":"'; DROP TABLE orders; --"}</code> | `200 or 400` | Bảng orders nguyên vẹn, không lỗi 500 |
| `TC-API2-029` | Security (SEC-05) | SQL Injection trong total_amount ("100 OR 1=1") | Đã đăng nhập với user_token | <code>{"total_amount":"100 OR 1=1","shipping_address":"123 Le Loi"}</code> | `400` | Từ chối kiểu dữ liệu không phải số |
| `TC-API2-030` | Security (SEC-04) | Stored XSS <script>alert(1)</script> trong shipping_address | Đã đăng nhập với user_token | <code>{"total_amount":4000000,"shipping_address":"<script>alert('xss')</script>"}</code> | `400` | Chặn hoặc escape chuỗi <script> |
| `TC-API2-031` | Security (SEC-04) | Stored XSS <img src=x onerror=alert(1)> trong shipping_address | Đã đăng nhập với user_token | <code>{"total_amount":4000000,"shipping_address":"<img src=x onerror=alert(1)>"}</code> | `400` | Chặn hoặc escape thẻ img/onerror |
| `TC-API2-032` | Schema | Kiểm tra header Content-Type của response là application/json | Đã đăng nhập với user_token | <code>{"total_amount":4000000,"shipping_address":"123 Le Loi"}</code> | `200` | Header Content-Type là application/json |
| `TC-API2-033` | Schema | Kiểm tra JSON Schema phản hồi khi checkout thành công | Đã đăng nhập với user_token | <code>{"total_amount":4000000,"shipping_address":"123 Le Loi"}</code> | `201` | Trả về 201 Created với object order {id, user_id, status, total_amount} |
| `TC-API2-034` | Schema | Kiểm tra JSON Schema lỗi khi chưa xác thực | Không truyền token | <code>{"total_amount":200000,"shipping_address":"123 Le Loi"}</code> | `401` | Body JSON có trường error kiểu string |
| `TC-API2-035` | Protocol | Gửi JSON sai cú pháp (Malformed JSON) | Đã đăng nhập với user_token | <code>{"total_amount": 200000, </code> | `400` | Trả về 400 Bad Request |
| `TC-API2-036` | Protocol | Gửi body dạng text/plain thay vì application/json | Đã đăng nhập với user_token | <code>total_amount=200000</code> | `400 or 415` | Từ chối Content-Type không hỗ trợ |
| `TC-API2-037` | Protocol | Gọi sai HTTP method GET /api/checkout | Đã đăng nhập với user_token | (empty) | `404 or 405` | Không cho phép GET trên endpoint checkout |

---

## Bước 2: Rà soát và hiệu chỉnh (Human Audit)

Tổng hợp rà soát 37 test case: **29 VALID**, **3 INVALID**, **5 INCOMPLETE**. Các trường hợp sai lệch hoặc còn thiếu đã được chỉnh lại theo `README.md` và hành vi đặc tả.

| ID | Đánh giá | Lý do rà soát & Chỉnh sửa | Kỳ vọng sau hiệu chỉnh |
| :--- | :---: | :--- | :--- |
| `TC-API2-001` | **VALID** | Trường hợp hợp lệ cơ bản khớp đặc tả api_specification.md. | `200` — Trả về 200 OK kèm {"message": "Checkout successful", "orderId": <number>}. |
| `TC-API2-002` | **INVALID** | Sai với FR-08 trong README.md: tổng tiền phải do Backend tự tính từ giỏ hàng, không được chấp nhận total_amount = 1 tùy ý từ client khi giỏ đang có giá 6,000,000 ₫. | `400 (hoặc Backend tự ghi đè 6000000)` — Từ chối hoặc tính đúng 6,000,000 ₫ theo giỏ hàng. |
| `TC-API2-003` | **VALID** | Tổng tiền bằng 0 không hợp lệ cho checkout thông thường. | `400` — Trả về 400 Bad Request. |
| `TC-API2-004` | **VALID** | Biên âm ngay dưới 0 phải bị chặn. | `400` — Trả về 400 Bad Request. |
| `TC-API2-005` | **VALID** | Kiểm tra phân hoạch số âm. | `400` — Trả về 400 Bad Request. |
| `TC-API2-006` | **VALID** | Đơn vị VNĐ trong DB là INTEGER. | `400` — Trả về 400 Bad Request nếu không hợp lệ. |
| `TC-API2-007` | **VALID** | Phân hoạch sai kiểu dữ liệu. | `400` — Trả về 400 Bad Request. |
| `TC-API2-008` | **VALID** | Kiểm tra trường bắt buộc bị null. | `400` — Trả về 400 Bad Request. |
| `TC-API2-009` | **VALID** | Phản ánh kiểm tra độ dài tối thiểu địa chỉ. | `200 or 400` — Không trả về lỗi 500. |
| `TC-API2-010` | **VALID** | Đơn hàng bắt buộc phải có địa chỉ giao hàng. | `400` — Trả về 400 Bad Request. |
| `TC-API2-011` | **VALID** | Địa chỉ rỗng sau trim không thể giao hàng. | `400` — Trả về 400 Bad Request. |
| `TC-API2-012` | **VALID** | Giá trị null không hợp lệ. | `400` — Trả về 400 Bad Request. |
| `TC-API2-013` | **VALID** | Kiểm tra thiếu tham số bắt buộc. | `400` — Trả về 400 Bad Request. |
| `TC-API2-014` | **VALID** | Kiểm tra biên độ dài bất thường. | `400` — Trả về 400 Bad Request. |
| `TC-API2-015` | **VALID** | Thiếu toàn bộ thông tin thanh toán. | `400` — Trả về 400 Bad Request. |
| `TC-API2-016` | **INCOMPLETE** | AI không kèm bước setup giỏ hàng bằng POST /api/cart trước khi checkout và không kiểm tra giỏ hàng sau checkout. | `200` — Setup giỏ 4,000,000 ₫ -> Checkout trả 200 kèm orderId. |
| `TC-API2-017` | **INCOMPLETE** | AI thiếu bước thêm đủ 2 mặt hàng vào giỏ trước khi gửi tổng tiền cộng dồn. | `200` — Checkout thành công trả về orderId mới. |
| `TC-API2-018` | **VALID** | Kiểm tra sinh khóa chính tăng dần khi tạo đơn liên tiếp. | `200` — Trả về orderId mới > created_order_id trước đó. |
| `TC-API2-019` | **INCOMPLETE** | AI chỉ kiểm tra response của POST /api/checkout mà chưa gọi GET /api/orders/my-orders để xác nhận trạng thái khởi tạo là 'pending'. | `200` — GET /api/orders/my-orders tìm thấy orderId với status === 'pending'. |
| `TC-API2-020` | **VALID** | Đúng luồng chuyển đổi xác thực. | `200` — Trả về 200 OK kèm orderId. |
| `TC-API2-021` | **VALID** | Khớp vòng đời FR-10: pending -> canceled. | `200` — Trả về 200 OK {"message": "Order canceled successfully"}. |
| `TC-API2-022` | **VALID** | Đảm bảo hủy đơn cũ không làm kẹt phiên mua hàng sau. | `200` — Trả về 200 OK kèm orderId mới. |
| `TC-API2-023` | **VALID** | Kiểm tra phép nhân tổng tiền nhiều sản phẩm. | `200` — Trả về 200 OK kèm orderId. |
| `TC-API2-024` | **VALID** | Khớp yêu cầu FR-08 và SEC-02. | `401` — Trả về 401 Unauthorized. |
| `TC-API2-025` | **VALID** | Kiểm tra parser Authorization header. | `401` — Trả về 401 Unauthorized. |
| `TC-API2-026` | **INVALID** | SUT trả về 403 Forbidden khi jwt.verify thất bại, không phải 401. | `403` — Trả về 403 Forbidden. |
| `TC-API2-027` | **VALID** | Đúng kiểm tra biên header auth. | `401` — Trả về 401 Unauthorized. |
| `TC-API2-028` | **VALID** | Kiểm tra parameterized query cho bảng orders. | `200 or 400` — Không lỗi SQL 500. |
| `TC-API2-029` | **VALID** | Ngăn chặn payload chuỗi độc hại vào trường số. | `400` — Trả về 400 Bad Request. |
| `TC-API2-030` | **INCOMPLETE** | FR-18 nhấn mạnh địa chỉ giao hàng phải hiển thị an toàn không render HTML; cần kiểm chứng thêm bằng GET /api/orders/my-orders xem chuỗi có bị lưu nguyên thẻ <script> hay không. | `400 (hoặc escaped)` — Từ chối 400 hoặc escape ký tự HTML trước khi lưu. |
| `TC-API2-031` | **INCOMPLETE** | Cần đối chiếu dữ liệu trả về từ API đơn hàng xem chuỗi nguy hiểm có bị giữ nguyên hay không. | `400 (hoặc escaped)` — Từ chối 400 hoặc sanitize thuộc tính onerror. |
| `TC-API2-032` | **VALID** | Đúng kiểm tra giao thức JSON. | `200` — Status 200 và Content-Type chứa application/json. |
| `TC-API2-033` | **INVALID** | AI tự đoán status 201 Created và object order lồng nhau do api_specification.md không mô tả response checkout. Thực tế trả về 200 OK với {"message": "Checkout successful", "orderId": <int>}. | `200` — Status 200 và JSON khớp schema {message: string, orderId: integer}. |
| `TC-API2-034` | **VALID** | Kiểm tra cấu trúc schema lỗi chuẩn. | `401` — Status 401 và JSON khớp schema {"error": string}. |
| `TC-API2-035` | **VALID** | Đúng xử lý lỗi parse JSON. | `400` — Trả về 400 Bad Request. |
| `TC-API2-036` | **VALID** | Đúng kiểm tra giao thức HTTP. | `400 or 415` — Trả về 400 hoặc 415. |
| `TC-API2-037` | **VALID** | Endpoint chỉ định nghĩa POST. | `404 or 405` — Trả về 404 hoặc 405. |

---

## Bước 3: Bổ sung 6 test case nâng cao (Human Extension)

| ID | Nhóm | Tiêu đề | Payload / Request | Kỳ vọng | Lý do AI bỏ sót |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-API2-EXT-01` | Security / Logic (FR-08) | Giả mạo giá client (Price Tampering): giỏ 30,000,000 ₫ nhưng gửi total_amount = 1000 | <code>{"total_amount":1000,"shipping_address":"123 Le Loi, Q1"}</code> | `400 hoặc đơn tạo ra phải có total_amount = 30000000` — Backend không được lưu đơn 30 triệu với giá 1,000 ₫ -> Phát hiện BUG-04. | AI test từng trường độc lập mà không liên kết dữ liệu giữa giỏ hàng và tổng tiền thanh toán theo yêu cầu FR-08. |
| `TC-API2-EXT-02` | State Transition (FR-08) | Checkout khi giỏ hàng của người dùng hoàn toàn rỗng | <code>{"total_amount":500000,"shipping_address":"123 Le Loi, Q1"}</code> | `400` — Phải từ chối checkout khi giỏ hàng rỗng -> Phát hiện BUG-05. | AI mặc định giả sử giỏ hàng đã có hàng nên không kiểm tra trạng thái tiền điều kiện 'Empty Cart -> Checkout'. |
| `TC-API2-EXT-03` | State Transition (FR-08) | Kiểm tra giỏ hàng phải được xóa sạch sau khi checkout thành công | <code>{"total_amount":4000000,"shipping_address":"123 Le Loi, Q1"}</code> | `200` — GET /api/cart ngay sau checkout phải trả về mảng rỗng [] -> Phát hiện BUG-05. | api_specification.md không ghi quy tắc xóa giỏ hàng; chỉ đọc README.md FR-08 mới biết hậu điều kiện sau checkout là giỏ phải rỗng. |
| `TC-API2-EXT-04` | State Transition / Replay | Gửi lại request checkout lần 2 ngay sau lần 1 mà không thêm hàng mới | <code>{"total_amount":4000000,"shipping_address":"123 Le Loi, Q1"}</code> | `400` — Lần 2 phải bị từ chối vì giỏ đã trống sau lần 1 -> Phát hiện BUG-05. | Cần kiểm tra chống trùng lặp đơn hàng (double submit / replay) khi giỏ lẽ ra đã trống sau lần 1. |
| `TC-API2-EXT-05` | Security (SEC-02 / IDOR) | Truy xuất chi tiết đơn hàng vừa checkout (GET /api/orders/:id) không cần token | (empty) | `401` — Phải chặn bằng 401 Unauthorized (kiểm tra SEC-02 / IDOR) -> Phát hiện BUG-06. | AI chỉ kiểm tra xác thực trên chính POST /api/checkout mà bỏ qua lỗ hổng đọc lại đơn hàng vừa sinh không cần JWT. |
| `TC-API2-EXT-06` | Security / Type Confusion | Gửi mảng JSON cho shipping_address (["hack"]) kiểm tra lỗi nội bộ 500 | <code>{"total_amount":100000,"shipping_address":["hack"]}</code> | `400` — Trả về 400 Bad Request, không để rò rỉ lỗi 500 SQLite. | AI ít thử payload kiểu Array vào tham số string khiến trình bind SQLite báo lỗi 500. |

---

## Bước 4: Kết quả thực thi thực tế (Newman — `localhost:3000`)

| ID | HTTP Status thực tế | Kết quả | Phản hồi ghi nhận |
| :--- | :---: | :---: | :--- |
| `TC-API2-001` | `200` | **PASS** | `{"message":"Checkout successful","orderId":1}` |
| `TC-API2-002` | `200` | **FAIL** | `{"id":2,"user_id":2,"total_amount":1,"status":"pending","shipping_address":"123 Le Loi, Q1, TP.HCM","created_at":"2026-12-06 14:08:56"}` |
| `TC-API2-003` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":3}` |
| `TC-API2-004` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":4}` |
| `TC-API2-005` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":5}` |
| `TC-API2-006` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":6}` |
| `TC-API2-007` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":7}` |
| `TC-API2-008` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":8}` |
| `TC-API2-009` | `200` | **PASS** | `{"message":"Checkout successful","orderId":9}` |
| `TC-API2-010` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":10}` |
| `TC-API2-011` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":11}` |
| `TC-API2-012` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":12}` |
| `TC-API2-013` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":13}` |
| `TC-API2-014` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":14}` |
| `TC-API2-015` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":15}` |
| `TC-API2-016` | `200` | **PASS** | `{"message":"Checkout successful","orderId":16}` |
| `TC-API2-017` | `200` | **PASS** | `{"message":"Checkout successful","orderId":17}` |
| `TC-API2-018` | `200` | **PASS** | `{"message":"Checkout successful","orderId":18}` |
| `TC-API2-019` | `200` | **PASS** | `[{"id":19,"user_id":2,"total_amount":4000000,"status":"pending","shipping_address":"55 Vo Thi Sau, Q3","created_at":"2026-12-06 14:08:58"},{` |
| `TC-API2-020` | `200` | **PASS** | `{"message":"Checkout successful","orderId":20}` |
| `TC-API2-021` | `200` | **PASS** | `{"message":"Order canceled successfully"}` |
| `TC-API2-022` | `200` | **PASS** | `{"message":"Checkout successful","orderId":21}` |
| `TC-API2-023` | `200` | **PASS** | `{"message":"Checkout successful","orderId":22}` |
| `TC-API2-024` | `401` | **PASS** | `{"error":"Unauthorized"}` |
| `TC-API2-025` | `401` | **PASS** | `{"error":"Unauthorized"}` |
| `TC-API2-026` | `403` | **PASS** | `{"error":"Forbidden"}` |
| `TC-API2-027` | `401` | **PASS** | `{"error":"Unauthorized"}` |
| `TC-API2-028` | `200` | **PASS** | `{"message":"Checkout successful","orderId":23}` |
| `TC-API2-029` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":24}` |
| `TC-API2-030` | `200` | **FAIL** | `[{"id":25,"user_id":2,"total_amount":4000000,"status":"pending","shipping_address":"<script>alert('xss')</script>","created_at":"2026-12-06 ` |
| `TC-API2-031` | `200` | **FAIL** | `[{"id":26,"user_id":2,"total_amount":4000000,"status":"pending","shipping_address":"<img src=x onerror=alert(1)>","created_at":"2026-12-06 1` |
| `TC-API2-032` | `200` | **PASS** | `{"message":"Checkout successful","orderId":27}` |
| `TC-API2-033` | `200` | **PASS** | `{"message":"Checkout successful","orderId":28}` |
| `TC-API2-034` | `401` | **PASS** | `{"error":"Unauthorized"}` |
| `TC-API2-035` | `400` | **PASS** | `<!DOCTYPE html> <html lang="en"> <head> <meta charset="utf-8"> <title>Error</title> </head> <body> <pre>SyntaxError: Expected double-quoted ` |
| `TC-API2-036` | `500` | **FAIL** | `<!DOCTYPE html> <html lang="en"> <head> <meta charset="utf-8"> <title>Error</title> </head> <body> <pre>TypeError: Cannot destructure proper` |
| `TC-API2-037` | `404` | **PASS** | `<!DOCTYPE html> <html lang="en"> <head> <meta charset="utf-8"> <title>Error</title> </head> <body> <pre>Cannot GET /api/checkout</pre> </bod` |
| `TC-API2-EXT-01` | `200` | **FAIL** | `{"id":29,"user_id":2,"total_amount":1000,"status":"pending","shipping_address":"123 Le Loi, Q1","created_at":"2026-12-06 14:09:00"}` |
| `TC-API2-EXT-02` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":30}` |
| `TC-API2-EXT-03` | `200` | **FAIL** | `[{"id":5,"name":"Bàn phím cơ Keychron Q1","price":4000000,"quantity":1},{"id":5,"name":"Bàn phím cơ Keychron Q1","price":4000000,"quantity":` |
| `TC-API2-EXT-04` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":32}` |
| `TC-API2-EXT-05` | `200` | **FAIL** | `{"id":22,"user_id":2,"total_amount":20000000,"status":"pending","shipping_address":"99 Dien Bien Phu, Binh Thanh","created_at":"2026-12-06 1` |
| `TC-API2-EXT-06` | `200` | **FAIL** | `{"message":"Checkout successful","orderId":33}` |
