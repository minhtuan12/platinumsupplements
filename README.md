# Platinum Supplements — Next.js

Next.js App Router migration of the supplied HTML. The original DOM, CSS, responsive layouts, transitions, product variants, cart, checkout, chatbot, and administration screens are retained. Existing imperative UI handlers run as a local browser script; this is not an iframe or an HTML redirect.

## Run

```sh
npm ci
npm run build
npm start
```

Production uses a connected **private Vercel Blob** store. Set `ADMIN_PASSWORD_HASH` (scrypt salt:hash) and `SESSION_SECRET` as sensitive server environment variables. No `NEXT_PUBLIC_` secrets. Local development can use `LOCAL_DATA_DIR` pointing to a private scratch directory.

## Admin

Use **Đăng nhập** in the header and the original owner credentials provided separately in the chat. The server verifies passwords and issues an HttpOnly, SameSite session cookie (Secure on Vercel). Owner/admin/staff permissions are checked again for API reads and writes.

The owner can click **Đổi mật khẩu** at the top of the administration panel. A successful change invalidates previous sessions and the old password for every channel. The owner can set a staff/member password in the member editor; existing staff accounts without a password cannot log in until a password is assigned.

## Data separation

- `content/storefront.html` contains only the public storefront snapshot.
- `public/storefront.js` contains presentation and API calls, never the owner password.
- The original private records are not included in this source package. They are imported once into private Blob storage through the authenticated owner-only `/api/admin/import` endpoint. Subsequent changes use the protected admin API.
- `lib/state.js` is marked `server-only`; public responses omit orders, messages, customer records, password hashes, audit details, and purchase costs.
- New orders, messages, account hashes and admin changes are persisted in private Blob storage. Personal team contacts and addresses are masked for anonymous visitors. Payment instructions are available only to authenticated shoppers; full original values remain in the protected administration area.
- Only the cart is retained in browser localStorage. Exported storefront HTML excludes private records.

## Verification

The original and migrated public layout were compared at 1440px and 390px. Main section bounding boxes matched. Tested category filters, variants, cart quantity and persistence, checkout display, all eight admin tabs, server login, session persistence, password changes, old-session invalidation, unauthenticated/unauthorized API access, cross-origin writes, and server-calculated order totals.

External images/fonts, exchange-rate service, email service and payment links retain their original dependencies. The original credit-card fields are a display-only interface, not a card processing integration. Automated tests do not send customer emails or execute payments.

## Cấu hình riêng tư

Thiết lập các biến môi trường trong Vercel, không commit giá trị vào GitHub: `OWNER_EMAIL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (hoặc `SUPABASE_SERVICE_ROLE_KEY`), `SESSION_SECRET`, `CLOUDINARY_URL`. Đặt email chủ sở hữu trong `OWNER_EMAIL`.
