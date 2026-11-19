# DJ Potts Platform

A full-stack DJ business platform with a public marketing and booking-request website plus a private operations Control Center.

## Stack
- React + Vite + TypeScript
- Neon PostgreSQL
- Neon Auth (Better Auth)
- Vercel hosting
- Stripe payments (planned)
- Resend transactional email (planned)

## Project status
Initial application scaffold. Database schema, authorization policies, booking workflows, payment integration, and production deployment are not yet implemented.

## Local development
```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and fill in the required values. Never commit secrets.

## Product decisions
- Booking requests require at least 30 days' notice.
- Every event receives a custom quote.
- Booking is not confirmed until the digital agreement is signed and the 15% deposit is verified.
- Service area: New Jersey and surrounding areas.
- Business policies that still need DJ Potts' approval must remain configurable/placeholders.
