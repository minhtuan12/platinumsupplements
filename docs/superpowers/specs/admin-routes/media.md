# FD 9. Thư viện ảnh

**Route:** `/admin/media`

## FD-02 Thư viện ảnh tập trung
Record `{id,number,url,name,createdAt,archivedAt?}`. Number toàn cục tăng đơn điệu, không dùng index mảng như mock. #1/#2 ổn định qua lọc/sắp xếp/xóa mềm/tải lại và không tái sử dụng số. Nhiều sản phẩm/option dùng cùng imageId. Upload nhiều ảnh hoặc URL https, thumbnail, tên, số và lỗi từng ảnh. Chọn nhiều ảnh cho sản phẩm, đặt ảnh chính, bỏ liên kết không xóa asset. Chặn xóa asset đang dùng; lưu trữ mềm. Backfill URL legacy không trùng URL, idempotent, giữ thứ tự ảnh cũ. Các selector flavor/size/attribute/override chọn cùng thư viện bằng thumbnail + #number.

Bố cục: grid thumbnail + số cố định; picker dùng chung có preview.

Mục tiêu: mọi ảnh dùng tham chiếu ổn định trên nhiều sản phẩm/option.

Nghiệm thu: Upload 3 ảnh; #2 dùng cho hai sản phẩm và Màu đỏ; bỏ #1/sắp xếp/tải lại vẫn đúng #2.
