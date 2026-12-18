---
name: spec-to-plan
description: Chuyển route specs đã qua review thành implementation plan nhỏ, theo dependency, file, test-first tasks, migration và rollout.
---

# Skill: Spec → Implementation Plan

## Mục tiêu
Tạo kế hoạch thực thi có thể giao từng task, có kiểm thử trước thay đổi, thứ tự dependency và định nghĩa hoàn tất rõ ràng.

## Đầu vào
- FD index + route specs đã qua `spec-quality-gate`.
- Repository architecture, package scripts, test hiện có, schema và deployment workflow.
- Hạn chế không được thay đổi (data preservation, user-side UI, secrets, compatibility).

## Quy trình
1. Dùng `superpowers:writing-plans`; kiểm tra relevant framework docs và repository instructions trước khi chọn pattern.
2. Lập dependency graph: shared model/schema trước; API contracts trước UI wiring; migrations/compat adapters trước writes; route UI sau data contract; cross-route flows sau.
3. Chia task theo một outcome có thể review/commit, không chia chỉ theo file nếu dẫn tới trạng thái nửa hoạt động.
4. Mỗi task phải nêu:
   - mục tiêu và tiêu chí spec liên quan;
   - file tạo/sửa;
   - public interfaces/data contract;
   - test trước implementation và lệnh test;
   - implementation steps;
   - regression/integration/browser checks;
   - data/security/performance risk;
   - dependency và rollback.
5. Bắt buộc TDD cho logic nghiệp vụ và bug fixes: test đỏ tối thiểu, implement nhỏ nhất, test xanh, refactor; log evidence. UI/API có behavior phải có component/handler integration hoặc browser test phù hợp, không chỉ build.
6. Định nghĩa coverage scope và threshold. Nếu yêu cầu 95%, nêu riêng line/statement/function/branch và modules được đo; không tuyên bố toàn repo khi excludes UI/routes.
7. Bổ sung compatibility, data migration và rollback task; migrations phải additive/idempotent trừ khi có phê duyệt explicit.
8. Có final verification task, secret scan, data-safe smoke, accessibility/responsive smoke nếu UI.
9. Review theo `superpowers:requesting-code-review` và sửa plan trước khi triển khai.

## Đầu ra
`docs/superpowers/plans/<date>-<initiative>.md`, task checklist theo thứ tự, acceptance matrix, lệnh kiểm chứng, risk/rollback, deployment/monitoring checklist.

## Cổng hoàn tất
Mỗi AC trace được tới một hoặc nhiều task và test. Task độc lập đủ nhỏ để review. Không có bước “implement whole feature” thiếu hướng dẫn/test. Tất cả rủi ro dữ liệu và quyền có owner/task.
