# FD quản trị Platinum Supplements

Ngày 2026-12-17. Người dùng cho phép chọn mặc định hợp lý, triển khai không hỏi lại.

## Mục tiêu và căn cứ
Giữ giao diện, tính năng, responsive và chuyển động hiện có. Sidebar đánh số liên tục, không icon. Nâng cấp quản trị thay vì thiết kế lại storefront.
Đối chiếu mock: editor sản phẩm 4937–5280, member 4431–4464 và 5310–5360, promotions mục 5 tại 4612–4690, card 4871–4930, handlers 5668–5725. Next.js hiện tại: `app/admin/AdminDashboard.js`, `lib/state.js`, `app/api/admin/[section]/route.js`, `app/storefront-scripts.js`.
Khoảng trống: product editor ghi mảng chỉ variant đầu tiên (nguy cơ mất size); category text tự do; upload một ảnh; thiếu flavor/size/override. Member tạo phone rỗng và points 0, thiếu sửa hồ sơ đầy đủ. Promo chỉ có bật/tắt.

## FD-01 Điều hướng và quyền
Giữ route hiện có; thêm Danh mục và Thư viện ảnh. Owner toàn quyền; admin quản lý catalog/member/promo, không payment settings; staff giữ quyền hỗ trợ hiện tại. Kiểm tra quyền phía server. Giữ bảo vệ owner, mật khẩu và trạng thái tài khoản.

## FD-02 Thư viện ảnh tập trung
Record `{id,number,url,name,createdAt,archivedAt?}`. Number toàn cục tăng đơn điệu, không dùng index mảng như mock. #1/#2 ổn định qua lọc/sắp xếp/xóa mềm/tải lại và không tái sử dụng số. Nhiều sản phẩm/option dùng cùng imageId. Upload nhiều ảnh hoặc URL https, thumbnail, tên, số và lỗi từng ảnh. Chọn nhiều ảnh cho sản phẩm, đặt ảnh chính, bỏ liên kết không xóa asset. Chặn xóa asset đang dùng; lưu trữ mềm. Backfill URL legacy không trùng URL, idempotent, giữ thứ tự ảnh cũ. Các selector flavor/size/attribute/override chọn cùng thư viện bằng thumbnail + #number.

## FD-03 Sản phẩm
Giữ tên, brand, mô tả, rating, badge, category, active và xóa mềm/khôi phục. Đủ mock: gallery nhiều ảnh upload/URL; flavor gồm tên và ảnh; size gồm trọng lượng/tên, sellingPrice, costPrice, ảnh; mỗi size có override giá và ảnh theo flavor. Thêm/sửa/xóa dòng; ít nhất một size và flavor trong cấu trúc legacy. Giá hữu hạn không âm; override 0 hợp lệ, rỗng kế thừa. Không mất ID, variant, flavor, override hay metadata khi sửa trường khác.
Thêm nhóm thuộc tính tự đặt tên, không hardcode: `attributeGroups:[{id,name,values:[{id,name,imageId}]}]`. Ví dụ Màu sắc gồm Đỏ/Đen và ảnh tham chiếu. Thêm/sửa/gỡ nhóm/giá trị; tên trim bắt buộc, duy nhất không phân biệt hoa thường trong phạm vi. Không tự sinh toàn bộ tích Descartes. Giữ flavors/variants/flavorPrices/flavorImages và URL legacy; thêm imageId tùy chọn để tương thích.
Storefront giữ lựa chọn size/flavor cũ; nhóm mới thêm selector khi có dữ liệu. Cart key và order snapshot giữ nhóm/giá trị được chọn. Giá: override size×flavor rồi giá size; ảnh: override, thuộc tính chọn theo thứ tự nhóm, flavor, size, ảnh chính. Giá nhập chỉ admin/owner, strip đệ quy cả nested override khỏi public payload.

## FD-04 Danh mục
Trang quản lý record `{id,name,active}` thêm/sửa/ẩn; selector thay text tự do ở create/edit product. Backfill từ category legacy duy nhất, bổ sung categoryId và giữ text cũ. Đổi tên cập nhật nhãn; ẩn không phá sản phẩm đang liên kết. Chặn xóa danh mục đang dùng. Trim bắt buộc, chặn tên trùng không phân biệt hoa thường.

## FD-05 Thành viên
Create/edit đủ tên, email, điện thoại bắt buộc; vai trò; thành phố/khu vực tùy chọn; ranking nguyên 0–1200, mặc định 500. Mock mặc định Hải Phòng: dùng danh sách khu vực mock, giữ giá trị legacy ngoài danh sách. Roles khách hàng/thành viên thường/quản trị viên; owner được bảo vệ không sửa email/role, không xóa. Email chuẩn hóa duy nhất. Không lấy điện thoại owner làm mặc định người khác. Giữ specialty/avatar/metadata và chức năng password/reset/active hiện tại; không trả password/hash. Email tài khoản đã tạo được giữ cố định; form cho biết rõ hạn chế này. Quyết định triển khai: tránh cập nhật email không nguyên tử giữa config và bảng xác thực; chưa hỗ trợ chuyển email tài khoản.

## FD-06 Khuyến mãi — đủ mục 5 mock
Form: type shop/seller; code trim uppercase bắt buộc duy nhất; discountPercent 0–90 mặc định 10; discountAmount không âm mặc định 0, step 1000; ownerName bắt buộc; checkbox sản phẩm mặc định chọn tất cả sản phẩm hiện có. Hai nhóm Shop công khai và Member/Seller ẩn. Card: mã, lợi ích, loại, chủ mã, số đơn, doanh số, bật/tắt, xóa mềm, sửa checkbox phạm vi trực tiếp. Có trạng thái rỗng.
Phạm vi rỗng nghĩa không sản phẩm đủ điều kiện. % >0 ưu tiên, nếu không giảm tiền; giới hạn mức giảm bằng subtotal dòng đủ điều kiện. Seller không xuất hiện danh sách công khai nhưng nhập mã vẫn kiểm tra/apply server. Đối soát promoCode không phân biệt hoa thường, bỏ đơn Hoàn tiền, cộng total cuối đơn. Giữ báo cáo lịch sử sau xóa mềm; lưu snapshot mã/chủ mã đơn mới. Type legacy thiếu mặc định shop. Không yêu cầu expiry/usage limit ngoài mock.

## FD-07 Lưu trữ an toàn
Tiếp tục adapter Supabase và ETag/revision; chỉ thêm media/categories/trường tùy chọn. Không DROP/TRUNCATE/reset seed hay xóa record thật. Snapshot trước migration thật; backfill chỉ bổ sung trường thiếu, giữ ID/URL/order/member/unknown metadata. Chạy hai lần không nhân bản. 409 giữ draft và báo tải lại; upload lỗi giữ form. Không copy credential attachments vào docs/repo. Public projection strip costPrice đệ quy và private member/account fields.

## Nghiệm thu
1. Desktop/mobile giữ storefront, animation, giỏ, đăng nhập, đặt hàng; sidebar số + chữ.
2. Upload 3 ảnh; #2 dùng cho hai sản phẩm và Màu đỏ; bỏ #1/sắp xếp/tải lại vẫn đúng #2.
3. Hai size × hai vị, override 0/rỗng lưu và tải đúng; sửa tên không mất size; khách chọn đúng ảnh/giá và order snapshot.
4. Tạo nhóm tùy ý ngoài Màu sắc; sửa/gỡ giá trị không lỗi tham chiếu.
5. Danh mục create/rename/hide và selector không phá sản phẩm cũ.
6. Member đủ sáu trường; email trùng/points ngoài biên/owner tampering bị chặn; reset/quyền giữ nguyên.
7. Shop/seller tạo, scope sửa, toggle, xóa mềm; seller ẩn; 2 đơn thường + 1 hoàn tiền chỉ đối soát 2 đơn.
8. Backfill hai lần không đổi record cũ; revision cũ 409; public không giá nhập/hash.

## Bố cục UI đề xuất và quyết định tương thích
Sidebar: 1. Tổng quan; 2. Sản phẩm; 3. Đơn hàng; 4. Thành viên; 5. Khuyến mãi; 6. Hộp thư; 7. Thanh toán; 8. Danh mục; 9. Thư viện ảnh. Giữ số cố định khi mục bị ẩn theo quyền. Giữ panel, font, spacing, màu và table responsive hiện tại.
Product modal chia khối thông tin chung → gallery → hương vị → size/giá/override → thuộc tính tùy chỉnh; hai cột desktop, một cột mobile, footer Hủy/Lưu. Không đổi bảng sản phẩm ngoài bổ sung thông tin cần thiết. Gallery dạng grid thumbnail + số cố định, picker dùng chung với preview. Danh mục bảng tên/trạng thái/số sản phẩm/thao tác, form thêm/sửa nhỏ. Member bảng identity/vai trò/liên hệ/khu vực/điểm/thao tác; modal chỉnh sáu trường và giữ phần cấp mật khẩu riêng. Promo form trên, hai nhóm card bên dưới, mỗi card có thống kê và checkbox sản phẩm; mobile xếp dọc.
Variant thực tế dùng `flavorPrices: {[flavorId]: number}` và `flavorImages: {[flavorId]: url}`, không phải một object flavorOverrides. Thêm `flavorImageIds` cho tham chiếu asset nếu cần, không bỏ map legacy. Ô giá rỗng xóa khóa override; 0 lưu đúng 0. API orders phải dùng kiểm tra null/undefined thay cho `||` để giá 0 không bị fallback.
Phạm vi promo là thay đổi có chủ đích: API cũ coi [] là mọi sản phẩm; bản nâng cấp coi [] là không sản phẩm. Dữ liệu thiếu field scope được backfill thành danh sách ID sản phẩm hiện có, explicit [] giữ rỗng. Ghi rõ thay đổi trong migration report, không âm thầm đổi dữ liệu khác. Test server order với 0 override và cả missing scope/[] là bắt buộc.

### Danh sách khu vực đúng mock
Có lựa chọn rỗng “Không chọn”; danh sách sau là dữ liệu tương thích mock, không tuyên bố danh giới hành chính hiện hành.
Hà Nội, TP. Hồ Chí Minh, Hải Phòng, Đà Nẵng, Cần Thơ, Huế, An Khê, Ayun Pa, Bà Rịa, Bạc Liêu, Bảo Lộc, Bắc Giang, Bắc Kạn, Bắc Ninh, Bến Cát, Bến Tre, Biên Hòa, Bỉm Sơn, Buôn Ma Thuột, Cà Mau, Cam Ranh, Cao Bằng, Cao Lãnh, Cẩm Phả, Châu Đốc, Chí Linh, Dĩ An, Duy Tiên, Đà Lạt, Điện Biên Phủ, Đông Hà, Đông Hòa, Đồng Hới, Đông Triều, Đồng Xoài, Gia Nghĩa, Gò Công, Hà Giang, Hạ Long, Hà Tiên, Hà Tĩnh, Hải Dương, Hòa Bình, Hoa Lư, Hội An, Hồng Lĩnh, Hồng Ngự, Hưng Yên, Kon Tum, Kỳ Anh, Lai Châu, Lạng Sơn, Lào Cai, Long Khánh, Long Xuyên, Móng Cái, Mỹ Tho, Nam Định, Ngã Bảy, Nghi Sơn, Nha Trang, Ninh Hòa, Phan Rang – Tháp Chàm, Phan Thiết, Phổ Yên, Phú Mỹ, Phú Quốc, Phủ Lý, Phúc Yên, Pleiku, Quảng Ngãi, Quy Nhơn, Rạch Giá, Sa Đéc, Sầm Sơn, Sóc Trăng, Sông Công, Sơn La, Tam Điệp, Tam Kỳ, Tân An, Tân Uyên, Tây Ninh, Thái Bình, Thái Nguyên, Thanh Hóa, Thuận An, Thủ Dầu Một, Thủ Đức, Trà Vinh, Tuy Hòa, Tuyên Quang, Từ Sơn, Uông Bí, Vị Thanh, Việt Trì, Vinh, Vĩnh Long, Vĩnh Yên, Vũng Tàu, Yên Bái.
