
-- Production hardening: indexes, join-code hardening, drop diagnostic.

-- 1. Performance indexes ----------------------------------------------------
CREATE INDEX IF NOT EXISTS diary_entries_space_date_idx
  ON public.diary_entries (space_id, entry_date DESC);

CREATE INDEX IF NOT EXISTS diary_entries_space_status_idx
  ON public.diary_entries (space_id, status);

CREATE INDEX IF NOT EXISTS time_capsules_space_unlock_idx
  ON public.time_capsules (space_id, unlock_date);

CREATE INDEX IF NOT EXISTS space_members_user_idx
  ON public.space_members (user_id);

CREATE INDEX IF NOT EXISTS memory_spaces_created_by_idx
  ON public.memory_spaces (created_by);

-- 2. Harden join_space_by_code: lock row, unify errors, block self-join,
--    respect the 2-member cap atomically.
CREATE OR REPLACE FUNCTION public.join_space_by_code(_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _space_id UUID;
  _created_by UUID;
  _count INT;
  _uid UUID := auth.uid();
  _already_member BOOLEAN;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not signed in';
  END IF;

  -- Lock the row so concurrent joins cannot both slip past the 2-member cap.
  SELECT id, created_by
    INTO _space_id, _created_by
    FROM public.memory_spaces
   WHERE invite_code = upper(trim(_code))
   FOR UPDATE;

  -- Uniform error to prevent code-enumeration via distinct messages.
  IF _space_id IS NULL THEN
    RAISE EXCEPTION 'That diary key did not open anything';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.space_members
     WHERE space_id = _space_id AND user_id = _uid
  ) INTO _already_member;

  IF _already_member THEN
    RETURN _space_id;
  END IF;

  -- The creator cannot "join" their own diary as a partner.
  IF _created_by = _uid THEN
    RAISE EXCEPTION 'That diary key did not open anything';
  END IF;

  SELECT COUNT(*) INTO _count
    FROM public.space_members
   WHERE space_id = _space_id;

  IF _count >= 2 THEN
    RAISE EXCEPTION 'That diary key did not open anything';
  END IF;

  INSERT INTO public.space_members (space_id, user_id, role)
  VALUES (_space_id, _uid, 'joiner');

  RETURN _space_id;
END $function$;

-- 3. Drop diagnostic function used during initial RLS debugging.
DROP FUNCTION IF EXISTS public.whoami();
