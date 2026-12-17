# Kiểm chứng nâng cấp admin

- Node tests: 9/9 pass; kiểm tra chuẩn hóa idempotent, giữ variants, tham chiếu ảnh, giá 0, phạm vi mã, quyền riêng tư, từ chối nhóm thuộc tính rỗng.
- Build Next.js: pass.
- Playwright MCP: initialize và browser_navigate thành công.
- Playwright browser smoke trên API fixture: sửa sản phẩm giữ hai sizes, gửi media cùng product; tạo thành viên với 500 điểm; tạo mã; tạo danh mục; screenshot mobile 390px. Đây là fixture trình duyệt, không phải bằng chứng ghi Supabase production.
- Không reset/xóa dữ liệu production hoặc thay bằng seed.
- Email tài khoản hiện hữu được giữ cố định; cần migration giao dịch riêng nếu muốn hỗ trợ đổi email.
- Config và bảng account vẫn là hai lần ghi riêng; đồng bộ account đối chiếu trạng thái thực để có thể thử lại sau lỗi.
