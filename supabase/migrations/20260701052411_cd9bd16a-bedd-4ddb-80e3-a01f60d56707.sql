
CREATE POLICY "Creator sees own space" ON public.memory_spaces
FOR SELECT TO authenticated
USING (created_by = auth.uid());

CREATE OR REPLACE FUNCTION public.whoami()
RETURNS jsonb
LANGUAGE sql STABLE
SET search_path = public
AS $$ SELECT jsonb_build_object('uid', auth.uid(), 'role', auth.role()); $$;

DELETE FROM public.memory_spaces WHERE invite_code IN ('TESTAB','TESTAC');
