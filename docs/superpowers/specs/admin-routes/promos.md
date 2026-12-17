# FD 5. Khuyến mãi

**Route:** `/admin/promos`

## FD-06 Khuyến mãi — đủ mục 5 mock
Form: type shop/seller; code trim uppercase bắt buộc duy nhất; discountPercent 0–90 mặc định 10; discountAmount không âm mặc định 0, step 1000; ownerName bắt buộc; checkbox sản phẩm mặc định chọn tất cả sản phẩm hiện có. Hai nhóm Shop công khai và Member/Seller ẩn. Card: mã, lợi ích, loại, chủ mã, số đơn, doanh số, bật/tắt, xóa mềm, sửa checkbox phạm vi trực tiếp. Có trạng thái rỗng.
Phạm vi rỗng nghĩa không sản phẩm đủ điều kiện. % >0 ưu tiên, nếu không giảm tiền; giới hạn mức giảm bằng subtotal dòng đủ điều kiện. Seller không xuất hiện danh sách công khai nhưng nhập mã vẫn kiểm tra/apply server. Đối soát promoCode không phân biệt hoa thường, bỏ đơn Hoàn tiền, cộng total cuối đơn. Giữ báo cáo lịch sử sau xóa mềm; lưu snapshot mã/chủ mã đơn mới. Type legacy thiếu mặc định shop. Không yêu cầu expiry/usage limit ngoài mock.

Phạm vi promo là thay đổi có chủ đích: API cũ coi [] là mọi sản phẩm; bản nâng cấp coi [] là không sản phẩm. Dữ liệu thiếu field scope được backfill thành danh sách ID sản phẩm hiện có, explicit [] giữ rỗng. Ghi rõ thay đổi trong migration report, không âm thầm đổi dữ liệu khác. Test server order với 0 override và cả missing scope/[] là bắt buộc.

Bố cục: form trên, hai nhóm card bên dưới; mỗi card có thống kê và checkbox sản phẩm; mobile xếp dọc.

Mục tiêu: quản lý mã shop/seller và đối soát đúng mà không thay đổi lịch sử đơn.

Nghiệm thu: Shop/seller tạo, scope sửa, toggle, xóa mềm; seller ẩn; 2 đơn thường + 1 hoàn tiền chỉ đối soát 2 đơn.
