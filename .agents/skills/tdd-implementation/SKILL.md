---
name: tdd-implementation
description: Thực thi từng task theo RED-GREEN-REFACTOR, có unit và integration tests, giữ traceability tới spec và không bỏ qua failure.
---

# Skill: TDD Implementation

## Bắt buộc
Áp dụng `superpowers:test-driven-development`, `superpowers:systematic-debugging` khi lỗi, và `superpowers:executing-plans` khi chạy plan. Không bắt đầu sửa logic trước khi có test thể hiện yêu cầu hoặc bug.

## Luồng mỗi task
1. Đọc task, liên kết AC và file scope. Kiểm tra working tree; giữ nguyên thay đổi chưa commit của người dùng.
2. Viết test nhỏ nhất thể hiện behavior hoặc lỗi. Với UI/API, chọn layer phù hợp: unit cho pure logic, integration cho handler/db adapter, browser cho workflow.
3. Chạy đúng test và xác nhận **RED do behavior mong đợi**, không do import/config/fixture lỗi. Ghi output ngắn vào task ledger.
4. Viết implementation nhỏ nhất. Không tăng scope hoặc rewrite unrelated code.
5. Chạy test mục tiêu và xác nhận **GREEN**; nếu fail dùng systematic-debugging, không sửa test để che bug.
6. Refactor khi test xanh; chạy lại test liên quan.
7. Kiểm tra permission boundary, null/empty/zero, malformed input, stale revision, retry/idempotency, legacy compatibility theo spec.
8. Cập nhật checklist chỉ khi có evidence. Commit theo nhóm logic nếu workflow yêu cầu; không commit secrets/generated data.

## Loại test
- Unit: pure transformations, validation, price/permission rules, projection, serialization.
- Integration: route request/response, auth, storage/database adapter, revision/concurrency.
- Browser: flows ghép UI/API và trạng thái loading/error/responsive.
Không thay test một layer bằng build pass. Fixtures phải tổng hợp/ẩn danh, không đọc/ghi production data.

## Coverage
- Dùng runner coverage của repo; xác nhận files included/excluded trước khi báo %.
- Ngưỡng mặc định theo plan; khi người dùng yêu cầu >95%, đặt fail threshold cho lines, functions, branches đúng phạm vi và thêm tests cho nhánh chưa phủ.
- Không exclude code chỉ để làm % đẹp. Nếu một module còn ngoài coverage, liệt kê chính xác.

## Cổng hoàn tất task
- Có evidence RED rồi GREEN cho behavior mới (trừ test harness limitation được ghi rõ).
- Tất cả test mục tiêu pass; regression suite liên quan pass.
- Không có warning/failure bị bỏ qua; test không flaky hoặc dựa vào production.
- Acceptance criterion được cập nhật trạng thái bằng evidence.
