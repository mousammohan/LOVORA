# Lovora Cloudflare migration status

This ZIP is a **migration foundation**, not a completed backend migration.

## Target bindings
- Workers: API/runtime
- D1 (`DB`): gift records, template config, song metadata, payment events, admin sessions
- R2 (`MEDIA`, `MUSIC`): media uploads and music files
- KV (`SESSIONS`): session/rate-limit/cache use, depending on final design
- Assets (`ASSETS`): static frontend
- Turnstile: optional anti-bot integration
- Razorpay: payment provider, later configured with secrets

## Not yet converted
`worker.js` currently uses Supabase REST, Supabase Auth, and Supabase Storage. Those calls must be replaced before the project can run fully on D1/R2/KV. Do not deploy for production or delete the existing backend yet.
