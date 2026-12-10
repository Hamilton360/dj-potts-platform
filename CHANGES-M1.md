# Milestone 1 changes

Drag this folder over your project (replace files when asked). No database changes are required to deploy this.

## Fixed
- Garbled characters on the live site (footer "Â©", "Â·", table "â€”") caused by bad file encoding; stray BOM characters removed.
- Public booking form no longer overwrites an existing customer's name/phone when someone submits with the same email. The submitted name/phone is saved in the audit log for staff to reconcile.
- Events that run past midnight (e.g. 9 PM to 2 AM) are now accepted. Only identical start/end times are rejected.

## Changed
- Control Center moved to `/staff` (new `vercel.json` rewrite). The "Staff preview" links are gone from the public site. `/staff` is marked noindex.
- "Create account" is hidden on the staff sign-in page. Set `VITE_STAFF_SIGNUP=true` only when creating the owner's first account, then turn it off.
- Neon Auth URLs now read from `VITE_NEON_AUTH_URL` / `NEON_AUTH_BASE_URL`, with the current values as defaults, so nothing breaks if you set nothing.
- README and `.env.example` updated.

## Added
- `database/provision_owner.sql`: one-time, re-runnable script that links the owner's Neon Auth account to the `owner` role.
- "Forgot password?" and "Choose a new password" pages on `/staff`. The reset email links back to `/staff`, so the owner (and any future staff) can set or change a password without anyone else knowing it.

## Not changed on purpose
- No database schema changes.
- The unused `.mov` files in `public/videos/` were left in place (about 6.7 MB, not referenced by the site). They can be deleted when you confirm you have the originals elsewhere.
