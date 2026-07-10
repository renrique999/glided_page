export type Mood =
  | "peaceful"
  | "happy"
  | "excited"
  | "sad"
  | "hopeful"
  | "loved"
  | "tired"
  | "anxious";

export type Weather = "sunny" | "rain" | "cloudy" | "storm" | "snow" | "night" | "golden";

export interface DiaryPhoto {
  id: string;
  dataUrl: string;
  caption?: string;
  rotation: number; // degrees
}

export interface DiaryEntry {
  date: string; // YYYY-MM-DD
  body: string;
  mood?: Mood;
  weather?: Weather;
  song?: string;
  location?: string;
  photos: DiaryPhoto[];
  updatedAt: number;
}

const KEY = "between-us:v1";

interface Store {
  entries: Record<string, DiaryEntry>;
}

function read(): Store {
  if (typeof window === "undefined") return { entries: {} };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { entries: {} };
    const parsed = JSON.parse(raw) as Store;
    return parsed && typeof parsed === "object" && parsed.entries ? parsed : { entries: {} };
  } catch {
    return { entries: {} };
  }
}

function write(store: Store) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(store));
}

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getEntry(date: string): DiaryEntry {
  const s = read();
  return (
    s.entries[date] ?? {
      date,
      body: "",
      photos: [],
      updatedAt: 0,
    }
  );
}

export function saveEntry(entry: DiaryEntry) {
  const s = read();
  s.entries[entry.date] = { ...entry, updatedAt: Date.now() };
  write(s);
}

export function listEntries(): DiaryEntry[] {
  const s = read();
  return Object.values(s.entries).sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function exportAll(): string {
  return JSON.stringify(read(), null, 2);
}

export function importAll(json: string) {
  const parsed = JSON.parse(json) as Store;
  if (parsed?.entries) write(parsed);
}
