-- Link approved staff records to Neon Managed Auth user IDs.
-- Staff access is granted only when an active profile matches the signed JWT subject.
ALTER TABLE public.staff_profiles
  ALTER COLUMN id SET DEFAULT gen_random_uuid();

ALTER TABLE public.staff_profiles
  ADD COLUMN auth_user_id text UNIQUE;

CREATE INDEX IF NOT EXISTS staff_profiles_active_role_idx
  ON public.staff_profiles (active, role);
