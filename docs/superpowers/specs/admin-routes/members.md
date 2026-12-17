# FD 4. Thành viên

**Route:** `/admin/members`

## FD-05 Thành viên
Create/edit đủ tên, email, điện thoại bắt buộc; vai trò; thành phố/khu vực tùy chọn; ranking nguyên 0–1200, mặc định 500. Mock mặc định Hải Phòng: dùng danh sách khu vực mock, giữ giá trị legacy ngoài danh sách. Roles khách hàng/thành viên thường/quản trị viên; owner được bảo vệ không sửa email/role, không xóa. Email chuẩn hóa duy nhất. Không lấy điện thoại owner làm mặc định người khác. Giữ specialty/avatar/metadata và chức năng password/reset/active hiện tại; không trả password/hash. Email tài khoản đã tạo được giữ cố định; form cho biết rõ hạn chế này. Quyết định triển khai: tránh cập nhật email không nguyên tử giữa config và bảng xác thực; chưa hỗ trợ chuyển email tài khoản.

### Danh sách khu vực đúng mock
Có lựa chọn rỗng “Không chọn”; danh sách sau là dữ liệu tương thích mock, không tuyên bố danh giới hành chính hiện hành.
Hà Nội, TP. Hồ Chí Minh, Hải Phòng, Đà Nẵng, Cần Thơ, Huế, An Khê, Ayun Pa, Bà Rịa, Bạc Liêu, Bảo Lộc, Bắc Giang, Bắc Kạn, Bắc Ninh, Bến Cát, Bến Tre, Biên Hòa, Bỉm Sơn, Buôn Ma Thuột, Cà Mau, Cam Ranh, Cao Bằng, Cao Lãnh, Cẩm Phả, Châu Đốc, Chí Linh, Dĩ An, Duy Tiên, Đà Lạt, Điện Biên Phủ, Đông Hà, Đông Hòa, Đồng Hới, Đông Triều, Đồng Xoài, Gia Nghĩa, Gò Công, Hà Giang, Hạ Long, Hà Tiên, Hà Tĩnh, Hải Dương, Hòa Bình, Hoa Lư, Hội An, Hồng Lĩnh, Hồng Ngự, Hưng Yên, Kon Tum, Kỳ Anh, Lai Châu, Lạng Sơn, Lào Cai, Long Khánh, Long Xuyên, Móng Cái, Mỹ Tho, Nam Định, Ngã Bảy, Nghi Sơn, Nha Trang, Ninh Hòa, Phan Rang – Tháp Chàm, Phan Thiết, Phổ Yên, Phú Mỹ, Phú Quốc, Phủ Lý, Phúc Yên, Pleiku, Quảng Ngãi, Quy Nhơn, Rạch Giá, Sa Đéc, Sầm Sơn, Sóc Trăng, Sông Công, Sơn La, Tam Điệp, Tam Kỳ, Tân An, Tân Uyên, Tây Ninh, Thái Bình, Thái Nguyên, Thanh Hóa, Thuận An, Thủ Dầu Một, Thủ Đức, Trà Vinh, Tuy Hòa, Tuyên Quang, Từ Sơn, Uông Bí, Vị Thanh, Việt Trì, Vinh, Vĩnh Long, Vĩnh Yên, Vũng Tàu, Yên Bái.

Bố cục: Member bảng identity/vai trò/liên hệ/khu vực/điểm/thao tác; modal chỉnh sáu trường và giữ phần cấp mật khẩu riêng.

Mục tiêu: tạo/sửa hồ sơ đủ trường, giữ bảo vệ tài khoản và phiên.

Nghiệm thu: Member đủ sáu trường; email trùng/points ngoài biên/owner tampering bị chặn; reset/quyền giữ nguyên.
