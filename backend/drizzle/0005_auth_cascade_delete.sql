-- ---------------------------------------------------------------------------
-- Auth → student_profiles cascade delete
--
-- Because userId is stored as text (not a typed FK to auth.users), Postgres
-- cannot enforce ON DELETE CASCADE natively. This trigger fires after a
-- Supabase auth.users row is deleted and removes the matching profile.
--
-- This also handles re-registration: if someone deletes their account and
-- signs up again with the same email, the orphaned profile is gone before
-- the next onboarding POST /api/me hits.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_auth_user_deleted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.student_profiles
  WHERE user_id = OLD.id::text;
  RETURN OLD;
END;
$$;

-- Drop first so re-running the migration is idempotent
DROP TRIGGER IF EXISTS on_auth_user_deleted ON auth.users;

CREATE TRIGGER on_auth_user_deleted
  AFTER DELETE ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_auth_user_deleted();
