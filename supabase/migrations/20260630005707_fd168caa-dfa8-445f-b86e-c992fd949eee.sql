
CREATE OR REPLACE FUNCTION public.join_space_by_code(_code TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _space_id UUID;
  _count INT;
  _uid UUID := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;

  SELECT id INTO _space_id FROM public.memory_spaces WHERE invite_code = upper(trim(_code));
  IF _space_id IS NULL THEN RAISE EXCEPTION 'Invite not found'; END IF;

  SELECT COUNT(*) INTO _count FROM public.space_members WHERE space_id = _space_id;
  IF _count >= 2 AND NOT EXISTS (SELECT 1 FROM public.space_members WHERE space_id=_space_id AND user_id=_uid) THEN
    RAISE EXCEPTION 'This memory space is already full';
  END IF;

  INSERT INTO public.space_members (space_id, user_id, role)
  VALUES (_space_id, _uid, 'joiner')
  ON CONFLICT DO NOTHING;

  RETURN _space_id;
END $$;

REVOKE EXECUTE ON FUNCTION public.join_space_by_code(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_space_by_code(TEXT) TO authenticated;
