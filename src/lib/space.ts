import { supabase } from "@/integrations/supabase/client";

export interface MemorySpace {
  id: string;
  invite_code: string;
  created_by: string;
  created_at: string | null;
  name: string | null;
  title: string | null;
  subtitle: string | null;
  cover_color: string | null;
  paper_style: string | null;
  ribbon_color: string | null;
  dedication: string | null;
  first_page_sealed: boolean | null;
}

export interface PartnerProfile {
  user_id: string;
  role: "creator" | "joiner";
  display_name: string | null;
  nickname: string | null;
  avatar_url: string | null;
  accent_color: string | null;
  ambient_theme: string | null;
}

// Alias kept for callers that used the old name
export type SpaceMemberInfo = PartnerProfile;

export interface EntryRow {
  id: string;
  space_id: string;
  author_id: string;
  entry_date: string;
  body: string;
  mood: string | null;
  weather: string | null;
  song_url: string | null;
  song_provider: string | null;
  location: string | null;
  photos: Array<{ id: string; dataUrl: string; rotation: number; caption?: string }>;
  status: "draft" | "submitted";
  submitted_at: string | null;
  updated_at: string;
}

function randomCode(len = 6) {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

export async function createSpace(): Promise<MemorySpace> {
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user?.id;
  if (!uid) throw new Error("Not signed in");

  for (let i = 0; i < 5; i++) {
    const code = randomCode(6);
    const { data, error } = await supabase
      .from("memory_spaces")
      .insert({ invite_code: code, created_by: uid })
      .select()
      .single();
    if (!error && data) {
      await supabase.from("space_members").insert({
        space_id: data.id,
        user_id: uid,
        role: "creator",
      });
      return data as unknown as MemorySpace;
    }
    if (error && !`${error.message}`.toLowerCase().includes("duplicate")) {
      throw error;
    }
  }
  throw new Error("Could not allocate an invite code, try again");
}

export async function joinSpaceByCode(code: string): Promise<string> {
  const { data, error } = await supabase.rpc("join_space_by_code", {
    _code: code.trim().toUpperCase(),
  });
  if (error) throw error;
  return data as string;
}

export async function fetchMySpace(): Promise<MemorySpace | null> {
  // RLS filters this to spaces the current user belongs to. Order deterministically
  // so a user with multiple historical memberships always lands on the oldest one.
  const { data, error } = await supabase
    .from("memory_spaces")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) return null;
  return (data as unknown as MemorySpace) ?? null;
}

export async function fetchSpace(spaceId: string): Promise<MemorySpace | null> {
  const { data, error } = await supabase.from("memory_spaces").select("*").eq("id", spaceId).maybeSingle();
  if (error) return null;
  return (data as unknown as MemorySpace) ?? null;
}

export interface SpaceCoverPatch {
  title?: string | null;
  subtitle?: string | null;
  cover_color?: string | null;
  paper_style?: string | null;
  ribbon_color?: string | null;
  dedication?: string | null;
  first_page_sealed?: boolean | null;
}

export async function updateSpaceCover(spaceId: string, patch: SpaceCoverPatch): Promise<MemorySpace> {
  const { data, error } = await supabase
    .from("memory_spaces")
    .update(patch)
    .eq("id", spaceId)
    .select()
    .single();
  if (error) throw error;
  return data as unknown as MemorySpace;
}

export async function fetchMyProfile(): Promise<PartnerProfile | null> {
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user?.id;
  if (!uid) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
  if (!data) return null;
  const row = data as {
    id: string;
    display_name: string | null;
    nickname: string | null;
    avatar_url: string | null;
    accent_color: string | null;
    ambient_theme: string | null;
  };
  return {
    user_id: row.id,
    role: "creator",
    display_name: row.display_name,
    nickname: row.nickname,
    avatar_url: row.avatar_url,
    accent_color: row.accent_color,
    ambient_theme: row.ambient_theme,
  };
}

export async function updateProfile(patch: {
  display_name?: string;
  nickname?: string | null;
  avatar_url?: string;
  accent_color?: string;
  ambient_theme?: string;
}): Promise<PartnerProfile> {
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user?.id;
  if (!uid) throw new Error("Not signed in");
  // Upsert to handle first-time profile creation for anonymous accounts.
  const { data, error } = await supabase
    .from("profiles")
    .upsert({ id: uid, ...patch }, { onConflict: "id" })
    .select()
    .single();
  if (error) throw error;
  const row = data as {
    id: string;
    display_name: string | null;
    nickname: string | null;
    avatar_url: string | null;
    accent_color: string | null;
    ambient_theme: string | null;
  };
  return {
    user_id: row.id,
    role: "creator",
    display_name: row.display_name,
    nickname: row.nickname,
    avatar_url: row.avatar_url,
    accent_color: row.accent_color,
    ambient_theme: row.ambient_theme,
  };
}

export async function fetchMembers(spaceId: string): Promise<PartnerProfile[]> {
  const { data: members } = await supabase
    .from("space_members")
    .select("user_id, role")
    .eq("space_id", spaceId);
  if (!members?.length) return [];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name, nickname, avatar_url, accent_color, ambient_theme")
    .in("id", members.map((m) => m.user_id));
  return members.map((m) => {
    const p = profiles?.find((x) => x.id === m.user_id) as (undefined | {
      id: string;
      display_name: string | null;
      nickname: string | null;
      avatar_url: string | null;
      accent_color: string | null;
      ambient_theme: string | null;
    });
    return {
      user_id: m.user_id,
      role: m.role as "creator" | "joiner",
      display_name: p?.display_name ?? null,
      nickname: p?.nickname ?? null,
      avatar_url: p?.avatar_url ?? null,
      accent_color: p?.accent_color ?? null,
      ambient_theme: p?.ambient_theme ?? null,
    };
  });
}

export async function fetchEntriesForDate(spaceId: string, date: string) {
  const { data, error } = await supabase
    .from("diary_entries")
    .select("*")
    .eq("space_id", spaceId)
    .eq("entry_date", date);
  if (error) throw error;
  return (data ?? []) as unknown as EntryRow[];
}

export async function fetchAllEntries(spaceId: string) {
  const { data, error } = await supabase
    .from("diary_entries")
    .select("*")
    .eq("space_id", spaceId)
    .order("entry_date", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as EntryRow[];
}

export async function countMemories(spaceId: string): Promise<number> {
  const { count } = await supabase
    .from("diary_entries")
    .select("*", { head: true, count: "exact" })
    .eq("space_id", spaceId)
    .eq("status", "submitted");
  return count ?? 0;
}

export interface DraftPatch {
  body?: string;
  mood?: string | null;
  weather?: string | null;
  song_url?: string | null;
  location?: string | null;
  photos?: EntryRow["photos"];
}

export async function upsertDraft(
  spaceId: string,
  authorId: string,
  date: string,
  patch: DraftPatch,
): Promise<EntryRow> {
  const { data: existing } = await supabase
    .from("diary_entries")
    .select("id, status")
    .eq("space_id", spaceId)
    .eq("author_id", authorId)
    .eq("entry_date", date)
    .maybeSingle();

  if (existing) {
    if (existing.status === "submitted") {
      throw new Error("This page has already been preserved.");
    }
    const { data, error } = await supabase
      .from("diary_entries")
      .update(patch)
      .eq("id", existing.id)
      .select()
      .single();
    if (error) throw error;
    return data as unknown as EntryRow;
  }

  const { data, error } = await supabase
    .from("diary_entries")
    .insert({
      space_id: spaceId,
      author_id: authorId,
      entry_date: date,
      body: patch.body ?? "",
      mood: patch.mood ?? null,
      weather: patch.weather ?? null,
      song_url: patch.song_url ?? null,
      location: patch.location ?? null,
      photos: patch.photos ?? [],
      status: "draft",
    })
    .select()
    .single();
  if (error) throw error;
  return data as unknown as EntryRow;
}

export async function submitEntry(entryId: string): Promise<EntryRow> {
  const { data, error } = await supabase
    .from("diary_entries")
    .update({ status: "submitted", submitted_at: new Date().toISOString() })
    .eq("id", entryId)
    .select()
    .single();
  if (error) throw error;
  return data as unknown as EntryRow;
}
