-- Phase 6: secure administrator session context
-- This function is intentionally scoped to the authenticated caller and uses
-- RLS-backed profile data plus an explicit active-admin check.

CREATE OR REPLACE FUNCTION public.get_my_admin_profile()
RETURNS TABLE (
  id UUID,
  full_name TEXT,
  phone TEXT,
  role public.user_role,
  is_active BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT p.id, p.full_name, p.phone, p.role, p.is_active
  FROM public.profiles p
  WHERE p.id = auth.uid()
    AND p.role = 'admin'
    AND p.is_active = true
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_my_admin_profile() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_admin_profile() TO authenticated;

-- Direct profile role/active-state changes remain blocked by the existing
-- prevent_non_admin_role_change trigger. Also revoke anonymous profile writes.
REVOKE INSERT, DELETE ON public.profiles FROM anon;
