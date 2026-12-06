# HW06 – API Testing (EShop SUT)

- **Student ID:** `20120397`
- **Email:** `quangtung1112002@gmail.com`
- **Strategy:** AI-First with Human-in-the-loop (`Bloom-AI G9.2 Apply, G9.3 Analyse, G9.4 Collaborate, G9.5 Create`)
- **Public GitHub Repository:** `https://github.com/20120397/HW06-API_Testing-20120397`

---

## 1. Selected APIs (3 Pools — Non-Overlapping with Groupmates)

| Pool | Feature | Selected Endpoint | Excluded Groupmates' APIs |
| :--- | :--- | :--- | :--- |
| **Pool A** | FR-04: Personal profile management | `PUT /api/users/me` *(kèm `GET /api/users/me`)* | `POST /api/login` (FR-02) |
| **Pool B** | FR-08: Checkout | `POST /api/checkout` | `POST /api/apply-coupon` (FR-09) |
| **Pool C** | FR-17 + FR-12: Coupon management (Admin) | `POST /api/admin/coupons` | `PUT /api/admin/orders/:id/status` (FR-18 + FR-10) |

---

## 2. Self-Assessment Table (Mục 15)

| No. | Criteria | Grade | Self-Assessed Grade |
| :---: | :--- | :---: | :---: |
| **1** | API 1 (`PUT /api/users/me`) — full pipeline (generate + audit + extend + execute + bugs) | 30 | **28** |
| **2** | API 2 (`POST /api/checkout`) — full pipeline (same criteria) | 30 | **28** |
| **3** | API 3 (`POST /api/admin/coupons`) — full pipeline (same criteria) | 30 | **28** |
| **4** | Agent Skills (AI-driven test generator) | 10 | **8** |
| | **Total** | **100** | **`92`** |

---

## 3. Test Summary Report (Mục 14)

| Hạng Mục Báo Cáo | API 1 (`PUT /api/users/me`) | API 2 (`POST /api/checkout`) | API 3 (`POST /api/admin/coupons`) | Tổng cộng |
| :--- | :---: | :---: | :---: | :---: |
| **Test cases generated (AI)** | `38` | `37` | `38` | **`113`** |
| **Test cases added (Human)** | `6` | `6` | `6` | **`18`** |
| **Test cases executed** | `44` | `43` | `44` | **`131`** |
| **Test cases passed** | `23` | `20` | `20` | **`63`** |
| **Test cases failed** | `21` | `23` | `24` | **`68`** |
| **Bugs reported** | `3` (`BUG-01..03`) | `3` (`BUG-04..06`) | `2` (`BUG-07..08`) | **`8`** |

---

## 4. Deliverables Index

- **Main Report:** [main-report.md](./main-report.md) ([main-report.pdf](./main-report.pdf))
- **Test Cases (Markdown & Excel):** [api1-put-users-me.md](./test-cases/api1-put-users-me.md), [api2-post-checkout.md](./test-cases/api2-post-checkout.md), [api3-post-admin-coupons.md](./test-cases/api3-post-admin-coupons.md), [20120397_HW06_API_TestCases.xlsx](./test-cases/20120397_HW06_API_TestCases.xlsx)
- **Postman & Newman Reports:** [EShop_API_Testing_20120397.postman_collection.json](./postman/EShop_API_Testing_20120397.postman_collection.json), [newman-report-full.html](./newman-reports/newman-report-full.html), [newman-report-datadriven.html](./newman-reports/newman-report-datadriven.html)
- **OpenAPI Spec:** [eshop-openapi.yaml](./openapi/eshop-openapi.yaml)
- **CI/CD Workflow & Report:** [.github/workflows/api-tests.yml](./.github/workflows/api-tests.yml), [reports/cicd-report.md](./reports/cicd-report.md)
- **Bug Report & Evidence:** [reports/bug-report.md](./reports/bug-report.md) ([bug-report.pdf](./reports/bug-report.pdf))
- **Agent Skill:** [Agent-Skill/SKILL.md](./Agent-Skill/SKILL.md), [Agent-Skill/pseudocode.py](./Agent-Skill/pseudocode.py), [Agent-Skill/generate_api_tests.js](./Agent-Skill/generate_api_tests.js)
- **AI Audit & Critique:** [reports/ai-audit-report.md](./reports/ai-audit-report.md), [reports/ai-critique.md](./reports/ai-critique.md)
- **Git Commit Log:** [git-commit-log.txt](./git-commit-log.txt)
