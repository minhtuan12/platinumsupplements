# Admin Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking. User authorized execution without additional questions.

**Goal:** Hoàn thiện quản trị theo mock và mở rộng ảnh/danh mục/thuộc tính mà giữ giao diện và dữ liệu.

**Architecture:** Mở rộng config hiện có theo kiểu additive, adapter tương thích dữ liệu cũ. Tách helper dữ liệu thuần khỏi dashboard; server kiểm tra quyền, tham chiếu và revision.

**Tech Stack:** Next.js App Router, React, Supabase adapter, Cloudinary upload hiện có, Node test runner và Playwright.

**Spec:** Chỉ mục `docs/superpowers/specs/2026-12-17-admin-functional-description.md`; FD theo route tại `docs/superpowers/specs/admin-routes/`.

## Global Constraints
- Không xóa dữ liệu có sẵn; không reset seed, DROP hay TRUNCATE.
- Sidebar đánh số, không icon; giữ storefront/chuyển động/tính năng.
- Không ghi credentials vào repo hoặc docs.
- ETag/revision bắt buộc; public loại costPrice đệ quy.

## Review Focus
- Legacy nhiều size không bị thu nhỏ khi sửa tên/giá.
- Ảnh dùng chung giữ nguyên number sau gỡ liên kết và backfill lặp.
- Override 0 khác rỗng; nhóm tùy ý không hardcode.
- Coupon phạm vi rỗng, hoàn tiền và seller ẩn đúng.
- Đổi email/member role và request revision cũ không gây truy cập sai hoặc mất dữ liệu.

### Task 1: Model additive và validation
Files: tạo `lib/catalog-model.js`, `tests/catalog-model.test.mjs`; sửa `lib/state.js`, `app/api/admin/[section]/route.js`.
Interfaces: `normalizeCatalog(config) -> config` thêm media/categories, `validateCatalog(config) -> errors[]`; không mutate input. Image `{id,number,url,name}`, category `{id,name,active}`, product thêm imageId/categoryId/attributeGroups như FD.
- [ ] Viết test backfill hai lần deepEqual, legacy hai variants giữ đủ, URL trùng một asset, number không đổi, costPrice nested không xuất public.
- [ ] Chạy `node --test tests/catalog-model.test.mjs`, xác nhận fail trước implementation.
- [ ] Implement helpers, đăng ký section media/categories, validate tham chiếu và quyền/revision; giữ unknown fields.
- [ ] Chạy test PASS; kiểm tra server từ chối staff và revision cũ. Commit riêng phần dữ liệu.

### Task 2: Media và danh mục
Files: sửa `app/admin/AdminDashboard.js`, `app/admin/admin.css`; tạo `app/admin/media/page.js`, `app/admin/categories/page.js`; sửa `app/api/admin/upload/route.js` nếu cần metadata.
Interfaces: dùng model Task 1; save section `{data,revision}` và trả `{data,revision}` hiện có.
- [ ] Viết regression browser: thêm ảnh #1/#2/#3, dùng #2 hai lần, bỏ #1 vẫn giữ #2; danh mục rename/hide giữ liên kết.
- [ ] Implement numbered sidebar, gallery upload nhiều/URL/picker, quản lý category và selector; lỗi upload từng ảnh, không mất draft.
- [ ] Chạy browser regression desktop/mobile; verify reload giữ ID/số. Commit riêng media/categories.

### Task 3: Editor sản phẩm đầy đủ
Files: sửa `app/admin/AdminDashboard.js`, `app/admin/admin.css`, `app/storefront-scripts.js`; thêm tests vào `tests/catalog-model.test.mjs`.
Interfaces: product giữ variants/flavors/flavorPrices/flavorImages, thêm attributeGroups theo FD; `resolveSelection(product,variantId,flavorId,attributes) -> {price,image}` trong helper để xác định fallback.
- [ ] Test 2 size × 2 vị; override 0 và rỗng; sửa tên giữ các ID/giá nhập; nhóm tùy ý Chất liệu và ảnh.
- [ ] Implement gallery/main image, flavor rows, size rows, giá bán/nhập, override; thêm/sửa/gỡ nhóm/giá trị và validation.
- [ ] Giữ logic chọn storefront; thêm lựa chọn attributes vào cart key/order snapshot và chọn ảnh; không thay layout cũ nếu product không có nhóm mới.
- [ ] Chạy tests và browser chọn tổ hợp, reload và cart; verify public nested costPrice bị loại. Commit riêng sản phẩm.

### Task 4: Thành viên
Files: sửa `app/admin/AdminDashboard.js`, `app/api/admin/[section]/route.js`, `lib/auth.js` nếu cần đồng bộ email.
Interfaces: member fields name/email/phone/role/region/points; giữ metadata và password flow.
- [ ] Kiểm tra tạo/sửa đủ sáu trường, points 0/1200 hợp lệ và -1/1201 sai, email case-insensitive trùng, owner tampering bị từ chối.
- [ ] Implement form create/edit với region list mock và points mặc định 500; server validate; đồng bộ account khi email đổi, giữ bảo vệ password/active.
- [ ] Browser reload xác nhận lưu đúng; HTTP kiểm tra quyền admin/staff/owner và không trả hash. Commit riêng thành viên.

### Task 5: Khuyến mãi đầy đủ
Files: sửa `app/admin/AdminDashboard.js`, `app/api/admin/[section]/route.js`, `lib/state.js`, `app/api/orders/route.js`, `app/storefront-scripts.js` khi cần; tạo `tests/promos.test.mjs` và helper `lib/promotions.js`.
Interfaces: `promotionStats(promo,orders) -> {count,revenue}`, `promotionDiscount(promo,items) -> number`; type legacy shop, percent ưu tiên amount, scope rỗng không giảm.
- [ ] Viết tests percent 0/90, amount clamp, mixed scope, empty scope, case-insensitive code và loại Hoàn tiền khỏi count/revenue.
- [ ] Chạy `node --test tests/promos.test.mjs`, xác nhận fail.
- [ ] Implement create form, hai nhóm, owner/stats, scope sửa trực tiếp, toggle/xóa mềm; server validation code duy nhất; seller không list công khai, kiểm tra mã server và order snapshot.
- [ ] Chạy tests PASS và browser tạo cả hai loại, scope/toggle/reload. Commit riêng khuyến mãi.

### Task 6: Kiểm chứng và bàn giao
Files: cập nhật tài liệu kiểm chứng `docs/superpowers/admin-verification.md`.
- [ ] Chạy `npm run build` và toàn bộ Node tests; ghi kết quả thực tế, không ghi pass giả.
- [ ] Playwright desktop/mobile: login, numbered sidebar, tất cả nghiệm thu FD, cart/order không gửi đơn thật nếu chưa cần; chụp screenshots.
- [ ] Diff trước/sau dataset fixture: IDs, số record, fields cũ giữ nguyên; quét secret và kiểm tra public payload.
- [ ] Báo rõ kiểm tra nào chưa chạy/live persistence chưa xác nhận. Commit tài liệu cùng fix cần thiết.

Bổ sung Task 1/5: backfill missing promo scope thành danh sách product IDs, giữ explicit [] không áp dụng; test riêng cả hai. Task 3/5 phải kiểm tra order endpoint nhận giá override 0, thay fallback `||` bằng kiểm tra null/undefined. Bố cục và sidebar cuối cùng lấy từ phần UI đề xuất trong FD.
