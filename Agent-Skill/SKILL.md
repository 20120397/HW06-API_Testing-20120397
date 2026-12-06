---
name: api-test-generator
description: Sinh bộ test case kiểm thử API tự động (Domain Partitions/BVA, State Transitions, Security SEC-01..SEC-07, JSON Schema) và xuất Postman Collection v2.1 từ tài liệu đặc tả Markdown hoặc OpenAPI.
---

# API Test Generator Skill (EShop SUT & Hệ thống REST API)

## Mục đích
Tự động phân tích đặc tả API (`api_specification.md` hoặc `openapi.yaml`) kết hợp quy tắc nghiệp vụ (`README.md`) để tạo ra bộ test case có cấu trúc theo 4 kỹ thuật kiểm thử trọng tâm:
1. **Domain Partitions & Boundary Value Analysis (EP/BVA):** Phân hoạch hợp lệ/không hợp lệ, biên dưới/biên trên, giá trị rỗng, `null`, sai kiểu dữ liệu.
2. **State Transitions:** Chuyển đổi trạng thái xác thực, vòng đời dữ liệu (tạo $\rightarrow$ đọc $\rightarrow$ cập nhật $\rightarrow$ xóa), các trạng thái kết thúc và tiền/hậu điều kiện (ví dụ giỏ hàng trước và sau checkout).
3. **Security (`SEC-01`–`SEC-07`):** Thiếu/sai/giả mạo JWT, kiểm tra phân quyền RBAC (`role = 'admin'`), SQL Injection, Stored XSS, leo thang đặc quyền qua Mass Assignment (`SEC-06`), lộ trường nhạy cảm (`SEC-01`).
4. **Schema & Protocol Validation:** Cấu trúc JSON response, `Content-Type`, JSON sai cú pháp và HTTP method không hỗ trợ.

## Đầu vào
- Đường dẫn tới file đặc tả API (`--spec`).
- Endpoint mục tiêu (`--endpoint`, ví dụ `PUT /api/users/me`).
- Mã số sinh viên để gắn Pre-request header `X-Student-Id` (`--student-id`, mặc định `20120397`).

## Cách chạy script
```bash
node Agent-Skill/generate_api_tests.js --spec ../eshop-sut/api_specification.md --endpoint "PUT /api/users/me" --student-id 20120397 --out ./generated-suite.json
```

## Quy trình kiểm duyệt sau khi sinh (Human-in-the-Loop)
1. Đối chiếu các test case vừa sinh với đặc tả nghiệp vụ chi tiết (`README.md`) để gắn nhãn `VALID`, `INVALID`, hoặc `INCOMPLETE`.
2. Bổ sung các test case kiểm chứng state qua API đọc (`GET`) và các ca bảo mật đặc thù (Mass Assignment, Broken RBAC, Type Confusion).
3. Nhập file Postman Collection xuất ra vào Postman / Newman để chạy kiểm chứng thực tế.
