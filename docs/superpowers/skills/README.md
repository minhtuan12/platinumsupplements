# Admin FD skill workflow

Bộ skill này chuyển FD thành một quy trình có thể kiểm tra và lặp lại. Entry point cho yêu cầu triển khai từ đầu đến cuối là **`admin-fd-end-to-end`**. Skill cũ `admin-fd` chỉ là alias tương thích ngược.

## Các skill

| Thứ tự | Skill | Đầu vào → đầu ra | Gate chính |
|---|---|---|---|
| 1 | `fd-to-route-spec` | FD/mock/source → index và spec riêng từng route | Trace đủ FD; AC quan sát và kiểm thử được |
| 2 | `spec-quality-gate` | Bộ spec → findings và spec đạt review | Không còn blocker về yêu cầu, quyền, dữ liệu |
| 3 | `spec-to-plan` | Spec đã review → plan task theo dependency | Mọi AC map sang code + test + rollback |
| 4 | `unit-test-coverage` | AC/source → test matrix, coverage enforcement | Coverage scope minh bạch; threshold cứng |
| 5 | `tdd-implementation` | Plan task → code với RED/GREEN/REFACTOR evidence | Tests mục tiêu và regressions pass |
| 6 | `admin-ui-implementation` | Route spec/design/API → UI và browser regressions | UI states, responsive, accessibility, API wiring |
| 7 | `quality-security-verification` | Toàn bộ thay đổi → release report | Tests/security/data/visual gates đạt |
| 8 | `admin-fd-end-to-end` | Yêu cầu đầu-cuối → điều phối skill 1–7 và release | Chỉ phát hành sau khi mọi gate đạt |

Skill files được lưu dưới `.agents/skills/<name>/SKILL.md` để agent/tooling có thể gọi riêng. `admin-fd-end-to-end` điều phối skill con theo thứ tự; ở mỗi chặng vẫn phải đọc skill con trước khi làm việc.

## Ràng buộc chung

- Tôn trọng source hiện tại, dữ liệu hiện có, session và storefront ngoài scope.
- Không chứa secret hoặc PII thật trong docs, fixtures, screenshots, commits.
- Không test CRUD bằng cách mutate production data.
- Không bỏ qua RED/GREEN để tiết kiệm bước; nếu test harness không hỗ trợ, ghi rõ limitation.
- Báo coverage theo lines/functions/branches và nói chính xác code nào được instrument.
- Không coi build pass là bằng chứng cho CRUD, persistence, permissions hoặc UI workflow.
- Mọi gate fail phải dẫn tới sửa/kiểm tra tiếp; không báo hoàn tất giả.
