# Báo Cáo Tích Hợp CI/CD (GitHub Actions + Newman)

## 1. Cấu hình Pipeline (`.github/workflows/api-tests.yml`)

Pipeline được cấu hình tự động kích hoạt mỗi khi `push` hoặc tạo `pull_request` lên nhánh `main`/`master` (hỗ trợ chạy thủ công qua `workflow_dispatch`):

1. **Checkout & Runtime:** Dùng runner `ubuntu-latest` và Node.js `v20`.
2. **Khởi tạo SUT:** Clone `https://github.com/ttbhanh/eshop-sut.git` vào `/tmp/eshop-sut`, cài dependencies ở `backend/` và chạy `node server.js` ở nền trên `http://127.0.0.1:3000`.
3. **Health Check:** Poll `GET http://127.0.0.1:3000/api/categories` tối đa 30 giây đến khi server sẵn sàng nhận request.
4. **Thực thi Newman:** Cài `newman` + `newman-reporter-htmlextra` và chạy collection `postman/EShop_CI_Pipeline_20120397.postman_collection.json` kết hợp dữ liệu CSV `postman/data/bva_test_data.csv` (mọi request tự động gắn header `X-Student-Id: 20120397`).
5. **Lưu Artifact:** Tải lên báo cáo `newman-reports/ci-newman-report.html` kể cả khi pipeline fail (`if: always()`).

---

## 2. Hai Lượt Chạy Mẫu (Sample Commits)

Để minh họa khả năng phát hiện hồi quy và chặn lỗi bảo mật trong CI/CD, collection CI hỗ trợ biến môi trường `enforce_rbac_bug_gate` tại test `CI-06 RBAC Security Gate` (kiểm tra `SEC-03`: tài khoản user thường gọi `POST /api/admin/coupons`):

| Lượt chạy | Mục đích | Cấu hình | Kết quả thực thi | Báo cáo Newman |
| :--- | :--- | :--- | :--- | :--- |
| **Run 1 (All Passing)** | Chạy bộ smoke & data-driven CSV (`6` dòng BVA) với kiểm tra trạng thái chuẩn không lỗi 500 | `enforce_rbac_bug_gate=false` | **36/36 assertions pass** (`0` failed, `36` requests) | [newman-report-ci-pass.html](../newman-reports/newman-report-ci-pass.html) |
| **Run 2 (1 Failing Gate)** | Bật cổng kiểm soát phân quyền `SEC-03` bắt buộc `403 Forbidden` cho user thường trên API Admin | `enforce_rbac_bug_gate=true` | **5/6 assertions pass, 1 failed** (`CI-06`: kỳ vọng `403`, nhận `200`) | [newman-report-ci-fail.html](../newman-reports/newman-report-ci-fail.html) |

Hai lượt chạy trên đã được kiểm chứng cục bộ bằng Newman trên `http://localhost:3000` (lưu tại [newman-report-ci-pass.html](../newman-reports/newman-report-ci-pass.html) và [newman-report-ci-fail.html](../newman-reports/newman-report-ci-fail.html)) và sẵn sàng kích hoạt tự động trên GitHub Actions tại kho `https://github.com/20120397/HW06-API_Testing-20120397` khi push hai commit tương ứng.
