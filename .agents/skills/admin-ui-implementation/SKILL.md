---
name: admin-ui-implementation
description: Xây dựng hoặc cập nhật giao diện admin theo route spec, giữ khả năng sử dụng, responsive, accessible và không phá storefront.
---

# Skill: Admin UI Implementation

## Mục tiêu
Chuyển acceptance criteria của route thành UI có trạng thái hoàn chỉnh và tích hợp đúng API, với regression bảo vệ giao diện hiện tại.

## Đầu vào
Route spec, design reference/mock, API contract, shared design tokens/components, current screenshot/DOM và browser test setup.

## Quy trình
1. Đọc `superpowers:using-superpowers`, `superpowers:test-driven-development`; nếu skill taste frontend/design được cung cấp trong môi trường thì áp dụng như hướng dẫn visual, không override user constraints.
2. Đọc source Next.js version docs và repository conventions liên quan trước khi dùng API/framework.
3. Lập checklist UI states: initial, loading, empty, populated, validation, submitting, success, server failure, conflict/stale, disabled/permission denied.
4. Tạo/điều chỉnh UI theo route spec, dùng components hiện có và giữ visual language. Không chỉnh storefront ngoài scope. Tránh giant component/state coupling khi có thể tách route component/form/table.
5. Forms: controlled values, labels, field validation, null/empty/zero semantics, prevent double submit, preserve draft on recoverable errors, accessible focus/error summary.
6. Tables: header aligned với cells, sensible column sizing, loading overlay/disabled action, readable mobile strategy, confirmation cho destructive changes.
7. Media: stable persistent references, not array index; fallback on missing/archived assets and upload errors.
8. Wire API with explicit loading/error/success state and refresh strategy. Server remains source of authorization and validation.
9. Tests: component/form unit tests where isolated, API integration for save semantics, Playwright workflow for route and responsive regressions. Test no data loss after reload in local/test DB fixture.
10. Capture/review desktop and mobile screenshots; run accessibility checks available in repo.

## Definition of done
All route AC pass; keyboard labels/focus work; loading prevents duplicate mutation; empty/error states actionable; desktop/mobile match design intent; existing user site smoke shows no unintended visual/behavior changes.
