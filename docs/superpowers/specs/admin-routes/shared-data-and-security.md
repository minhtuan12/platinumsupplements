# Quy tắc chung cho mọi route admin

## FD-07 Lưu trữ an toàn
Tiếp tục adapter Supabase và ETag/revision; chỉ thêm media/categories/trường tùy chọn. Không DROP/TRUNCATE/reset seed hay xóa record thật. Snapshot trước migration thật; backfill chỉ bổ sung trường thiếu, giữ ID/URL/order/member/unknown metadata. Chạy hai lần không nhân bản. 409 giữ draft và báo tải lại; upload lỗi giữ form. Không copy credential attachments vào docs/repo. Public projection strip costPrice đệ quy và private member/account fields.

## FD-01 Điều hướng và quyền
Giữ route hiện có; thêm Danh mục và Thư viện ảnh. Owner toàn quyền; admin quản lý catalog/member/promo, không payment settings; staff giữ quyền hỗ trợ hiện tại. Kiểm tra quyền phía server. Giữ bảo vệ owner, mật khẩu và trạng thái tài khoản.

Variant thực tế dùng `flavorPrices: {[flavorId]: number}` và `flavorImages: {[flavorId]: url}`, không phải một object flavorOverrides. Thêm `flavorImageIds` cho tham chiếu asset nếu cần, không bỏ map legacy. Ô giá rỗng xóa khóa override; 0 lưu đúng 0. API orders phải dùng kiểm tra null/undefined thay cho `||` để giá 0 không bị fallback.

Nghiệm thu chung:
## Nghiệm thu
1. Desktop/mobile giữ storefront, animation, giỏ, đăng nhập, đặt hàng; sidebar số + chữ.
2. Upload 3 ảnh; #2 dùng cho hai sản phẩm và Màu đỏ; bỏ #1/sắp xếp/tải lại vẫn đúng #2.
3. Hai size × hai vị, override 0/rỗng lưu và tải đúng; sửa tên không mất size; khách chọn đúng ảnh/giá và order snapshot.
4. Tạo nhóm tùy ý ngoài Màu sắc; sửa/gỡ giá trị không lỗi tham chiếu.
5. Danh mục create/rename/hide và selector không phá sản phẩm cũ.
6. Member đủ sáu trường; email trùng/points ngoài biên/owner tampering bị chặn; reset/quyền giữ nguyên.
7. Shop/seller tạo, scope sửa, toggle, xóa mềm; seller ẩn; 2 đơn thường + 1 hoàn tiền chỉ đối soát 2 đơn.
8. Backfill hai lần không đổi record cũ; revision cũ 409; public không giá nhập/hash.
