-- DJ AP: provision (or re-activate) the first staff Owner.
--
-- HOW TO USE
--   1. The owner creates an account once (Neon Auth sign-up, or have it created for them).
--   2. On the owner_email line below, replace the placeholder text with that exact email address.
--   3. Run this whole script once in the Neon SQL Editor (or ask Claude to run it).
--
-- Safe to re-run: it never creates duplicates. It only links the Neon Auth user to a
-- staff_profiles row with the 'owner' role, and records an audit event.
-- It changes no other tables and does not touch passwords.

DO $$
DECLARE
  owner_email text := 'REPLACE_WITH_OWNER_EMAIL';
  u record;
BEGIN
  IF owner_email LIKE 'REPLACE_WITH%' THEN
    RAISE EXCEPTION 'Edit owner_email at the top of this script before running it.';
  END IF;

  SELECT id, name, email INTO u
  FROM neon_auth."user"
  WHERE lower(email) = lower(owner_email)
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No Neon Auth account found for %. The owner must sign up first.', owner_email;
  END IF;

  INSERT INTO public.staff_profiles (auth_user_id, role, display_name, active)
  VALUES (u.id::text, 'owner', COALESCE(NULLIF(u.name, ''), split_part(u.email, '@', 1)), true)
  ON CONFLICT (auth_user_id) DO UPDATE SET role = 'owner', active = true;

  INSERT INTO public.audit_events (action, entity_type, details)
  VALUES ('owner_provisioned', 'staff_profile', jsonb_build_object('email', u.email));
END $$;

-- Check the result:
SELECT id, auth_user_id, display_name, role, active FROM public.staff_profiles ORDER BY created_at;
