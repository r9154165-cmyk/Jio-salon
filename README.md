# Jio Salon

Real, working Next.js 14 app wired to a live Supabase backend.

## What's real right now (no setup needed)
- Phone+OTP auth (Supabase Auth) — needs SMS provider, see below
- Customer + Partner accounts, role-based routing
- Salon listing, live queue counts (Supabase Realtime)
- Partner: create salon + upload UPI QR code (Supabase Storage)
- Partner: live queue management — Call Next, Payment Received, Add Walk-in
- Customer: browse salons, join queue, see live "Bookings" status
- Liquid-glass bottom nav, full Jio Salon design system

## What needs your keys before going fully live

### 1. SMS for OTP login (required for login to work at all)
Supabase Auth needs an SMS provider to actually send OTP texts.
- Go to your Supabase project → Authentication → Providers → Phone
- Connect Twilio, MessageBird, or Vonage (Twilio is easiest — free trial credits)
- Until this is set up, `signInWithOtp` will fail with an error — this is expected.

### 2. Razorpay (for the ₹25 booking fee)
- Sign up at razorpay.com, complete KYC, get API keys (Settings → API Keys)
- Add to `.env.local`:
  ```
  RAZORPAY_KEY_ID=rzp_live_xxxx
  RAZORPAY_KEY_SECRET=xxxx
  ```
- Until these are set, booking still works (customer joins queue) but payment
  is skipped automatically — the code checks for keys and degrades gracefully.

## Local development
```bash
npm install
npm run dev
```
Open http://localhost:3000

## Deploy to Vercel
1. Push this folder to a GitHub repo
2. Import the repo at vercel.com/new
3. Add the same environment variables from `.env.local` in Vercel's project settings
4. Deploy — done in ~2 minutes

## Database
Backend is already live on Supabase project `mhnswgapnhcrnhcabmnt`:
- `profiles`, `salons`, `queue_entries`, `bookings` — all with Row Level Security
- Realtime enabled on `queue_entries`
- Storage bucket `salon-qr-codes` for partner QR uploads
