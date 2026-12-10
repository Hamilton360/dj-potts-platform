# DJ AP Platform

A full-stack DJ business platform with a public marketing and booking-request website plus a private operations Control Center.

## Stack
- React + Vite + TypeScript
- Neon PostgreSQL (permanent database) and Neon Auth (Better Auth)
- Vercel hosting (static frontend + `/api` functions)
- Resend transactional email (email only for the first release; SMS later)

## Where things live
- Public site: `/`
- Staff Control Center: `/staff` (not linked from the public site, marked `noindex`)
- Database migrations: `database/migrations/` (run in order)
- Owner setup: `database/provision_owner.sql`

## Current status (milestone 1)
Working: public booking inquiry form, staff sign-in with role check, bookings list and status change, customers list.
In progress: roles and status rules (M2), quotes and email (M3), agreements and payments (M4), availability (M5), launch hardening (M6).

## Staff access
Staff accounts are created by the owner; public sign-up is hidden. To show the "Create account" option temporarily (for example to create the owner's very first account), set `VITE_STAFF_SIGNUP=true`, redeploy, sign up, then turn it off again.

Staff can set or reset their password from `/staff` with "Forgot password?". The emailed link only works on a site origin listed under Trusted origins in Neon Auth, so add any custom domain there.

After an account exists, link it to a staff role with `database/provision_owner.sql` (owner) or by inserting a `staff_profiles` row. Signing in without a staff row shows "Access pending."

## Local development
```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and fill in the values. Never commit secrets.

## Product decisions
- Booking requests are inquiries only; nothing is confirmed automatically.
- Booking requests require at least 30 days' notice (New Jersey time).
- Every event receives a custom quote.
- Digital agreement (typed-name e-signature recording signer name, agreement version, timestamp and acceptance) is signed before the deposit.
- Deposit is 15% after quote approval; payments are recorded manually for now.
- A booking is not confirmed until the agreement is signed and the deposit is verified.
- Notifications: email only for the initial release.
- Service area: New Jersey and surrounding areas.
