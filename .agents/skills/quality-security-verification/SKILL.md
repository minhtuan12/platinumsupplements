---
name: quality-security-verification
description: Chạy unit/integration/browser/build/security checks cuối, chứng minh acceptance criteria và báo coverage đúng phạm vi trước release.
---

# Skill: Quality, Security & Verification

## Quy trình
1. Đọc `superpowers:verification-before-completion`; kiểm tra plan/FD acceptance matrix, package scripts và trạng thái git.
2. Chạy test theo cấp độ: unit → integration/API → browser smoke → build. Dùng test database/fixture, không mutation production trong verification mặc định.
3. Coverage: tạo report từ runner thật, xác nhận modules được include/exclude và từng metric. Đảm bảo ngưỡng configured fail khi không đạt. Không dùng test count thay coverage.
4. Security checks: authorization server-side cho từng role, no secrets/PII in public payload, password hashes omitted, origin/CSRF and input validation, upload constraints, stale-write conflicts, rate limit where relevant.
5. Data integrity: migration dry-run/test clone, rerunnable backfill, stable IDs, record count/unknown fields preserved; destructive database commands prohibited absent explicit task approval.
6. Visual: route state checklist desktop/mobile; compare storefront regression screenshots when user requested preservation.
7. Review diff for accidental generated files, env, credentials, logs, data dumps. Secret scan never prints secret value; report file/line only with redaction.
8. Trace each AC to passing command/artifact or mark NOT VERIFIED with reason. Treat blocked tests as blocked, never pass.
9. Run `superpowers:requesting-code-review`, address findings; then repeat verification for affected area.

## Đầu ra
Verification report with timestamp/commit, exact commands/status, coverage metrics/scope, browser routes/viewports checked, security/data checks, known gaps, go/no-go. Do not claim deployment or live persistence based on local build.

## Gate
Release readiness requires all mandatory AC passing, no open Blocker/Critical review items, configured coverage thresholds met for claimed scope, secret scan clean and rollback path known. If a gate fails, report exact blocker and keep deployment step pending.
