# Báo Cáo Kiểm Toán Tương Tác AI (AI Audit Report)

**Tuyên bố bắt buộc (Mandatory Declaration — Mục 9):**  
> **I use AI tools for the following tasks:**  
> 1. Phân tích đặc tả API (`api_specification.md`) và danh sách tính năng (`README.md`) để chọn 3 API thuộc Pool A, Pool B, Pool C không trùng lặp với thành viên cùng nhóm.  
> 2. Dẫn dắt AI theo từng bước kỹ thuật kiểm thử (Domain Partitions/BVA, State Transitions, Security `SEC-01`–`SEC-07`, Schema Validation) để sinh bộ test case ban đầu cho `PUT /api/users/me`, `POST /api/checkout`, và `POST /api/admin/coupons`.  
> 3. Tạo Postman Collection v2.1, tệp dữ liệu CSV cho Data-Driven runner, đặc tả OpenAPI 3.0.3 và cấu hình workflow GitHub Actions chạy Newman.  
> 4. Xây dựng bộ công cụ sinh test `Agent-Skill` (`SKILL.md`, `pseudocode.py`, `generate_api_tests.js`) và xuất bảng Excel cùng báo cáo PDF.

---

## Nhật Ký Chi Tiết Từng Tương Tác AI (Interaction Log)

### Tương tác 1 — Lựa chọn 3 API không trùng lặp (Scope Selection)
- **Tên công cụ AI (Name of the AI tool):** Antigravity Assistant (Gemini)
- **Ngày và giờ (Date and time):** 2026-12-06 19:52 (+07:00)
- **Prompt đầu vào (User Prompt):**
  > Kiểm tra đề bài HW06 và repository `eshop-sut`, đề xuất 3 API thuộc Pool A, Pool B, Pool C sao cho loại bỏ các API đã có trong nhóm (`POST /api/login`, `POST /api/apply-coupon`, `PUT /api/admin/orders/:id/status`).
- **Kết quả phản hồi của AI (AI Output):**
  - Đề xuất 3 API: `PUT /api/users/me` (`FR-04`, Pool A), `POST /api/checkout` (`FR-08`, Pool B), và `POST /api/admin/coupons` (`FR-17 + FR-12`, Pool C).
- **Đánh giá & Chỉnh sửa của Con người (Human Review & Action):**
  - Kiểm tra đối chiếu với danh sách trong `api_specification.md`, xác nhận không trùng với các API đã loại bỏ và phù hợp để bao phủ cả 4 mảng kiểm thử.

---

### Tương tác 2 — Sinh 38 Test Cases theo 4 bước cho API 1 (`PUT /api/users/me`)
- **Tên công cụ AI (Name of the AI tool):** Antigravity Assistant (Gemini)
- **Ngày và giờ (Date and time):** 2026-12-06 20:09 (+07:00)
- **Prompt đầu vào (User Prompt):**
  > Dựa vào Mục 2.2 của `api_specification.md` cho `PUT /api/users/me`, sinh test case lần lượt qua 4 bước: (1) Domain Partitions & BVA trên `name`, `shipping_address`, `phone`; (2) State Transitions; (3) Security `SEC-01`–`SEC-07`; (4) Schema & Protocol Validation.
- **Kết quả phản hồi của AI (AI Output):**
  - Sinh 38 test cases (`TC-API1-001` – `TC-API1-038`), gồm 16 EP/BVA, 8 State Transitions, 8 Security, 6 Schema/Protocol.
- **Đánh giá & Chỉnh sửa của Con người (Human Review & Action):**
  - Tự rà soát gắn nhãn `30 VALID`, `3 INVALID` (sửa giả định `+84`, sửa status token giả từ `401` sang `403`, sửa schema phản hồi thành `{"message": "Profile updated"}`), `5 INCOMPLETE` (chỉnh biên SĐT `9`/`12` chữ số và bổ sung `GET /api/users/me` kiểm chứng DB). Tự viết thêm 6 ca mở rộng (`TC-API1-EXT-01`..`06`) phát hiện `BUG-01`, `BUG-02`, `BUG-03`.

---

### Tương tác 3 — Sinh Test Cases theo 4 bước cho API 2 (`POST /api/checkout`) và API 3 (`POST /api/admin/coupons`)
- **Tên công cụ AI (Name of the AI tool):** Antigravity Assistant (Gemini)
- **Ngày và giờ (Date and time):** 2026-12-06 21:02 (+07:00)
- **Prompt đầu vào (User Prompt):**
  > Tiếp tục áp dụng quy trình 4 bước (EP/BVA, State Transitions, Security `SEC-01`–`SEC-07`, Schema & Protocol) cho `POST /api/checkout` (Mục 4.3 `api_specification.md`) và `POST /api/admin/coupons` (Mục 6.4 `api_specification.md`).
- **Kết quả phản hồi của AI (AI Output):**
  - Sinh 37 test cases cho `POST /api/checkout` (`TC-API2-001` – `TC-API2-037`) và 38 test cases cho `POST /api/admin/coupons` (`TC-API3-001` – `TC-API3-038`).
- **Đánh giá & Chỉnh sửa của Con người (Human Review & Action):**
  - Ở API 2: gắn nhãn `29 VALID`, `3 INVALID`, `5 INCOMPLETE`; bổ sung 6 ca (`TC-API2-EXT-01`..`06`) phát hiện lỗi price tampering (`BUG-04`), giỏ rỗng không bị chặn & không xóa giỏ sau checkout (`BUG-05`), và IDOR ở `GET /api/orders/:id` (`BUG-06`).
  - Ở API 3: gắn nhãn `30 VALID`, `3 INVALID`, `5 INCOMPLETE`; bổ sung 6 ca (`TC-API3-EXT-01`..`06`) phát hiện lỗi thiếu check `role='admin'` (`BUG-07`), ép kiểu `max_uses_per_user=0` thành `1` và rò rỉ `500 SQLITE_CONSTRAINT` (`BUG-08`).

---

### Tương tác 4 — Tự động hóa Postman/Newman, CI/CD, Agent Skill & Xuất báo cáo
- **Tên công cụ AI (Name of the AI tool):** Antigravity Assistant (Gemini)
- **Ngày và giờ (Date and time):** 2026-12-06 21:06 (+07:00)
- **Prompt đầu vào (User Prompt):**
  > Chuyển toàn bộ 131 test case sang Postman Collection kèm Pre-request Script gắn `X-Student-Id: 20120397`, tạo cấu hình Data-Driven CSV, GitHub Actions CI/CD, bộ `Agent-Skill`, và chạy Newman trực tiếp trên `eshop-sut/backend` để tổng hợp báo cáo.
- **Kết quả phản hồi của AI (AI Output):**
  - Sinh các file Postman JSON, `bva_test_data.csv`, `eshop-openapi.yaml`, `.github/workflows/api-tests.yml`, `Agent-Skill/` và chạy Newman thu được `63` pass / `68` fail trên `131` test cases thực tế.
- **Đánh giá & Chỉnh sửa của Con người (Human Review & Action):**
  - Phát hiện lỗi bất đồng bộ khi đặt `pm.sendRequest` lồng bên trong `pm.test` đồng bộ và lỗi dùng nhầm token user1 hủy đơn của user2 ở `TC-API2-021`; đã sửa cấu trúc script để Newman thực thi chính xác toàn bộ 131 test cases. Kiểm đếm số từ của `ai-critique.md` nằm trong khoảng `200–300` từ.
