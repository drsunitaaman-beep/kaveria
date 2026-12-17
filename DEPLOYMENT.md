# Deploying KAVERIA

Checklist for putting KAVERIA online. **Nothing is deployed automatically** - the owner decides when and where.

## Option A - Vercel (recommended for beginners, free tier)

Vercel is made by the creators of Next.js, so the app deploys with almost no configuration.

1. **Create an account** at [vercel.com](https://vercel.com) (sign in with GitHub - free "Hobby" plan).
2. In the dashboard: **Add New → Project → Import Git Repository** and choose `drsunitaaman-beep/kaveria`.
3. Framework preset is detected automatically (Next.js). Do **not** change the build settings.
4. Open **Environment Variables** and add the production values:
   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | your Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the publishable key |
   | `SUPABASE_SERVICE_ROLE_KEY` | the secret key (server only) |
   | `NEXT_PUBLIC_APP_URL` | your production URL, e.g. `https://kaveria.vercel.app` |
   | Optional: `RESEND_API_KEY`, `EMAIL_FROM`, `CONTACT_INBOX`, `AI_*`, `PAYMENT_*` | when those integrations are configured |
5. Click **Deploy**. You get a URL like `https://kaveria.vercel.app`.
6. **Update Supabase auth settings** (important, or login redirects break):
   - Supabase dashboard → Authentication → URL Configuration
   - Site URL: your production URL
   - Redirect URLs: add `https://your-app.vercel.app/auth/callback` and `/auth/confirm`
7. Update `NEXT_PUBLIC_APP_URL` in Vercel to the final URL and redeploy.

### Custom domain (optional, paid)
Buy a domain (e.g. from Namecheap/GoDaddy), add it in Vercel → Settings → Domains, and update `NEXT_PUBLIC_APP_URL` + Supabase redirect URLs. HTTPS is automatic.

## Option B - Self-hosted / other platforms
Any Node host that supports Next.js works (Railway, Render, Fly.io, a VPS). Requirements: Node 20+, the environment variables above, HTTPS, and outbound access to Supabase.

## Before going live
- [ ] Owner's approval to publish
- [ ] All environment variables set in the host (never in the repo)
- [ ] Supabase redirect URLs updated
- [ ] Email provider verified (SPF/DKIM/DMARC) if email features are wanted
- [ ] Payment gateway configured before collecting any money
- [ ] Legal drafts reviewed by a qualified Indian lawyer
- [ ] `pnpm build` passes locally (it does)
- [ ] `node scripts/verify-security.mjs` passes against the production Supabase project
- [ ] Backups enabled and a restore tested (BACKUP_AND_RECOVERY.md)

## After deploying
- Test login, business creation and billing on the live URL.
- Keep the `.env.local` values out of any screenshot or public post.
- Rotate the Supabase secret key if it is ever exposed (Supabase → Settings → API keys).
