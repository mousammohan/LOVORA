# Lovora — Personalized digital gifts

This is the Lovora rebranded starter based on the uploaded Lovenote source project. The front-end branding has been changed to Lovora. The original gift-building and recipient experience is retained in this starter.

## Payments are not configured yet

Razorpay integration remains in the code, but you must configure Razorpay credentials and webhook secrets before real checkout can work. Do not accept real orders or advertise payments as enabled until payment verification is tested. For now, use the local preview/demo flows.

## Deployment overview

- Cloudflare Workers + static assets (configured in `wrangler.jsonc`)
- Supabase database and private storage
- Razorpay (future setup)

## Setup checklist

1. Create a Supabase project.
2. Run `schema.sql` and the migration files in the sequence documented in the original project setup notes, checking each migration against your project state.
3. Configure the Supabase URL and API keys in Cloudflare Worker secrets.
4. Configure Razorpay keys and webhook secret later, once you have an account.
5. Set your support contact in `public/js/common.js`.
6. Review and replace the privacy, terms, and refund policy text in `public/policies.html` before launch.
7. Test all gift-builder previews, media uploads, gift-link access, PIN locking, admin flows, and payment flows before production.

## Important

- The source archive did not include a LICENSE file. Make sure you have permission to reuse and modify the original code for your intended commercial use.
- This starter is not security-reviewed.
- Use only music and media that you have rights to use commercially.
- Do not commit `.env` files, secret keys, or private credentials.


## Lovora premium UI

The homepage loads `public/css/lovora-premium.css` as a visual override layer. This preserves the existing gift-builder and backend behavior while applying the Lovora cream, rose, editorial typography, rounded cards, and responsive styling. Razorpay remains configured separately and should not be enabled until credentials and webhook verification are available.


## Cloudflare migration foundation (in progress)

The target infrastructure is Cloudflare Workers + D1 + R2 + KV. This archive adds a D1 schema foundation and updated Wrangler bindings. **The existing worker.js still contains Supabase API/storage/auth calls and is not yet fully migrated. Do not deploy this as a production backend or delete your Supabase project until the Worker conversion and end-to-end tests are completed.**

### Cloudflare resources to create

- D1 database: `lovora-db` (binding `DB`)
- R2 buckets: `lovora-media` (binding `MEDIA`) and `lovora-music` (binding `MUSIC`)
- KV namespace: `lovora-sessions` (binding `SESSIONS`)
- Workers static assets: `public/` (binding `ASSETS`)
- Turnstile: optional, to add during security hardening
- Razorpay: add secrets only after account setup and webhook verification

Replace the placeholder D1 database ID and KV namespace ID in `wrangler.jsonc` with your Cloudflare resource IDs. The D1 schema is a starting migration and requires review before production.

### Migration status

- [x] Target Cloudflare bindings defined
- [x] D1 schema foundation added
- [x] Storage buckets and session KV bindings specified
- [ ] Rewrite worker data access from Supabase REST to D1
- [ ] Rewrite media/music storage operations from Supabase Storage to R2
- [ ] Replace Supabase authentication with Lovora/Cloudflare session auth
- [ ] Migrate admin authorization and rate limits
- [ ] Validate Razorpay checkout, webhook and payment recovery flows
- [ ] Remove Supabase dependencies/secrets from code and documentation
- [ ] End-to-end security and functionality testing
