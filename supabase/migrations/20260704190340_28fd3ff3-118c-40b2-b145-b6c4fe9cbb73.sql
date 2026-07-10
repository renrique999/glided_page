
-- Metadata table (always visible to space members)
CREATE TABLE public.time_capsules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  space_id UUID NOT NULL REFERENCES public.memory_spaces(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '',
  cover_note TEXT NOT NULL DEFAULT '',
  unlock_date DATE NOT NULL,
  wax_color TEXT NOT NULL DEFAULT 'crimson',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  opened_at TIMESTAMPTZ
);

-- Sealed content table (only visible on/after unlock_date)
CREATE TABLE public.time_capsule_contents (
  capsule_id UUID NOT NULL PRIMARY KEY REFERENCES public.time_capsules(id) ON DELETE CASCADE,
  body TEXT NOT NULL DEFAULT '',
  photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  song_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.time_capsules TO authenticated;
GRANT ALL ON public.time_capsules TO service_role;
GRANT SELECT, INSERT ON public.time_capsule_contents TO authenticated;
GRANT ALL ON public.time_capsule_contents TO service_role;

ALTER TABLE public.time_capsules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_capsule_contents ENABLE ROW LEVEL SECURITY;

-- time_capsules policies: any member of the space can see the metadata
CREATE POLICY "Members can view capsules in their space"
  ON public.time_capsules FOR SELECT
  TO authenticated
  USING (public.is_space_member(space_id, auth.uid()));

CREATE POLICY "Members can create capsules in their space"
  ON public.time_capsules FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND public.is_space_member(space_id, auth.uid())
    AND unlock_date >= CURRENT_DATE
  );

-- time_capsule_contents policies: SELECT gated by unlock_date at the DB level
CREATE POLICY "Members can read contents only on or after unlock date"
  ON public.time_capsule_contents FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.time_capsules c
      WHERE c.id = capsule_id
        AND public.is_space_member(c.space_id, auth.uid())
        AND c.unlock_date <= CURRENT_DATE
    )
  );

CREATE POLICY "Authors can insert content for their capsule"
  ON public.time_capsule_contents FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.time_capsules c
      WHERE c.id = capsule_id
        AND c.author_id = auth.uid()
        AND public.is_space_member(c.space_id, auth.uid())
    )
  );

-- Helper: mark opened (only callable when unlock reached, via RLS)
CREATE OR REPLACE FUNCTION public.open_time_capsule(_capsule UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid UUID := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  UPDATE public.time_capsules
     SET opened_at = COALESCE(opened_at, now())
   WHERE id = _capsule
     AND unlock_date <= CURRENT_DATE
     AND public.is_space_member(space_id, _uid);
END $$;

GRANT EXECUTE ON FUNCTION public.open_time_capsule(UUID) TO authenticated;
