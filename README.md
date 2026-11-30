# LoveNote — login-free gifts

Visitors never sign in. They build a gift, watch a free preview, pay ₹199 via Razorpay, and get a private link. Only the admin page uses a login.

## Upgrade steps
1. Back up GitHub and Supabase.
2. Supabase SQL Editor: on a brand-new project run `schema.sql` first. Then run `migration-v2.sql` (if not already run), then `migration-v3.sql`, then `migration-v4.sql` (song library, template settings, private `lovenote-music` bucket). Keep the `lovenote-media` bucket private.
3. Replace `public/`, `worker.js` in your repo with these. The old account-based files (`public/app.js`, `pricing.html`, `create.html`, `account.html`, `js/app.js`, `js/create.js`, `js/account.js`) have been removed; delete them from your repo too if still present.
4. Cloudflare variables stay the same: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, ADMIN_USER_ID. Keep the `payment.captured` webhook to `/api/webhook`.
5. Edit `SITE` at the top of `public/js/common.js` with your WhatsApp number and support email, and review `public/policies.html`.
6. Test with Razorpay test keys: preview, payment, link, midnight lock, "Find my link", expired link, admin login.

## Known limits
Anyone with a gift link can view it. Uploads are anonymous (10 MB, image type and content checked) so add Cloudflare Turnstile / rate limiting before heavy traffic, and clean up orphan photos from unpaid drafts. Birthday template only; other occasions are "coming soon". Not security-reviewed or browser-tested.

## Admin panel (`/admin`)
Sign in with the admin account (the one whose id is `ADMIN_USER_ID`).
- **Gifts**: revenue, search/filter, open a gift, change its song, extend by 30 days, expire now.
- **Songs**: upload MP3/M4A/OGG (15 MB) or paste an https link, assign to templates, hide/show in the buyer picker, replace the audio file, delete.
- **Templates**: turn a template on/off for new orders, set its price, pick the pre-selected song.

Buyers choose a song on the builder page (with a ▶ sample). It plays on the gift after the first tap, with a mute button, and pauses while the video plays. Hiding a song only removes it from the picker; deleting it silences it on existing gifts. Only use music you are licensed to use commercially.

## Gift flow (v5)
- **Builder (`/birthday`)**: 6 steps (basics, cake + song, balloons, memories with captions, letter, PIN) → "crafting" screen → full-screen preview → pay sheet → link. No new SQL is needed for this; cake, captions and PIN live in the gift payload.
- **Gift page**: cupid bow-and-arrow pull-and-release opening (drag the arrow back or tap the bow; the arrow bursts the heart, which drops, becomes a ball and floods pink into the reveal), heart-tree bloom, baking cake with wish and cut, balloons, polaroids on fairy lights, envelope with a typed letter, finale.
- **PIN lock**: the PIN is hashed (PBKDF2) and never stored in plain text. Until the PIN is right the server sends no gift content (`/api/unlock`). 5 wrong tries lock the gift for 10 minutes. The sender sees the PIN once, after payment.
- Deliberately not copied from the reference site: a fake "60% off" countdown and struck-through price. Add real coupons from admin if you want discounts.
