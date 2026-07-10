import { supabase } from "@/integrations/supabase/client";

export interface TimeCapsule {
  id: string;
  space_id: string;
  author_id: string;
  title: string;
  cover_note: string;
  unlock_date: string; // YYYY-MM-DD
  wax_color: string;
  created_at: string;
  opened_at: string | null;
}

export interface CapsuleContents {
  capsule_id: string;
  body: string;
  photos: Array<{ id: string; dataUrl: string; rotation?: number; caption?: string }>;
  song_url: string | null;
}

export const WAX_COLORS = [
  { key: "crimson", label: "Crimson", hex: "#8a1e1e" },
  { key: "burgundy", label: "Burgundy", hex: "#5a1424" },
  { key: "gold",     label: "Antique gold", hex: "#8a6a1e" },
  { key: "forest",   label: "Forest",   hex: "#254a2c" },
  { key: "navy",     label: "Ink navy", hex: "#1e2a4a" },
] as const;

export function waxHex(key: string): string {
  return WAX_COLORS.find((w) => w.key === key)?.hex ?? "#8a1e1e";
}

export function todayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function daysUntil(unlock: string): number {
  const t = new Date(unlock + "T00:00:00").getTime();
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.ceil((t - midnight) / 86_400_000);
}

export function isUnlocked(unlock: string): boolean {
  return daysUntil(unlock) <= 0;
}

export function formatUnlockLabel(unlock: string): string {
  return new Date(unlock + "T00:00:00").toLocaleDateString(undefined, {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });
}

export async function fetchCapsules(spaceId: string): Promise<TimeCapsule[]> {
  const { data, error } = await supabase
    .from("time_capsules")
    .select("*")
    .eq("space_id", spaceId)
    .order("unlock_date", { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as TimeCapsule[];
}

export async function fetchCapsuleContents(capsuleId: string): Promise<CapsuleContents | null> {
  const { data, error } = await supabase
    .from("time_capsule_contents")
    .select("*")
    .eq("capsule_id", capsuleId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as { capsule_id: string; body: string; photos: unknown; song_url: string | null };
  return {
    capsule_id: row.capsule_id,
    body: row.body ?? "",
    photos: Array.isArray(row.photos) ? (row.photos as CapsuleContents["photos"]) : [],
    song_url: row.song_url,
  };
}

export interface CreateCapsuleInput {
  spaceId: string;
  title: string;
  coverNote: string;
  unlockDate: string; // YYYY-MM-DD
  waxColor: string;
  body: string;
  photos: CapsuleContents["photos"];
  songUrl?: string | null;
}

export async function createCapsule(input: CreateCapsuleInput): Promise<TimeCapsule> {
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user?.id;
  if (!uid) throw new Error("Not signed in");
  if (daysUntil(input.unlockDate) < 1) {
    throw new Error("Unlock date must be at least one day away.");
  }

  const { data: capsule, error: e1 } = await supabase
    .from("time_capsules")
    .insert({
      space_id: input.spaceId,
      author_id: uid,
      title: input.title.trim() || "Untitled capsule",
      cover_note: input.coverNote.trim(),
      unlock_date: input.unlockDate,
      wax_color: input.waxColor,
    })
    .select()
    .single();
  if (e1) throw e1;

  const { error: e2 } = await supabase.from("time_capsule_contents").insert({
    capsule_id: (capsule as { id: string }).id,
    body: input.body,
    photos: input.photos,
    song_url: input.songUrl ?? null,
  });
  if (e2) throw e2;

  return capsule as unknown as TimeCapsule;
}

export async function markCapsuleOpened(capsuleId: string): Promise<void> {
  const { error } = await supabase.rpc("open_time_capsule", { _capsule: capsuleId });
  if (error) throw error;
}
