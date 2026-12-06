# Báo Cáo Kiểm Thử API Hệ Thống EShop (HW06 — API Testing)

- **Sinh viên thực hiện:** `20120397`
- **Môn học:** Kiểm thử Phần mềm — HW06
- **Hệ thống kiểm thử (SUT):** EShop Backend (`http://localhost:3000`, `eshop-sut/backend`)
- **Công cụ sử dụng:** Postman, Newman `6.2.1` + `htmlextra`, GitHub Actions, OpenAPI 3.0.3, ExcelJS
- **Kho lưu trữ GitHub:** `https://github.com/20120397/HW06-API_Testing-20120397`

---

## 1. Lựa Chọn 3 API Không Trùng Lặp

Sau khi loại bỏ các API đã được lựa chọn trong nhóm (`POST /api/login`, `POST /api/apply-coupon`, `PUT /api/admin/orders/:id/status`), tôi chọn 3 API đại diện cho 3 phân hệ của EShop:

| Pool | Mã FR | API được chọn | Lý do lựa chọn & Phạm vi kiểm thử |
| :--- | :--- | :--- | :--- |
| **Pool A** | `FR-04` | `PUT /api/users/me` *(kèm `GET /api/users/me`)* | Bao phủ phân hoạch chuỗi/SĐT (`0` + 10–11 số), chuyển đổi trạng thái hồ sơ & partial update, bảo mật `SEC-01`, `SEC-02`, `SEC-04`, `SEC-05`, `SEC-06`. |
| **Pool B** | `FR-08` | `POST /api/checkout` | Bao phủ phân hoạch `total_amount` & `shipping_address`, trạng thái giỏ hàng trước/sau thanh toán, bảo mật price tampering, `SEC-02`, IDOR. |
| **Pool C** | `FR-17`, `FR-12` | `POST /api/admin/coupons` | Có 6 tham số đầu vào phù hợp EP/BVA, vòng đời tạo/trùng/xóa mã, kiểm soát phân quyền Admin (`SEC-03`). |

---

## 2. Kết Quả Thực Hiện Pipeline 5 Bước Trên 3 API

### 2.1. Tổng hợp số liệu thực thi (`localhost:3000`)

| Hạng mục | API 1 (`PUT /api/users/me`) | API 2 (`POST /api/checkout`) | API 3 (`POST /api/admin/coupons`) | Tổng cộng |
| :--- | :---: | :---: | :---: | :---: |
| Test case sinh bởi AI | `38` | `37` | `38` | **`113`** |
| Audit: `VALID` / `INVALID` / `INCOMPLETE` | `30` / `3` / `5` | `29` / `3` / `5` | `30` / `3` / `5` | **`89` / `9` / `15`** |
| Test case tự bổ sung (Extend) | `6` | `6` | `6` | **`18`** |
| Tổng số test case thực thi | `44` | `43` | `44` | **`131`** |
| Đạt (`PASS`) | `23` | `20` | `20` | **`63`** |
| Không đạt (`FAIL` — do lỗi SUT) | `21` | `23` | `24` | **`68`** |
| Số lỗi thật (Bugs) báo cáo | `3` (`BUG-01..03`) | `3` (`BUG-04..06`) | `2` (`BUG-07..08`) | **`8`** |

Chi tiết toàn bộ 131 test cases được lưu tại:
- [test-cases/api1-put-users-me.md](./test-cases/api1-put-users-me.md)
- [test-cases/api2-post-checkout.md](./test-cases/api2-post-checkout.md)
- [test-cases/api3-post-admin-coupons.md](./test-cases/api3-post-admin-coupons.md)
- [test-cases/20120397_HW06_API_TestCases.xlsx](./test-cases/20120397_HW06_API_TestCases.xlsx)

### 2.2. Những điểm chỉnh sửa chính khi Human Audit & Extend

- **API 1 (`PUT /api/users/me`):** Chỉnh lại test số điện thoại `+84912345678` từ hợp lệ sang `400` theo đúng quy tắc đầu số `0` (10–11 chữ số) của `FR-04`; bổ sung biên sát `9` và `12` chữ số; sửa status kỳ vọng của JWT sai chữ ký từ `401` sang `403`; bổ sung bước gọi `GET /api/users/me` để xác nhận lưu dữ liệu và tự thêm các ca `SEC-06` (`"role": "admin"`), `SEC-01` (lộ `password` plaintext), trường bất biến `email`, và kiểu mảng `["array"]`.
- **API 2 (`POST /api/checkout`):** Sửa giả định cho phép `total_amount: 1` khi giỏ đang có hàng `6,000,000 ₫`; sửa schema kỳ vọng từ `201 Created` về `200 OK {message, orderId}`; bổ sung bước tạo giỏ hàng trước checkout và tự thêm kiểm tra giỏ rỗng, xóa giỏ sau checkout, replay checkout, price tampering, và kiểm tra IDOR trên `GET /api/orders/:id`.
- **API 3 (`POST /api/admin/coupons`):** Sửa giả định `type: "percent"` với `discount_value: 150` là hợp lệ; chỉnh lại cấu trúc schema từ `201 Created` về `200 OK {message, id}`; kiểm tra `is_active === 1` khi đọc lại `GET /api/coupons`; tự thêm khai thác trọn chuỗi `SEC-03` bằng user thường, ép kiểu `max_uses_per_user = 0` thành `1`, `code = null` vượt khóa `UNIQUE`, và rò rỉ `500 SQLITE_CONSTRAINT`.

---

## 3. Tính Năng Postman Đã Sử Dụng & Kiểm Chứng Đặc Tả OpenAPI

### 3.1. Các tính năng Postman đã áp dụng
1. **Collection & Folders:** Tổ chức 4 thư mục tách biệt (`00. Auth Setup`, `01. API 1`, `02. API 2`, `03. API 3`) trong [EShop_API_Testing_20120397.postman_collection.json](./postman/EShop_API_Testing_20120397.postman_collection.json).
2. **Environment & Collection Variables:** Dùng [EShop_Local.postman_environment.json](./postman/EShop_Local.postman_environment.json) quản lý `base_url`, `student_id`, tài khoản và token động (`user_token`, `user2_token`, `admin_token`, `created_order_id`, `created_coupon_id`).
3. **Collection-level Pre-request Script:** Tự động gắn header `X-Student-Id: 20120397` và ghi log ra Console cho mọi request.
4. **Dynamic Variables & Chained Requests (`pm.sendRequest`):** Dùng `{{$timestamp}}`, `{{$guid}}` tránh trùng mã coupon khi chạy lại nhiều lần, đồng thời dùng `pm.sendRequest` thiết lập giỏ hàng và kiểm chứng lại dữ liệu DB sau khi gọi API.
5. **JSON Schema Validation (`tv4`) & Assertions:** Kiểm tra chính xác cấu trúc JSON phản hồi và kiểu dữ liệu từng trường.
6. **Data-Driven Collection Runner:** Chạy lặp bộ test cập nhật hồ sơ bằng dữ liệu ngoài từ [bva_test_data.csv](./postman/data/bva_test_data.csv), xuất báo cáo [newman-report-datadriven.html](./newman-reports/newman-report-datadriven.html).
7. **Newman CLI & `htmlextra` Reporter:** Chạy tự động toàn bộ 131 test case trên `http://localhost:3000`, xuất báo cáo [newman-report-full.html](./newman-reports/newman-report-full.html).

### 3.2. Kiểm duyệt đặc tả OpenAPI 3.0.3
Tài liệu [eshop-openapi.yaml](./openapi/eshop-openapi.yaml) được chuyển đổi và đối chiếu trực tiếp với `README.md` cùng phản hồi thật của SUT: bổ sung ràng buộc pattern `^0[0-9]{9,10}$` cho `phone`, chuẩn hóa mã trả về thực tế `200 OK` cho `POST /api/checkout` và `POST /api/admin/coupons`, cũng như mã `403` cho token sai chữ ký.

---

## 4. Tích Hợp CI/CD & Báo Cáo Lỗi

- **CI/CD (GitHub Actions + Newman):** Cấu hình tại [.github/workflows/api-tests.yml](./.github/workflows/api-tests.yml) và mô tả chi tiết trong [reports/cicd-report.md](./reports/cicd-report.md). Hai kịch bản chạy thử với `enforce_rbac_bug_gate=false` (`36/36` assertions pass) và `enforce_rbac_bug_gate=true` (`5/6` pass, `1` fail tại cổng `SEC-03`) đã được xuất tại [newman-report-ci-pass.html](./newman-reports/newman-report-ci-pass.html) và [newman-report-ci-fail.html](./newman-reports/newman-report-ci-fail.html).
- **Báo cáo lỗi:** Chi tiết 8 lỗi (`BUG-01` đến `BUG-08`) kèm các bước tái hiện và ảnh chụp request/response thực tế được trình bày tại [reports/bug-report.md](./reports/bug-report.md).

---

## 5. Thiết Kế Bộ Sinh Test Tự Động (Agent Skill — Mục 7)

Bộ công cụ `Agent-Skill` được đóng gói tại [Agent-Skill/SKILL.md](./Agent-Skill/SKILL.md), gồm thiết kế thuật toán ở [Agent-Skill/pseudocode.py](./Agent-Skill/pseudocode.py) và mã nguồn chạy thực tế ở [Agent-Skill/generate_api_tests.js](./Agent-Skill/generate_api_tests.js).

### Luồng xử lý chính
1. **SpecParser:** Đọc tài liệu đặc tả (`api_specification.md`), trích xuất HTTP method, endpoint path, yêu cầu JWT/Admin và mẫu JSON body.
2. **DomainPartitionGenerator:** Sinh tự động các ca rỗng, `null`, sai kiểu và giá trị biên cho chuỗi/số.
3. **StateTransitionGenerator:** Sinh ca chuyển trạng thái theo HTTP method (`PUT` idempotency/overwrite, `POST` create-and-verify).
4. **SecurityRuleMapper:** Ánh xạ các quy tắc `SEC-01`–`SEC-07` (thiếu/sai JWT, RBAC cho `/admin/`, Mass Assignment cho `/users/me`, SQLi, XSS).
5. **Schema & PostmanExporter:** Đóng gói thành Postman Collection v2.1 tự động chèn Pre-request header `X-Student-Id`.

---

## 6. Phụ Lục Bắt Buộc

- **AI Audit Report:** [reports/ai-audit-report.md](./reports/ai-audit-report.md)
- **AI Critique (200–300 từ):** [reports/ai-critique.md](./reports/ai-critique.md)
- **Git Commit Log:** [git-commit-log.txt](./git-commit-log.txt)
