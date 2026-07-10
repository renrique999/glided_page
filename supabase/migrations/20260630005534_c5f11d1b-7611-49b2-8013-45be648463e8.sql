
-- 1) profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

-- 2) memory_spaces
CREATE TABLE public.memory_spaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_code TEXT NOT NULL UNIQUE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.memory_spaces TO authenticated;
GRANT ALL ON public.memory_spaces TO service_role;
ALTER TABLE public.memory_spaces ENABLE ROW LEVEL SECURITY;

-- 3) space_members
CREATE TABLE public.space_members (
  space_id UUID NOT NULL REFERENCES public.memory_spaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('creator','joiner')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (space_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.space_members TO authenticated;
GRANT ALL ON public.space_members TO service_role;
ALTER TABLE public.space_members ENABLE ROW LEVEL SECURITY;

-- security definer helper (no recursion)
CREATE OR REPLACE FUNCTION public.is_space_member(_space UUID, _user UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.space_members WHERE space_id = _space AND user_id = _user);
$$;

CREATE OR REPLACE FUNCTION public.space_member_count(_space UUID)
RETURNS INTEGER LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COUNT(*)::int FROM public.space_members WHERE space_id = _space;
$$;

CREATE POLICY "Members see their spaces" ON public.memory_spaces FOR SELECT TO authenticated USING (public.is_space_member(id, auth.uid()));
CREATE POLICY "Anyone signed in can create a space" ON public.memory_spaces FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());

CREATE POLICY "Members see member rows of their spaces" ON public.space_members FOR SELECT TO authenticated USING (public.is_space_member(space_id, auth.uid()));
-- Allow joining: creator inserting themselves, or any signed-in user joining a space that has < 2 members (joiner). Enforced in app via invite_code lookup.
CREATE POLICY "Insert own membership" ON public.space_members FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.space_member_count(space_id) < 2);
CREATE POLICY "Leave own membership" ON public.space_members FOR DELETE TO authenticated USING (user_id = auth.uid());

-- 4) diary_entries
CREATE TABLE public.diary_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id UUID NOT NULL REFERENCES public.memory_spaces(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  mood TEXT,
  weather TEXT,
  song_url TEXT,
  song_provider TEXT,
  location TEXT,
  photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted')),
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (space_id, author_id, entry_date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.diary_entries TO authenticated;
GRANT ALL ON public.diary_entries TO service_role;
ALTER TABLE public.diary_entries ENABLE ROW LEVEL SECURITY;

-- Author always sees own entries (draft or submitted). Partner sees only submitted entries.
CREATE POLICY "Author sees own entries" ON public.diary_entries FOR SELECT TO authenticated
  USING (author_id = auth.uid() AND public.is_space_member(space_id, auth.uid()));
CREATE POLICY "Partner sees submitted entries" ON public.diary_entries FOR SELECT TO authenticated
  USING (status = 'submitted' AND public.is_space_member(space_id, auth.uid()) AND author_id <> auth.uid());

CREATE POLICY "Author inserts own draft" ON public.diary_entries FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND public.is_space_member(space_id, auth.uid()));

-- Update only own entries, and only while still a draft (locks submitted pages)
CREATE POLICY "Author updates own draft" ON public.diary_entries FOR UPDATE TO authenticated
  USING (author_id = auth.uid() AND status = 'draft')
  WITH CHECK (author_id = auth.uid());

CREATE POLICY "Author deletes own draft" ON public.diary_entries FOR DELETE TO authenticated
  USING (author_id = auth.uid() AND status = 'draft');

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.touch_updated_at() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
CREATE TRIGGER diary_entries_touch BEFORE UPDATE ON public.diary_entries FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.diary_entries;
ALTER TABLE public.diary_entries REPLICA IDENTITY FULL;

-- Allow members to read partner's profile display_name
CREATE POLICY "Members read co-member profiles" ON public.profiles FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.space_members m1
      JOIN public.space_members m2 ON m1.space_id = m2.space_id
      WHERE m1.user_id = auth.uid() AND m2.user_id = profiles.id
    )
  );
