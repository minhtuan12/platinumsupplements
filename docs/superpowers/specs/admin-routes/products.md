# FD 2. Sản phẩm

**Route:** `/admin/products`

## FD-03 Sản phẩm
Giữ tên, brand, mô tả, rating, badge, category, active và xóa mềm/khôi phục. Đủ mock: gallery nhiều ảnh upload/URL; flavor gồm tên và ảnh; size gồm trọng lượng/tên, sellingPrice, costPrice, ảnh; mỗi size có override giá và ảnh theo flavor. Thêm/sửa/xóa dòng; ít nhất một size và flavor trong cấu trúc legacy. Giá hữu hạn không âm; override 0 hợp lệ, rỗng kế thừa. Không mất ID, variant, flavor, override hay metadata khi sửa trường khác.
Thêm nhóm thuộc tính tự đặt tên, không hardcode: `attributeGroups:[{id,name,values:[{id,name,imageId}]}]`. Ví dụ Màu sắc gồm Đỏ/Đen và ảnh tham chiếu. Thêm/sửa/gỡ nhóm/giá trị; tên trim bắt buộc, duy nhất không phân biệt hoa thường trong phạm vi. Không tự sinh toàn bộ tích Descartes. Giữ flavors/variants/flavorPrices/flavorImages và URL legacy; thêm imageId tùy chọn để tương thích.
Storefront giữ lựa chọn size/flavor cũ; nhóm mới thêm selector khi có dữ liệu. Cart key và order snapshot giữ nhóm/giá trị được chọn. Giá: override size×flavor rồi giá size; ảnh: override, thuộc tính chọn theo thứ tự nhóm, flavor, size, ảnh chính. Giá nhập chỉ admin/owner, strip đệ quy cả nested override khỏi public payload.

Product modal chia khối thông tin chung → gallery → hương vị → size/giá/override → thuộc tính tùy chỉnh; hai cột desktop, một cột mobile, footer Hủy/Lưu. Không đổi bảng sản phẩm ngoài bổ sung thông tin cần thiết. Gallery dạng grid thumbnail + số cố định, picker dùng chung với preview. Danh mục bảng tên/trạng thái/số sản phẩm/thao tác, form thêm/sửa nhỏ. Member bảng identity/vai trò/liên hệ/khu vực/điểm/thao tác; modal chỉnh sáu trường và giữ phần cấp mật khẩu riêng. Promo form trên, hai nhóm card bên dưới, mỗi card có thống kê và checkbox sản phẩm; mobile xếp dọc.
Variant thực tế dùng `flavorPrices: {[flavorId]: number}` và `flavorImages: {[flavorId]: url}`, không phải một object flavorOverrides. Thêm `flavorImageIds` cho tham chiếu asset nếu cần, không bỏ map legacy. Ô giá rỗng xóa khóa override; 0 lưu đúng 0. API orders phải dùng kiểm tra null/undefined thay cho `||` để giá 0 không bị fallback.

Mục tiêu: editor giữ mọi variant, flavor, metadata và ảnh sau sửa/tải lại; khách chọn đúng giá/ảnh.

Nghiệm thu: Hai size × hai vị, override 0/rỗng lưu và tải đúng; sửa tên không mất size; khách chọn đúng ảnh/giá và order snapshot.
Tạo nhóm tùy ý ngoài Màu sắc; sửa/gỡ giá trị không lỗi tham chiếu.
