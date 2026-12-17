# FD 8. Danh mục

**Route:** `/admin/categories`

## FD-04 Danh mục
Trang quản lý record `{id,name,active}` thêm/sửa/ẩn; selector thay text tự do ở create/edit product. Backfill từ category legacy duy nhất, bổ sung categoryId và giữ text cũ. Đổi tên cập nhật nhãn; ẩn không phá sản phẩm đang liên kết. Chặn xóa danh mục đang dùng. Trim bắt buộc, chặn tên trùng không phân biệt hoa thường.

Bố cục: bảng tên/trạng thái/số sản phẩm/thao tác, form thêm/sửa nhỏ.

Mục tiêu: danh mục quản lý tập trung và dùng trong editor.

Nghiệm thu: Danh mục create/rename/hide và selector không phá sản phẩm cũ.
