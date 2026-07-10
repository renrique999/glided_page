
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS nickname text,
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS accent_color text DEFAULT '#C89898',
  ADD COLUMN IF NOT EXISTS ambient_theme text DEFAULT 'morning';

ALTER TABLE public.memory_spaces
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS subtitle text,
  ADD COLUMN IF NOT EXISTS cover_color text DEFAULT '#6B4A38',
  ADD COLUMN IF NOT EXISTS paper_style text DEFAULT 'cream',
  ADD COLUMN IF NOT EXISTS ribbon_color text DEFAULT '#B94A4A',
  ADD COLUMN IF NOT EXISTS dedication text,
  ADD COLUMN IF NOT EXISTS first_page_sealed boolean DEFAULT false;

DROP POLICY IF EXISTS "Members can update space cover" ON public.memory_spaces;
CREATE POLICY "Members can update space cover" ON public.memory_spaces
  FOR UPDATE TO authenticated
  USING (public.is_space_member(id, auth.uid()))
  WITH CHECK (public.is_space_member(id, auth.uid()));

DROP POLICY IF EXISTS "Avatars readable by authenticated" ON storage.objects;
CREATE POLICY "Avatars readable by authenticated" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users upload their own avatar" ON storage.objects;
CREATE POLICY "Users upload their own avatar" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users update their own avatar" ON storage.objects;
CREATE POLICY "Users update their own avatar" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users delete their own avatar" ON storage.objects;
CREATE POLICY "Users delete their own avatar" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
