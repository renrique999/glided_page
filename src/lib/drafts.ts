import { del, get, keys, set } from "idb-keyval";

/**
 * Local unsent draft, kept in IndexedDB so a browser crash or reload
 * never loses writing. Server upsert clears it on success.
 */
export interface LocalDraft {
  spaceId: string;
  userId: string;
  date: string;
  body: string;
  mood: string | null;
  weather: string | null;
  song_url: string | null;
  location: string | null;
  photos: unknown[];
  savedAt: number;
  // Timestamp of the server row we last read; used to decide whether
  // the local copy is genuinely newer than what's on the server.
  serverUpdatedAt: number | null;
}

function keyFor(spaceId: string, userId: string, date: string) {
  return `bu:draft:${spaceId}:${userId}:${date}`;
}

export async function saveLocalDraft(d: LocalDraft): Promise<void> {
  try {
    await set(keyFor(d.spaceId, d.userId, d.date), d);
  } catch {
    // IndexedDB unavailable (private mode, quota) — silently skip; server autosave still runs.
  }
}

export async function getLocalDraft(
  spaceId: string,
  userId: string,
  date: string,
): Promise<LocalDraft | null> {
  try {
    return (await get(keyFor(spaceId, userId, date))) ?? null;
  } catch {
    return null;
  }
}

export async function clearLocalDraft(
  spaceId: string,
  userId: string,
  date: string,
): Promise<void> {
  try {
    await del(keyFor(spaceId, userId, date));
  } catch {
    /* ignore */
  }
}

/** Every unsent draft for a user, across dates. Used on reopen. */
export async function listUnsyncedDrafts(
  spaceId: string,
  userId: string,
): Promise<LocalDraft[]> {
  try {
    const prefix = `bu:draft:${spaceId}:${userId}:`;
    const all = await keys();
    const mine = all.filter(
      (k): k is string => typeof k === "string" && k.startsWith(prefix),
    );
    const rows = await Promise.all(mine.map((k) => get<LocalDraft>(k)));
    return rows.filter((r): r is LocalDraft => !!r);
  } catch {
    return [];
  }
}
