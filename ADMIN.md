# Admin Access

## Admin Login Credentials

**URL:** http://localhost:3000/admin/login

Two named admin logins are configured via `.env.local` (see `ADMIN_USER_1`/`ADMIN_USER_1_HASH` and
`ADMIN_USER_2`/`ADMIN_USER_2_HASH`):

- `pramila`
- `sharath`

Passwords are not stored in this repository; ask the site owner.

Login sets a secure, httpOnly session cookie (8 hour expiry) that `middleware.ts` checks on every
`/admin/*` page and every admin-only API route (product create/edit/delete, order management,
bulk import, coupons, etc.). Customer-facing reads (browsing products) and the checkout/order-creation
flow remain public — they don't require login.

## How to Change or Add Admin Passwords

Passwords are stored as bcrypt hashes in `.env.local`, never in plain text or in code. The hash is
base64-encoded before being stored (bcrypt hashes contain `$` characters, which Next.js's env loader
otherwise misinterprets as variable references and silently corrupts). To change a password, generate
a new hash and base64-encode it in one step:

```bash
node -e "console.log(Buffer.from(require('bcryptjs').hashSync('your_new_password', 10)).toString('base64'))"
```

Then replace the corresponding `ADMIN_USER_N_HASH_B64` value in `.env.local` with the output.

Changing `AUTH_SECRET` invalidates all existing sessions (forces everyone to log in again) — do this
if you ever suspect a session token has leaked.

## Quick Start

1. **Access Admin Panel:**
   - Go to http://localhost:3000/admin/login
   - Log in with one of the two admin accounts above

2. **Upload Products:**
   - Use [Manage Products](http://localhost:3000/admin/manage) for direct image upload (images go to Cloudinary), or
   - Use the bulk Excel/CSV import on the main Admin page for many products at once

3. **Customer Features:**
   - Browse products: http://localhost:3000/collections/all
   - Add to cart
   - Checkout with online payment (Razorpay) or COD
   - WhatsApp ordering available

## Environment Variables

See `.env.local` for the full list (MongoDB, Razorpay, admin auth, Cloudinary, Gmail, WhatsApp Cloud API).
Each section there has inline setup notes for where to get the values.

## New admin screens

- **Sale Offers** (`/admin/offers`) – timed sales that switch on/off automatically; tick "Announce on WhatsApp" to message opted-in customers.
- **Reviews** (`/admin/reviews`) – approve/hide/delete customer reviews. Verified buyers' reviews go live automatically.
- **WhatsApp** (`/admin/whatsapp`) – which message templates are active, message log, and "Run follow-ups now".
- **Orders** – enter courier + tracking number before clicking *shipped*; the customer gets a WhatsApp update.

## WhatsApp product agent

Send photos with a caption to the business WhatsApp number from an admin phone, e.g.
`Linen saree, green with gold border, ₹1499, mrp 1999, 5 pcs` – the saree goes live immediately and the
agent replies with the link. Send `HELP` for all commands (offers, price/stock changes, hide/show).

Setup steps for templates, webhook and the daily follow-up job: see `WHATSAPP_TEMPLATES.md`.
