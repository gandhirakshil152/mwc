
-- Fix overly permissive INSERT policy on user_roles
DROP POLICY IF EXISTS "System can insert roles" ON public.user_roles;

-- Allow authenticated users to insert their own role only during registration
CREATE POLICY "Users can insert own role on registration" ON public.user_roles
  FOR INSERT WITH CHECK (
    user_id = public.get_my_profile_id()
  );
