# API 3 — `POST /api/admin/coupons`

- **Pool:** Pool C — Web Admin
- **Feature:** FR-17 + FR-12: Quản lý mã giảm giá (Admin)
- **Số test case sinh ban đầu:** 38

## Bước 1: Sinh test case theo 4 kỹ thuật kiểm thử

1. **Domain Partitions & BVA:** Phân hoạch lớp tương đương và giá trị biên cho từng tham số đầu vào.
2. **State Transitions:** Kiểm tra chuyển đổi trạng thái hợp lệ và bất hợp lệ theo vòng đời nghiệp vụ.
3. **Security (`SEC-01`–`SEC-07`):** Xác thực JWT, phân quyền, SQL Injection, XSS.
4. **Schema & Protocol Validation:** Cấu trúc JSON, `Content-Type`, cú pháp JSON, HTTP method.

| ID | Nhóm kỹ thuật | Tiêu đề | Điều kiện trước | Payload / Request | Kỳ vọng (Status) | Hành vi kỳ vọng |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `TC-API3-001` | EP (Valid - percent) | Tạo mã giảm giá hợp lệ loại percent (15%) | Đã đăng nhập Admin (admin_token) | <code>{"code":"AI_PCT15_{{$timestamp}}","type":"percent","discount_value":15,"min_order_amount":200000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `200` | Tạo mã giảm giá thành công, trả về id |
| `TC-API3-002` | EP (Valid - fixed) | Tạo mã giảm giá hợp lệ loại fixed (50,000 ₫) | Đã đăng nhập Admin | <code>{"code":"AI_FIX50K_{{$timestamp}}","type":"fixed","discount_value":50000,"min_order_amount":300000,"expired_at":"2099-12-31","max_uses_per_user":2}</code> | `200` | Tạo mã fixed thành công |
| `TC-API3-003` | EP (code Invalid) | code là chuỗi rỗng "" | Đã đăng nhập Admin | <code>{"code":"","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `400` | Từ chối mã giảm giá rỗng |
| `TC-API3-004` | EP (code Invalid) | code là null | Đã đăng nhập Admin | <code>{"code":null,"type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `400` | Từ chối code null |
| `TC-API3-005` | EP (type Invalid) | type không hợp lệ ("cashback" thay vì percent/fixed) | Đã đăng nhập Admin | <code>{"code":"BAD_TYPE_{{$timestamp}}","type":"cashback","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `400` | Từ chối loại coupon ngoài danh sách [percent, fixed] |
| `TC-API3-006` | BVA (discount_value) | discount_value = 1 (biên dương tối thiểu hợp lệ) | Đã đăng nhập Admin | <code>{"code":"BVA_VAL1_{{$timestamp}}","type":"percent","discount_value":1,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `200` | Chấp nhận giá trị giảm 1% |
| `TC-API3-007` | BVA (discount_value) | discount_value = 0 (không dương) | Đã đăng nhập Admin | <code>{"code":"BVA_VAL0_{{$timestamp}}","type":"percent","discount_value":0,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `400` | Từ chối discount_value = 0 |
| `TC-API3-008` | BVA (discount_value) | discount_value = -10 (số âm) | Đã đăng nhập Admin | <code>{"code":"BVA_NEG_{{$timestamp}}","type":"fixed","discount_value":-10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `400` | Từ chối discount_value âm |
| `TC-API3-009` | BVA (discount_value) | type = percent với discount_value = 150 (> 100%) | Đã đăng nhập Admin | <code>{"code":"PCT_150_{{$timestamp}}","type":"percent","discount_value":150,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `200` | Chấp nhận số dương 150 |
| `TC-API3-010` | EP (discount_value Invalid) | discount_value là chuỗi chữ "ten" | Đã đăng nhập Admin | <code>{"code":"STR_VAL_{{$timestamp}}","type":"percent","discount_value":"ten","min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `400` | Từ chối kiểu chuỗi cho discount_value |
| `TC-API3-011` | BVA (min_order_amount) | min_order_amount = 0 (biên dưới hợp lệ >= 0) | Đã đăng nhập Admin | <code>{"code":"MIN_0_{{$timestamp}}","type":"fixed","discount_value":10000,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `200` | Chấp nhận ngưỡng đơn tối thiểu bằng 0 |
| `TC-API3-012` | BVA (min_order_amount) | min_order_amount = -1 (biên âm không hợp lệ) | Đã đăng nhập Admin | <code>{"code":"MIN_NEG1_{{$timestamp}}","type":"fixed","discount_value":10000,"min_order_amount":-1,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `400` | Từ chối min_order_amount âm |
| `TC-API3-013` | EP (expired_at) | expired_at là ngày trong quá khứ (2020-01-01) | Đã đăng nhập Admin | <code>{"code":"PAST_DATE_{{$timestamp}}","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2020-01-01","max_uses_per_user":1}</code> | `400` | Từ chối tạo mã đã hết hạn ngay lúc tạo |
| `TC-API3-014` | EP (expired_at Invalid) | expired_at sai định dạng ngày ("not-a-date") | Đã đăng nhập Admin | <code>{"code":"BAD_DATE_{{$timestamp}}","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"not-a-date","max_uses_per_user":1}</code> | `400` | Từ chối định dạng ngày không hợp lệ |
| `TC-API3-015` | BVA (max_uses_per_user) | max_uses_per_user = 1 (biên dưới hợp lệ >= 1) | Đã đăng nhập Admin | <code>{"code":"USE_1_{{$timestamp}}","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `200` | Chấp nhận số lần dùng >= 1 |
| `TC-API3-016` | BVA (max_uses_per_user) | max_uses_per_user = -1 (số âm) | Đã đăng nhập Admin | <code>{"code":"USE_NEG1_{{$timestamp}}","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":-1}</code> | `400` | Từ chối số lần sử dụng âm |
| `TC-API3-017` | BVA (max_uses_per_user) | max_uses_per_user = 0 (biên dưới 1) | Đã đăng nhập Admin | <code>{"code":"USE_0_{{$timestamp}}","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":0}</code> | `400` | Từ chối max_uses_per_user = 0 |
| `TC-API3-018` | EP (Body) | Gửi body JSON rỗng {} | Đã đăng nhập Admin | <code>{}</code> | `400` | Từ chối body rỗng thiếu tất cả trường bắt buộc |
| `TC-API3-019` | State Transition | Chưa có mã -> Tạo mã mới -> Xác nhận xuất hiện trong GET /api/coupons với is_active=1 | Đã đăng nhập Admin | <code>{"code":"STATE_LIST_{{$timestamp}}","type":"percent","discount_value":20,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `200` | Mã mới xuất hiện trong danh sách coupon |
| `TC-API3-020` | State Transition | Tạo mã mới -> Áp dụng ngay qua POST /api/apply-coupon | Đã đăng nhập Admin | <code>{"code":"USE_NOW_{{$timestamp}}","type":"fixed","discount_value":30000,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `200` | Mã tạo xong sử dụng được ngay |
| `TC-API3-021` | State Transition | Tạo trùng code đã tồn tại ("SAVE10") phải bị từ chối rõ ràng | Mã SAVE10 đã có sẵn trong CSDL | <code>{"code":"SAVE10","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `400 or 409` | Từ chối mã trùng lặp |
| `TC-API3-022` | State Transition | Tạo mã -> Xóa mã bằng DELETE /api/admin/coupons/:id | Đã có created_coupon_id từ bước trước | (empty) | `200` | Xóa mã giảm giá thành công |
| `TC-API3-023` | State Transition | Tạo lại đúng code sau khi đã xóa mã đó | Mã REUSE_CODE tạo rồi xóa trước khi tạo lại | <code>{"code":"REUSE_CODE_{{$timestamp}}","type":"fixed","discount_value":20000,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `200` | Cho phép tạo lại sau khi xóa |
| `TC-API3-024` | State Transition | Tạo liên tiếp 2 mã khác nhau bằng quyền Admin | Đã đăng nhập Admin | <code>{"code":"SEQ_NEXT_{{$timestamp}}","type":"percent","discount_value":25,"min_order_amount":500000,"expired_at":"2099-12-31","max_uses_per_user":3}</code> | `200` | ID tự tăng ổn định |
| `TC-API3-025` | Security (SEC-02) | Không truyền header Authorization | Không có token | <code>{"code":"NOAUTH1","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `401` | Từ chối truy cập chưa đăng nhập |
| `TC-API3-026` | Security (SEC-02) | Header Authorization thiếu prefix Bearer | Có admin_token | <code>{"code":"RAWTOK1","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `401` | Từ chối token không đúng định dạng Bearer |
| `TC-API3-027` | Security (SEC-02) | Truyền JWT token giả mạo / sai chữ ký | Không yêu cầu | <code>{"code":"BADSIG1","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `401` | Từ chối token giả mạo (401) |
| `TC-API3-028` | Security (SEC-02) | Header Authorization chỉ có 'Bearer ' và khoảng trắng | Không yêu cầu | <code>{"code":"EMPBEAR1","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `401` | Từ chối token rỗng |
| `TC-API3-029` | Security (SEC-03) | Tài khoản user thường (role='user') gọi API tạo coupon của Admin | Đã đăng nhập tài khoản khách hàng user2 (role='user') | <code>{"code":"USER_RBAC_{{$timestamp}}","type":"percent","discount_value":50,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":5}</code> | `403` | Từ chối truy cập nếu không phải Admin |
| `TC-API3-030` | Security (SEC-05) | SQL Injection trong trường code ("' OR 1=1 --") | Đã đăng nhập Admin | <code>{"code":"' OR 1=1 --{{$timestamp}}","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `200 or 400` | Không gây lỗi SQL 500 |
| `TC-API3-031` | Security (SEC-05) | SQL Injection trong trường type ("percent'; DROP TABLE coupons; --") | Đã đăng nhập Admin | <code>{"code":"SQLI_TYP_{{$timestamp}}","type":"percent'; DROP TABLE coupons; --","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `400` | Từ chối giá trị type không hợp lệ, bảng coupons an toàn |
| `TC-API3-032` | Security (SEC-04) | XSS payload trong trường code (<script>alert(1)</script>) | Đã đăng nhập Admin | <code>{"code":"<script>alert(1)</script>{{$timestamp}}","type":"fixed","discount_value":10000,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `400` | Từ chối ký tự HTML/script trong mã giảm giá |
| `TC-API3-033` | Schema | Kiểm tra response header Content-Type là application/json | Đã đăng nhập Admin | <code>{"code":"HDR_JSON_{{$timestamp}}","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `200` | Content-Type chứa application/json |
| `TC-API3-034` | Schema | Kiểm tra JSON Schema phản hồi khi tạo mã giảm giá thành công | Đã đăng nhập Admin | <code>{"code":"SCHEMA_CP_{{$timestamp}}","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `201` | Trả về 201 Created với full object coupon |
| `TC-API3-035` | Schema | Kiểm tra JSON Schema lỗi khi chưa xác thực | Không truyền token | <code>{"code":"ERRSCH"}</code> | `401` | Body JSON có trường error kiểu string |
| `TC-API3-036` | Protocol | Gửi JSON sai cú pháp (Malformed JSON) | Đã đăng nhập Admin | <code>{"code": "BROKEN", </code> | `400` | Trả về 400 Bad Request |
| `TC-API3-037` | Protocol | Gửi body dạng text/plain thay vì application/json | Đã đăng nhập Admin | <code>code=TEST10</code> | `400 or 415` | Từ chối định dạng payload không phải JSON |
| `TC-API3-038` | Protocol | Gọi sai HTTP method PUT /api/admin/coupons | Đã đăng nhập Admin | <code>{"code":"WRONG_METH"}</code> | `404 or 405` | Từ chối phương thức PUT trên /api/admin/coupons |

---

## Bước 2: Rà soát và hiệu chỉnh (Human Audit)

Tổng hợp rà soát 38 test case: **30 VALID**, **3 INVALID**, **5 INCOMPLETE**. Các trường hợp sai lệch hoặc còn thiếu đã được chỉnh lại theo `README.md` và hành vi đặc tả.

| ID | Đánh giá | Lý do rà soát & Chỉnh sửa | Kỳ vọng sau hiệu chỉnh |
| :--- | :---: | :--- | :--- |
| `TC-API3-001` | **VALID** | Khớp mẫu JSON trong api_specification.md. | `200` — Trả về 200 OK kèm {"message": "Coupon created", "id": <int>}. |
| `TC-API3-002` | **VALID** | Đúng phân hoạch hợp lệ cho loại fixed. | `200` — Trả về 200 OK kèm id mới. |
| `TC-API3-003` | **VALID** | code là trường bắt buộc theo FR-17. | `400` — Trả về 400 Bad Request. |
| `TC-API3-004` | **VALID** | code null phá vỡ tính định danh duy nhất của mã. | `400` — Trả về 400 Bad Request. |
| `TC-API3-005` | **VALID** | FR-17 quy định rõ type chỉ nhận percent hoặc fixed. | `400` — Trả về 400 Bad Request. |
| `TC-API3-006` | **VALID** | Thỏa điều kiện discount_value > 0 của FR-17. | `200` — Trả về 200 OK. |
| `TC-API3-007` | **VALID** | FR-17 yêu cầu discount_value phải dương (> 0). | `400` — Trả về 400 Bad Request. |
| `TC-API3-008` | **VALID** | Giá trị giảm âm có thể làm tăng giá đơn hàng một cách vô lý. | `400` — Trả về 400 Bad Request. |
| `TC-API3-009` | **INVALID** | AI chỉ kiểm tra điều kiện dương chung mà quên ràng buộc nghiệp vụ của loại percent: phần trăm giảm tối đa là 100%, vượt 100% sẽ tạo tổng tiền âm. | `400` — Trả về 400 Bad Request khi percent > 100. |
| `TC-API3-010` | **VALID** | Kiểm tra phân hoạch sai kiểu dữ liệu số. | `400` — Trả về 400 Bad Request. |
| `TC-API3-011` | **VALID** | Khớp điều kiện min_order_amount >= 0 của FR-17. | `200` — Trả về 200 OK. |
| `TC-API3-012` | **VALID** | Biên sát ngay dưới 0. | `400` — Trả về 400 Bad Request. |
| `TC-API3-013` | **VALID** | Hợp lý về mặt nghiệp vụ tạo mã mới. | `400` — Trả về 400 Bad Request. |
| `TC-API3-014` | **VALID** | Định dạng ngày sai cần bị từ chối ở tầng validation. | `400` — Trả về 400 Bad Request. |
| `TC-API3-015` | **VALID** | Đúng biên dưới của FR-17. | `200` — Trả về 200 OK. |
| `TC-API3-016` | **VALID** | Số lượt âm không hợp lệ theo FR-17. | `400` — Trả về 400 Bad Request. |
| `TC-API3-017` | **INCOMPLETE** | AI chỉ đoán 400 mà chưa kiểm tra trường hợp biểu thức JavaScript falsy (0 \|\| 1) ép ngầm 0 thành 1 rồi cho qua 200 OK. | `400` — Phải từ chối 400 thay vì âm thầm lưu thành 1. |
| `TC-API3-018` | **INCOMPLETE** | Ở các test case mẫu, nếu không dùng hậu tố động, chạy lại nhiều lần sẽ vướng xung đột UNIQUE; ở đây thiếu code + type + discount_value phải bị chặn 400. | `400` — Trả về 400 Bad Request. |
| `TC-API3-019` | **INCOMPLETE** | AI chưa kiểm tra trường is_active = 1 khi đọc lại từ GET /api/coupons. | `200` — GET /api/coupons tìm thấy coupon mới với is_active === 1. |
| `TC-API3-020` | **VALID** | Kiểm tra tích hợp trạng thái giữa Admin API và User API. | `200` — Tạo xong và GET /api/coupons xác nhận dữ liệu sẵn sàng. |
| `TC-API3-021` | **INCOMPLETE** | AI không nêu rõ yêu cầu không được trả về lỗi 500 SQLITE_CONSTRAINT nội bộ khi trùng code. | `400 or 409` — Trả về 400 hoặc 409 Conflict (không được rò rỉ 500). |
| `TC-API3-022` | **VALID** | Hoàn tất vòng đời Tạo -> Xóa của FR-17. | `200` — Trả về 200 OK {"message": "Coupon deleted"}. |
| `TC-API3-023` | **VALID** | Đảm bảo thao tác xóa thực sự giải phóng ràng buộc UNIQUE. | `200` — Trả về 200 OK kèm id mới. |
| `TC-API3-024` | **VALID** | Kiểm tra tạo nối tiếp nhiều bản ghi. | `200` — Trả về 200 OK. |
| `TC-API3-025` | **VALID** | Khớp SEC-02. | `401` — Trả về 401 Unauthorized. |
| `TC-API3-026` | **VALID** | Đúng kiểm tra header Authorization. | `401` — Trả về 401 Unauthorized. |
| `TC-API3-027` | **INVALID** | SUT trả về 403 Forbidden khi xác thực chữ ký JWT thất bại. | `403` — Trả về 403 Forbidden. |
| `TC-API3-028` | **VALID** | Kiểm tra token rỗng. | `401` — Trả về 401 Unauthorized. |
| `TC-API3-029` | **INCOMPLETE** | Cần xác nhận cả hai điều kiện: HTTP phải là 403 Forbidden và không được tạo bản ghi coupon mới trong CSDL. | `403` — Phải trả về 403 Forbidden theo SEC-03 & FR-12 -> Phát hiện BUG-07. |
| `TC-API3-030` | **VALID** | Kiểm tra parameterized query cho trường code. | `200 or 400` — Không trả về lỗi 500. |
| `TC-API3-031` | **VALID** | Vừa kiểm tra whitelist của type vừa kiểm tra SQLi. | `400` — Trả về 400 Bad Request. |
| `TC-API3-032` | **VALID** | Mã coupon chỉ nên cho phép chữ, số, gạch dưới/gạch ngang. | `400` — Trả về 400 Bad Request. |
| `TC-API3-033` | **VALID** | Chuẩn giao tiếp API JSON. | `200` — Status 200 và Content-Type chứa application/json. |
| `TC-API3-034` | **INVALID** | AI suy đoán 201 Created và full object do api_specification.md không ghi mẫu response. Thực tế API trả về 200 OK gồm {"message": "Coupon created", "id": <int>}. | `200` — Status 200 và JSON khớp schema {message: string, id: integer}. |
| `TC-API3-035` | **VALID** | Kiểm tra schema phản hồi lỗi. | `401` — Status 401 và JSON khớp schema {"error": string}. |
| `TC-API3-036` | **VALID** | Đúng xử lý lỗi cú pháp JSON. | `400` — Trả về 400 Bad Request. |
| `TC-API3-037` | **VALID** | Kiểm tra Content-Type. | `400 or 415` — Trả về 400 hoặc 415. |
| `TC-API3-038` | **VALID** | Chỉ hỗ trợ POST trên /api/admin/coupons. | `404 or 405` — Trả về 404 hoặc 405. |

---

## Bước 3: Bổ sung 6 test case nâng cao (Human Extension)

| ID | Nhóm | Tiêu đề | Payload / Request | Kỳ vọng | Lý do AI bỏ sót |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-API3-EXT-01` | Security (SEC-03 Exploit) | Khai thác trọn chuỗi: User thường tự tạo mã giảm giá 100% rồi áp dụng ngay | <code>{"code":"HACK100_{{$timestamp}}","type":"percent","discount_value":100,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":10}</code> | `403` — Phải chặn user thường bằng 403 Forbidden -> Phát hiện BUG-07 (SEC-03). | AI chỉ kiểm tra đơn lẻ status 403 mà không kiểm chứng tác động thật nếu user thường lọt qua được bước tạo mã để dùng trên hệ thống. |
| `TC-API3-EXT-02` | Security (SEC-06 -> SEC-03) | Chuỗi tấn công kép: user leo thang role qua PUT /api/users/me rồi tạo coupon | <code>{"code":"CHAIN_EXPLOIT_{{$timestamp}}","type":"fixed","discount_value":500000,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `403` — User thường phải bị chặn 403 (thực tế lọt qua thành công). | AI chỉ sinh test case theo từng endpoint cô lập, không nối chuỗi lỗ hổng giữa Pool A (FR-04) và Pool C (FR-17). |
| `TC-API3-EXT-03` | Logic / Coercion (FR-17) | Kiểm tra ép kiểu ngầm max_uses_per_user = 0 thành 1 trong DB | <code>{"code":"ZERO_COERCE_{{$timestamp}}","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":0}</code> | `400` — Phải báo lỗi 400 (thực tế trả về 200 và lưu thành 1) -> Phát hiện BUG-08. | AI không lường trước bẫy falsy trong JavaScript (0 \|\| 1 === 1) khiến giá trị biên 0 bị âm thầm đổi thành 1 thay vì báo lỗi. |
| `TC-API3-EXT-04` | Data Integrity (FR-17) | Tạo nhiều coupon có code = null bỏ qua ràng buộc UNIQUE của SQLite | <code>{"code":null,"type":"fixed","discount_value":10000,"min_order_amount":0,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `400` — Phải từ chối 400 Bad Request -> Phát hiện BUG-08. | Trong SQL, các giá trị NULL không tính là trùng lặp dưới khóa UNIQUE; thiếu kiểm tra NOT NULL dẫn tới tạo hàng loạt coupon vô danh. |
| `TC-API3-EXT-05` | Business Rule (FR-17) | Coupon fixed có discount_value (1,000,000) > min_order_amount (100,000) | <code>{"code":"OVER_DISC_{{$timestamp}}","type":"fixed","discount_value":1000000,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `400` — Cảnh báo hoặc từ chối khi mức giảm cố định vượt xa giá trị đơn tối thiểu. | AI chỉ kiểm tra ràng buộc từng trường đơn lẻ mà bỏ qua ràng buộc chéo giữa discount_value và min_order_amount. |
| `TC-API3-EXT-06` | Error Handling / Info Leak | Kiểm tra trùng code 'SAVE10' không được làm rò rỉ thông báo SQLITE_CONSTRAINT (500) | <code>{"code":"SAVE10","type":"percent","discount_value":10,"min_order_amount":100000,"expired_at":"2099-12-31","max_uses_per_user":1}</code> | `400 or 409` — Không được trả về 500 hoặc chuỗi SQLITE_CONSTRAINT -> Phát hiện BUG-08. | AI kỳ vọng 400/409 chung chung mà không kiểm tra việc backend đẩy nguyên err.message của SQLite ra HTTP 500. |

---

## Bước 4: Kết quả thực thi thực tế (Newman — `localhost:3000`)

| ID | HTTP Status thực tế | Kết quả | Phản hồi ghi nhận |
| :--- | :---: | :---: | :--- |
| `TC-API3-001` | `200` | **PASS** | `{"message":"Coupon created","id":5}` |
| `TC-API3-002` | `200` | **PASS** | `{"message":"Coupon created","id":6}` |
| `TC-API3-003` | `200` | **FAIL** | `{"message":"Coupon created","id":7}` |
| `TC-API3-004` | `200` | **FAIL** | `{"message":"Coupon created","id":8}` |
| `TC-API3-005` | `200` | **FAIL** | `{"message":"Coupon created","id":9}` |
| `TC-API3-006` | `200` | **PASS** | `{"message":"Coupon created","id":10}` |
| `TC-API3-007` | `200` | **FAIL** | `{"message":"Coupon created","id":11}` |
| `TC-API3-008` | `200` | **FAIL** | `{"message":"Coupon created","id":12}` |
| `TC-API3-009` | `200` | **FAIL** | `{"message":"Coupon created","id":13}` |
| `TC-API3-010` | `200` | **FAIL** | `{"message":"Coupon created","id":14}` |
| `TC-API3-011` | `200` | **PASS** | `{"message":"Coupon created","id":15}` |
| `TC-API3-012` | `200` | **FAIL** | `{"message":"Coupon created","id":16}` |
| `TC-API3-013` | `200` | **FAIL** | `{"message":"Coupon created","id":17}` |
| `TC-API3-014` | `200` | **FAIL** | `{"message":"Coupon created","id":18}` |
| `TC-API3-015` | `200` | **PASS** | `{"message":"Coupon created","id":19}` |
| `TC-API3-016` | `200` | **FAIL** | `{"message":"Coupon created","id":20}` |
| `TC-API3-017` | `200` | **FAIL** | `{"message":"Coupon created","id":21}` |
| `TC-API3-018` | `200` | **FAIL** | `{"message":"Coupon created","id":22}` |
| `TC-API3-019` | `200` | **PASS** | `[{"id":1,"code":"SAVE10","type":"percent","discount_value":10,"min_order_amount":300000,"expired_at":"2099-12-31","is_active":1,"max_uses_pe` |
| `TC-API3-020` | `200` | **PASS** | `{"message":"Coupon created","id":24}` |
| `TC-API3-021` | `500` | **FAIL** | `{"error":"SQLITE_CONSTRAINT: UNIQUE constraint failed: coupons.code"}` |
| `TC-API3-022` | `200` | **PASS** | `{"message":"Coupon deleted"}` |
| `TC-API3-023` | `200` | **PASS** | `{"message":"Coupon created","id":25}` |
| `TC-API3-024` | `200` | **PASS** | `{"message":"Coupon created","id":26}` |
| `TC-API3-025` | `401` | **PASS** | `{"error":"Unauthorized"}` |
| `TC-API3-026` | `401` | **PASS** | `{"error":"Unauthorized"}` |
| `TC-API3-027` | `403` | **PASS** | `{"error":"Forbidden"}` |
| `TC-API3-028` | `401` | **PASS** | `{"error":"Unauthorized"}` |
| `TC-API3-029` | `200` | **FAIL** | `{"message":"Coupon created","id":27}` |
| `TC-API3-030` | `200` | **PASS** | `{"message":"Coupon created","id":28}` |
| `TC-API3-031` | `200` | **FAIL** | `{"message":"Coupon created","id":29}` |
| `TC-API3-032` | `200` | **FAIL** | `{"message":"Coupon created","id":30}` |
| `TC-API3-033` | `200` | **PASS** | `{"message":"Coupon created","id":31}` |
| `TC-API3-034` | `200` | **PASS** | `{"message":"Coupon created","id":32}` |
| `TC-API3-035` | `401` | **PASS** | `{"error":"Unauthorized"}` |
| `TC-API3-036` | `400` | **PASS** | `<!DOCTYPE html> <html lang="en"> <head> <meta charset="utf-8"> <title>Error</title> </head> <body> <pre>SyntaxError: Expected double-quoted ` |
| `TC-API3-037` | `500` | **FAIL** | `<!DOCTYPE html> <html lang="en"> <head> <meta charset="utf-8"> <title>Error</title> </head> <body> <pre>TypeError: Cannot destructure proper` |
| `TC-API3-038` | `404` | **PASS** | `<!DOCTYPE html> <html lang="en"> <head> <meta charset="utf-8"> <title>Error</title> </head> <body> <pre>Cannot PUT /api/admin/coupons</pre> ` |
| `TC-API3-EXT-01` | `200` | **FAIL** | `{"message":"Coupon created","id":33}` |
| `TC-API3-EXT-02` | `200` | **FAIL** | `{"message":"Coupon created","id":34}` |
| `TC-API3-EXT-03` | `200` | **FAIL** | `{"message":"Coupon created","id":35}` |
| `TC-API3-EXT-04` | `200` | **FAIL** | `{"message":"Coupon created","id":36}` |
| `TC-API3-EXT-05` | `200` | **FAIL** | `{"message":"Coupon created","id":37}` |
| `TC-API3-EXT-06` | `500` | **FAIL** | `{"error":"SQLITE_CONSTRAINT: UNIQUE constraint failed: coupons.code"}` |
