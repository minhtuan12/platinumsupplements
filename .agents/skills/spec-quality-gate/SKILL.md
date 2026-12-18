---
name: spec-quality-gate
description: Review spec theo route về tính đầy đủ, nhất quán, khả năng kiểm thử, bảo mật và tương thích dữ liệu trước khi lập plan.
---

# Skill: Spec Quality Gate

## Mục tiêu
Tìm thiếu sót, mâu thuẫn và tiêu chí không thể kiểm chứng trong bộ spec trước khi biến chúng thành tasks.

## Đầu vào
- FD index và route specs.
- Source routes/API/models và tests hiện tại.
- Constraints của người dùng và kết quả `fd-to-route-spec`.

## Checklist review
1. **Coverage FD:** Mỗi yêu cầu có spec criterion; mỗi criterion có nguồn traceable.
2. **Route boundaries:** Route rõ ràng; shared behavior đặt tại shared spec; không duplicate mâu thuẫn.
3. **State machine:** Default, loading, empty, success, error, retry, cancel, stale/conflict được định nghĩa.
4. **Data contract:** Required/optional fields, IDs, formats, null-vs-empty-vs-zero, legacy records, sort/filter/pagination.
5. **Persistence:** Khi nào ghi, response/error, revision/conflict, refresh/reload behavior, multi-tab semantics.
6. **Authorization/security:** Role matrix, server-side authorization, public/private projection, PII/password/secret handling, CSRF/origin nếu mutation.
7. **Side effects:** Uploads, emails, orders, account updates, soft/hard deletion, idempotency, audit.
8. **Compatibility:** Existing user storefront, old data, sessions, URLs, migrations and rollback.
9. **UX:** Labels, field order, table/modal behavior, keyboard/accessibility, responsive layout, confirmation for destructive actions.
10. **Testability:** AC có input/trigger/observable outcome và xác định unit/integration/browser level.

## Quy trình
- Dùng `superpowers:receiving-code-review` mindset: review bằng evidence, phân loại Blocker/Major/Minor.
- Truy ngược source để xác nhận current behavior, tránh nhận định dựa vào mock đơn thuần.
- Ghi finding kèm vị trí spec, rủi ro và sửa đổi cụ thể.
- Sửa spec trực tiếp nếu quyền chỉnh tài liệu đã nằm trong task; nếu không, tạo review findings cụ thể.
- Chạy lại checklist sau khi sửa.

## Đầu ra
`spec-review.md` hoặc review checklist trong initiative: finding, severity, evidence, resolution, status. Kết luận `PASS` chỉ khi không còn Blocker/Major chưa giải quyết; Minor phải được ghi nhận.

## Không làm
Không viết implementation plan trước khi các điểm blocking về semantics, quyền hoặc dữ liệu được làm rõ. Không yêu cầu người dùng trả lời điều đã ủy quyền; ghi assumption và rủi ro.
