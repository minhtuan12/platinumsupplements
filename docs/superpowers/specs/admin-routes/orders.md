# FD 3. Đơn hàng

**Route:** `/admin/orders`

Giữ bảng đơn, tìm kiếm và cập nhật trạng thái hiện tại. Snapshot đơn gồm sản phẩm, size, flavor, nhóm thuộc tính và giá đã chốt; server kiểm tra lại giá.

Mục tiêu: không thay đổi đơn cũ, đơn mới chứa lựa chọn thuộc tính và mã khuyến mãi hợp lệ.

Nghiệm thu: trạng thái cập nhật sau reload; override 0 và mã có phạm vi rỗng tính đúng; báo cáo khuyến mãi bỏ đơn Hoàn tiền.
