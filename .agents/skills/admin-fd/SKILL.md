---
name: platinum-admin-fd
description: Triển khai hoặc kiểm chứng FD quản trị Platinum Supplements bằng Superpowers, giữ giao diện và dữ liệu cũ.
---

# Platinum Admin FD

Đọc `docs/superpowers/specs/2026-12-17-admin-functional-description.md` và các FD từng route trong `docs/superpowers/specs/admin-routes/` và `docs/superpowers/plans/2026-12-17-admin-upgrade.md` trước sửa code. Áp dụng superpowers:using-superpowers và superpowers:executing-plans; khi lỗi dùng systematic-debugging, trước báo hoàn tất dùng verification-before-completion. Nếu cần sửa kế hoạch dùng writing-plans. Không tự yêu cầu xác nhận khi người dùng đã cho phép triển khai.

Triển khai từng task với kiểm tra regression liên quan. Không mở rộng thiết kế storefront. Không thay dữ liệu thật bằng seed. Migrations additive/idempotent, giữ unknown fields, IDs, nhiều variants, account và orders. Image number toàn cục ổn định, không dùng array index. Public projection strip costPrice đệ quy. Không copy secret từ source/mock/attachments vào tài liệu, commit hoặc output.

Đối chiếu từng nghiệm thu FD, ghi kết quả thật và giới hạn còn lại. Chỉ delegate nếu người dùng cho phép. Không coi build thành công là bằng chứng CRUD hoặc persistence đã chạy.
