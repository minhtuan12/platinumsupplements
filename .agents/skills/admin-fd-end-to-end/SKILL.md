---
name: admin-fd-end-to-end
description: Điều phối toàn bộ vòng đời tính năng admin từ FD tách theo route, qua spec, plan, TDD implementation, review, kiểm thử và phát hành bằng các skill con.
---

# Orchestrator Skill: Admin FD End-to-End

Skill này là luồng cấp cao nhất. Nó **gọi các skill con theo thứ tự** và dừng ở gate lỗi; không lặp lại nội dung chi tiết của skill con. Dùng khi người dùng yêu cầu triển khai trọn gói từ mô tả/FD tới release.

## Skill con
1. `fd-to-route-spec` — FD → route specs.
2. `spec-quality-gate` — review spec.
3. `spec-to-plan` — plan theo dependency/test.
4. `tdd-implementation` — RED/GREEN/REFACTOR từng task.
5. `admin-ui-implementation` — route UI và visual/browser regressions.
6. `quality-security-verification` — final evidence và release gate.
7. Superpowers hỗ trợ bắt buộc: `using-superpowers`, `writing-plans`, `executing-plans`, `test-driven-development`, `systematic-debugging`, `requesting-code-review`, `verification-before-completion`, `finishing-a-development-branch`.

## Giai đoạn và gate
### 0. Nhận việc / bảo toàn repo
- Xác nhận mục tiêu, phạm vi, source of truth và environment từ session/repo.
- Đọc AGENTS.md, skill instructions, git status, package scripts, current routes and data contracts.
- Không in/đọc secrets nếu không cần; không overwrite người dùng changes.
- Nếu user cho phép toàn quy trình, không hỏi lại các quyết định đã ủy quyền. Chỉ dừng khi thiếu quyền cho side effect ngoài phạm vi, có nguy cơ phá hủy dữ liệu hoặc platform block.

### 1. FD → spec
Chạy `fd-to-route-spec`, tạo index và một spec/file cho từng route/capability; giữ shared constraints riêng. Review bằng `spec-quality-gate`.
**Gate:** mọi FD requirement trace được, AC testable, data/security states rõ, không còn blocker.

### 2. Spec → plan
Chạy `spec-to-plan`, tạo task graph. Mỗi task map AC → code files → tests → rollback. Định nghĩa coverage scope và threshold; với yêu cầu >95%, đặt ngưỡng cứng cho lines/functions/branches trong phạm vi được công bố và mở rộng scope theo user intent. Không lặng lẽ gọi module-only coverage là toàn hệ thống.
**Gate:** plan bao phủ mọi AC, migration/data safety rõ, không có task khổng lồ mơ hồ.

### 3. Implement
Thực thi plan theo dependency bằng `tdd-implementation`; cho UI route dùng `admin-ui-implementation`. Mỗi task phải có RED evidence trước code, GREEN evidence sau code, targeted regression, review diff. Sửa lỗi qua systematic debugging. Không thay production data bằng seed, không phá user storefront/session/catalog.
**Gate từng task:** tests pass, acceptance evidence, no unrelated modifications; update plan ledger.

### 4. Review và verify
Review thay đổi so với spec/plan; chạy `quality-security-verification`. Tạo matrix AC → tests/artifacts. Nếu fail, quay về task tương ứng, không deploy.
**Gate:** tất cả release AC pass; coverage đạt đúng mức yêu cầu và phạm vi minh bạch; no secrets; no unresolved critical findings; data migration tested without touching production.

### 5. Release / bàn giao
Chỉ thực hiện deploy/push nếu yêu cầu hiện tại hoặc quyền đã được cấp trong session. Trước release ghi commit/target, kiểm tra build, deploy preview khi phù hợp, rồi production smoke chỉ với read-only routes/harmless flows. Không ghi thật vào production để “test CRUD”. Kiểm tra deployment status và rollback target.
- Nếu platform/environment không khả dụng, để code/docs/test hoàn chỉnh trong repo và báo đúng phần bị chặn.
- Sau deploy, đối chiếu live version và report URL/commit/status, không tiết lộ secrets.

## Task ledger bắt buộc
Trong plan hoặc `docs/superpowers/<initiative>/progress.md`, cập nhật:
- stage/status, owner (nếu có), files;
- test command và RED/GREEN result;
- AC IDs đạt/chưa đạt;
- coverage metrics + scope;
- review findings/resolutions;
- deploy/rollback evidence.

## Báo cáo cuối
Tóm tắt thay đổi, docs/spec/plan links, test/coverage có phạm vi rõ, deployment status, data/security evidence và gaps. Không nói “hoàn tất” nếu có gate chưa chạy hoặc chưa đạt.
