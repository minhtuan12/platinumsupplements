---
name: unit-test-coverage
description: Thiết kế unit test matrix, instrument đúng source modules, đóng coverage gaps và enforce ngưỡng lines/functions/branches trên 95%.
---

# Skill: Unit Test Design & Coverage

## Mục tiêu
Đảm bảo logic thuần quan trọng có tests đầy đủ và coverage threshold được thực thi tự động. Coverage là tín hiệu phát hiện code chưa chạy, không thay thế việc review assertions hoặc integration/browser tests.

## Đầu vào
- Route specs/acceptance criteria và implementation plan.
- Source files thực sự được đưa vào unit coverage.
- Test runner, package manager, CI commands và yêu cầu threshold.

## Quy trình
1. Đọc `superpowers:test-driven-development`; map mỗi AC sang test case, source module và test layer.
2. Phân loại logic:
   - pure functions: unit test;
   - boundary adapters/database/auth/API: integration tests;
   - visual workflows/cross-route interactions: browser tests.
   Chỉ pure logic phù hợp mới tính vào unit coverage. Không cố unit-test framework glue bằng mock sâu để làm đẹp số.
3. Tạo coverage inventory trước khi thêm tests: source include/exclude, current lines/functions/branches, files untested, reason for exclusions.
4. Với mỗi function, test happy path, boundary values, invalid input, empty/missing/null, zero/false, duplicate, ordering, permission edge, error branches theo domain. Assert kết quả và side effects quan trọng; tránh test implementation details.
5. Chạy test hiện có làm baseline. Thêm test theo TDD: trước tiên test behavior cụ thể, sau đó xác nhận expected failure nếu đang implement behavior mới.
6. Chạy coverage report thường xuyên; đọc uncovered lines/branches trong source. Bổ sung tests cho behavior thực, không thay source chỉ để tăng con số.
7. Enforce thresholds trong script/CI cho lines, functions, branches riêng. Nếu yêu cầu “trên 95%”, ngưỡng phải là 96% hoặc chính sách tương đương; nếu yêu cầu “ít nhất 95%”, dùng 95%. Nêu rõ quy ước.
8. Nếu branch coverage thấp nhưng lines 100%, thêm cases để kích hoạt các mặt của điều kiện: true/false, optional present/missing, early returns, catch/error paths, fallback paths. Không xoá nhánh hợp lệ để nâng tỷ lệ.
9. Kiểm tra report sinh ra không chứa test files/framework dependencies nếu user đang hỏi source production coverage. Đảm bảo CI chạy đúng command.
10. Chạy test suite sạch lần cuối; báo chính xác từng metric và include scope.

## Đầu ra
- Test matrix AC → test name → layer.
- Runner command có ngưỡng fail cứng.
- Coverage report và danh sách exclusions với lý do.
- Kết luận rõ unit coverage đạt/chưa đạt; integration/browser coverage được báo riêng.

## Gate
- Không ghi “>95%” trừ khi mọi metric đã thống nhất (lines/functions/branches) thực sự vượt 95% trên scope được công bố.
- Nếu scope chỉ bao pure logic, không gọi đó là coverage toàn ứng dụng.
- Test assertions có thể bắt regression; test không phụ thuộc data thật hoặc secrets.
