# LoveNote MVP
1. Create a Supabase project and run schema.sql in SQL Editor.
2. Copy .env.example to .env and fill in Supabase URL/service role key, Razorpay test credentials and your admin email. Never commit .env.
3. Install Node.js 20+; run npm install then npm start. Open http://localhost:3000. For deployment use a Node host (e.g. Railway), not static Pages alone.
4. Register, confirm email if required, log in, create a gift and test checkout. Enable automatic capture in Razorpay test settings. The admin page uses the configured email.

Prototype only. No live integration or browser tests performed. Birthday only; other templates are placeholders. Photo/video URLs only, no upload or music. Luxury has no additional custom design implementation. Before accepting real payments add webhook reconciliation (including abandoned checkout), rate limits, abuse controls, content moderation, privacy/retention controls, refund/support policies and end-to-end tests. Anyone with a paid gift link can view it. Preview embeds data in the URL fragment. Use only media you have permission to share. Hosting and fees are not guaranteed free.
