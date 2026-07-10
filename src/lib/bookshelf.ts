import { supabase } from "@/integrations/supabase/client";

export interface JournalYear {
  year: number;
  count: number;
  firstEntryDate: string | null; // earliest submitted date within year
  lastEntryDate: string | null;
}

const LEATHER_PALETTE = [
  { cover: "#6B4A38", accent: "#2E1E14", ribbon: "#B94A4A" }, // walnut / rose
  { cover: "#3D5A45", accent: "#1E2E24", ribbon: "#D6B25A" }, // forest / gold
  { cover: "#8C5A3C", accent: "#3E2818", ribbon: "#4A6E8A" }, // saddle / slate
  { cover: "#2E3A5C", accent: "#151B2E", ribbon: "#C89898" }, // midnight / rose
  { cover: "#7A3E3E", accent: "#3A1818", ribbon: "#D6B25A" }, // oxblood / gold
  { cover: "#4A4038", accent: "#221C18", ribbon: "#9EB07A" }, // umber / sage
  { cover: "#5C4A6E", accent: "#291E36", ribbon: "#E2C878" }, // aubergine / gold
];

export function leatherFor(year: number) {
  const i = ((year % LEATHER_PALETTE.length) + LEATHER_PALETTE.length) % LEATHER_PALETTE.length;
  return LEATHER_PALETTE[i];
}

/** Fetch all years from the space's earliest entry through the current year. */
export async function fetchJournalYears(spaceId: string): Promise<JournalYear[]> {
  const { data, error } = await supabase
    .from("diary_entries")
    .select("entry_date, status")
    .eq("space_id", spaceId)
    .eq("status", "submitted")
    .order("entry_date", { ascending: true });
  if (error) throw error;
  const rows = (data ?? []) as Array<{ entry_date: string }>;

  const byYear = new Map<number, { count: number; first: string; last: string }>();
  for (const r of rows) {
    const y = Number(r.entry_date.slice(0, 4));
    if (!Number.isFinite(y)) continue;
    const cur = byYear.get(y);
    if (!cur) byYear.set(y, { count: 1, first: r.entry_date, last: r.entry_date });
    else {
      cur.count += 1;
      if (r.entry_date < cur.first) cur.first = r.entry_date;
      if (r.entry_date > cur.last) cur.last = r.entry_date;
    }
  }

  const now = new Date().getFullYear();
  const earliest = rows.length ? Number(rows[0].entry_date.slice(0, 4)) : now;
  const start = Math.min(earliest, now);
  const years: JournalYear[] = [];
  for (let y = start; y <= now; y++) {
    const d = byYear.get(y);
    years.push({
      year: y,
      count: d?.count ?? 0,
      firstEntryDate: d?.first ?? null,
      lastEntryDate: d?.last ?? null,
    });
  }
  return years;
}

export function landingDateForYear(y: JournalYear): string {
  if (y.lastEntryDate) return y.lastEntryDate;
  const now = new Date();
  if (y.year === now.getFullYear()) {
    return `${y.year}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }
  // middle of the year for empty past/future books
  return `${y.year}-06-15`;
}
