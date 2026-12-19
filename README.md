# Resin Art By TAMAN — Luxury Handcrafted Resin Art E-Commerce

**Tagline:** *Every Creation Holds a Memory.*

A full-stack luxury e-commerce storefront and studio management platform for handcrafted epoxy resin art, personalised keepsakes, and wedding varmala preservation.

## Architecture & Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons, React Router
- **Backend & Database:** Supabase (PostgreSQL, Row Level Security, Realtime `postgres_changes`, Auth, Storage, Edge Functions)
- **Payments:** Razorpay (Server-side order creation & HMAC-SHA256 signature verification via Supabase Edge Functions)
- **Deployment:** Vercel (`vercel.json` SPA rewrites included)

## Local Development

```bash
npm install
npm run dev
```

Without `.env` keys configured, the storefront runs with **cross-tab Realtime Studio Sync** (`BroadcastChannel` + `localStorage`) with zero dummy orders, reviews, or fake customers—all orders, enquiries, reviews, coupons, and landing page edits are real data created live.

## Production Setup (Supabase + Razorpay + Vercel)

1. **Create a Supabase Project** and run the SQL migrations in order:
   - [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)
   - [`supabase/migrations/002_seed_data.sql`](supabase/migrations/002_seed_data.sql)
   - [`supabase/migrations/003_realtime_enable.sql`](supabase/migrations/003_realtime_enable.sql)
2. **Promote an Admin User** in Supabase SQL Editor after signing up:
   ```sql
   update public.profiles set role = 'admin' where email = 'resinartbytaman@gmail.com';
   ```
3. **Deploy Supabase Edge Functions** and set secrets:
   ```bash
   supabase secrets set RAZORPAY_KEY_ID=rzp_test_xxx RAZORPAY_KEY_SECRET=xxx
   supabase functions deploy create-razorpay-order
   supabase functions deploy verify-razorpay-payment
   supabase functions deploy create-cod-order
   ```
4. **Configure Frontend Environment Variables** (see [`.env.example`](.env.example)):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_RAZORPAY_KEY_ID`
5. **Deploy to Vercel** and add the `VITE_*` variables in Vercel Project Settings.
