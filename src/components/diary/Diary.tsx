import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  type EntryRow,
  fetchAllEntries,
  fetchEntriesForDate,
  fetchMembers,
  type PartnerProfile,
  type MemorySpace,
} from "@/lib/space";
import { useTypingPresence } from "@/lib/presence";
import { ambientBackground, isNight, timeOfDay } from "@/lib/time-of-day";
import { MOODS, MoodIcon } from "./MoodIcon";
import { WEATHERS, WeatherIcon } from "./WeatherIcon";
import { FountainPen } from "./FountainPen";
import { AmbientPlayer } from "./AmbientPlayer";
import { MusicEmbed } from "./MusicEmbed";
import { DiaryNotice, type NoticeContent } from "./DiaryNotice";
import { PartnerHeader } from "./PartnerHeader";
import { DailyPrompt } from "./DailyPrompt";
import { WritingPresence } from "./WritingPresence";
import { Polaroid } from "./Polaroid";
import { EmptyPage } from "./EmptyPage";
import { MonthBookmarks } from "./MonthBookmarks";
import { TimeCapsules } from "./TimeCapsules";
import { clearLocalDraft, getLocalDraft, saveLocalDraft, type LocalDraft } from "@/lib/drafts";
import { DraftRecoveryDialog } from "@/components/system/DraftRecoveryDialog";
import { SaveStatusPill, type SaveStatus } from "@/components/system/SaveStatusPill";
import { enqueue as enqueueSync, kickSync, subscribeSyncStatus } from "@/lib/sync-queue";




type Mood = (typeof MOODS)[number]["key"];
type Weather = (typeof WEATHERS)[number]["key"];

const QUOTES = [
  "The smallest moment, written down, becomes forever.",
  "Today is a thin page in a thick book.",
  "Memory is a garden — visit it gently.",
  "Even quiet days deserve a sentence.",
];

function todayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function formatLongDate(key: string) {
  const d = new Date(key + "T00:00:00");
  return d.toLocaleDateString(undefined, {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });
}
function shiftDate(key: string, days: number) {
  const d = new Date(key + "T00:00:00");
  d.setDate(d.getDate() + days);
  return todayKey(d);
}
function monthLabel(key: string) {
  return new Date(key + "T01:00:00").toLocaleDateString(undefined, { month: "short" });
}

const EMPTY_ENTRY = (date: string): Omit<EntryRow, "id" | "space_id" | "author_id" | "submitted_at" | "updated_at"> => ({
  entry_date: date,
  body: "",
  mood: null,
  weather: null,
  song_url: null,
  song_provider: null,
  location: null,
  photos: [],
  status: "draft",
});

interface PageState {
  row?: EntryRow;
  // local draft fields (only meaningful for the current user's page)
  body: string;
  mood: Mood | null;
  weather: Weather | null;
  song_url: string | null;
  location: string | null;
  photos: EntryRow["photos"];
}

function rowToState(row: EntryRow | undefined, date: string): PageState {
  const base = row ?? { ...EMPTY_ENTRY(date) } as EntryRow;
  return {
    row,
    body: base.body ?? "",
    mood: (base.mood as Mood | null) ?? null,
    weather: (base.weather as Weather | null) ?? null,
    song_url: base.song_url ?? null,
    location: base.location ?? null,
    photos: Array.isArray(base.photos) ? base.photos : [],
  };
}

interface Props {
  spaceId: string;
  space?: MemorySpace;
  me?: PartnerProfile | null;
  initialDate?: string;
  onClose: () => void;
  onSignOut: () => void;
}

export function Diary({ spaceId, space: _space, me: meProfile, initialDate, onClose, onSignOut }: Props) {
  const startDate = initialDate ?? todayKey();
  const [me, setMe] = useState<string | null>(meProfile?.user_id ?? null);
  const [members, setMembers] = useState<PartnerProfile[]>([]);
  const [activeDate, setActiveDate] = useState<string>(() => startDate);
  const [mine, setMine] = useState<PageState>(() => rowToState(undefined, startDate));
  const [theirs, setTheirs] = useState<EntryRow | null>(null);
  const [allEntries, setAllEntries] = useState<EntryRow[]>([]);
  const [showCalendar, setShowCalendar] = useState(false);
  const [readingMode, setReadingMode] = useState(false);
  const [showCapsules, setShowCapsules] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [recoveryDraft, setRecoveryDraft] = useState<LocalDraft | null>(null);
  const dirtyRef = useRef(false);

  const [flip, setFlip] = useState<"none" | "fwd" | "back">("none");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState<false | "drying" | "closing" | "preserved">(false);
  const [notice, setNotice] = useState<NoticeContent | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const quote = useMemo(() => QUOTES[new Date().getDate() % QUOTES.length], []);
  const [now, setNow] = useState(() => new Date());
  const tod = timeOfDay(now);
  const night = isNight(tod);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  // Bootstrap: who am I, who's in the space, what's already written
  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      setMe(data.user?.id ?? null);
      const mem = await fetchMembers(spaceId);
      setMembers(mem);
      const all = await fetchAllEntries(spaceId);
      setAllEntries(all);
    })();
  }, [spaceId]);

  // Load entries for active date
  const refreshForDate = useCallback(async (date: string) => {
    if (!me) return;
    const rows = await fetchEntriesForDate(spaceId, date);
    const myRow = rows.find((r) => r.author_id === me);
    const otherRow = rows.find((r) => r.author_id !== me) ?? null;
    setMine(rowToState(myRow, date));
    setTheirs(otherRow);
    // Recovery: if a local draft is newer than the server row and the page
    // isn't sealed, surface a gentle prompt to restore it.
    if (myRow?.status === "submitted") return;
    const local = await getLocalDraft(spaceId, me, date);
    if (!local) return;
    const serverAt = myRow?.updated_at ? new Date(myRow.updated_at).getTime() : 0;
    if (local.savedAt > serverAt + 500) setRecoveryDraft(local);
    else if (serverAt >= local.savedAt) await clearLocalDraft(spaceId, me, date);
  }, [me, spaceId]);

  useEffect(() => { refreshForDate(activeDate); }, [activeDate, refreshForDate]);

  // Realtime: new pages from partner
  useEffect(() => {
    if (!me) return;
    const channel = supabase
      .channel(`diary:${spaceId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "diary_entries", filter: `space_id=eq.${spaceId}` },
        (payload) => {
          const row = (payload.new ?? payload.old) as EntryRow;
          if (!row) return;
          // refresh list
          fetchAllEntries(spaceId).then(setAllEntries).catch(() => {});
          if (row.entry_date === activeDate) refreshForDate(activeDate);
          // Notify only when partner submits a new page
          if (
            payload.eventType === "UPDATE" &&
            (payload.new as EntryRow).status === "submitted" &&
            (payload.old as EntryRow).status !== "submitted" &&
            row.author_id !== me
          ) {
            const name = members.find((m) => m.user_id === row.author_id)?.display_name || "Your partner";
            setNotice({
              id: row.id,
              title: "📖 A new page has been added to your diary.",
              body: `${name} preserved ${formatLongDate(row.entry_date)}.`,
            });
          }
          if (
            payload.eventType === "INSERT" &&
            (payload.new as EntryRow).status === "submitted" &&
            row.author_id !== me
          ) {
            const name = members.find((m) => m.user_id === row.author_id)?.display_name || "Your partner";
            setNotice({
              id: row.id,
              title: "📖 A new page has been added to your diary.",
              body: `${name} preserved ${formatLongDate(row.entry_date)}.`,
            });
          }
        },
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [spaceId, me, activeDate, refreshForDate, members]);

  // Typing presence (broadcast when I type, listen for partner)
  const { typing, pulse } = useTypingPresence(spaceId, me);

  // Debounced draft save (mine only): writes to IndexedDB immediately,
  // then enqueues a durable sync op. The queue handles retries, backoff
  // and offline persistence — the UI never blocks on the network.
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queueSave = useCallback((next: PageState) => {
    setMine(next);
    pulse();
    if (!me) return;
    if (next.row?.status === "submitted") return;
    dirtyRef.current = true;
    setSaveStatus("saving");
    // Immediate local persistence — survives crashes and offline.
    void saveLocalDraft({
      spaceId, userId: me, date: activeDate,
      body: next.body, mood: next.mood, weather: next.weather,
      song_url: next.song_url, location: next.location, photos: next.photos,
      savedAt: Date.now(),
      serverUpdatedAt: next.row?.updated_at ? new Date(next.row.updated_at).getTime() : null,
    });
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void enqueueSync({
        kind: "write_page",
        spaceId,
        userId: me,
        date: activeDate,
        patch: {
          body: next.body,
          mood: next.mood,
          weather: next.weather,
          song_url: next.song_url,
          location: next.location,
          photos: next.photos,
        },
        serverUpdatedAt: next.row?.updated_at ? new Date(next.row.updated_at).getTime() : null,
      });
    }, 700);
  }, [me, spaceId, activeDate, pulse]);

  // Reflect the queue's state back into the local save pill.
  useEffect(() => {
    return subscribeSyncStatus((s) => {
      if (s.phase === "idle" && s.pending === 0) {
        if (dirtyRef.current) {
          dirtyRef.current = false;
          setSavedAt(Date.now());
          setSaveStatus("saved");
        }
      } else if (s.phase === "error") {
        setSaveStatus("error");
      } else if (s.phase === "offline") {
        setSaveStatus("offline");
      } else if (s.phase === "syncing") {
        setSaveStatus("saving");
      }
    });
  }, []);

  useEffect(() => {
    if (saveStatus !== "saved") return;
    const t = setTimeout(() => setSaveStatus("idle"), 1800);
    return () => clearTimeout(t);
  }, [saveStatus]);

  // Warn before unload if there are unsynced changes.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  // When the browser comes back online, gently re-sync visible data
  // so any partner writes made while we were offline appear without a refresh.
  useEffect(() => {
    if (!me) return;
    const onOnline = () => {
      kickSync();
      fetchEntriesForDate(spaceId, activeDate)
        .then((rows) => {
          const myRow = rows.find((r) => r.author_id === me);
          const otherRow = rows.find((r) => r.author_id !== me) ?? null;
          if (myRow) setMine((prev) => ({ ...prev, row: myRow }));
          setTheirs(otherRow);
        })
        .catch(() => {});
      fetchAllEntries(spaceId).then(setAllEntries).catch(() => {});
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [spaceId, me, activeDate]);

  const goTo = (date: string) => {
    if (date === activeDate) return;
    const direction = date > activeDate ? "fwd" : "back";
    setFlip(direction);
    setTimeout(() => { setActiveDate(date); setFlip("none"); }, 650);
  };

  const handlePhotos = async (files: FileList | null) => {
    if (!files) return;
    const reads = await Promise.all(
      Array.from(files).slice(0, 6).map(
        (f) => new Promise<string>((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result));
          r.onerror = rej;
          r.readAsDataURL(f);
        }),
      ),
    );
    const photos = reads.map((dataUrl, i) => ({
      id: `${Date.now()}-${i}`,
      dataUrl,
      rotation: (Math.random() - 0.5) * 8,
    }));
    queueSave({ ...mine, photos: [...mine.photos, ...photos] });
  };
  const removePhoto = (id: string) =>
    queueSave({ ...mine, photos: mine.photos.filter((p) => p.id !== id) });
  const captionPhoto = (id: string, caption: string) =>
    queueSave({
      ...mine,
      photos: mine.photos.map((p) => (p.id === id ? { ...p, caption } : p)),
    });


  const isToday = activeDate === todayKey();
  const isFuture = activeDate > todayKey();
  const myIsSubmitted = mine.row?.status === "submitted";
  const canEditMine = !!me && !readingMode && !isFuture && !myIsSubmitted;

  // Explicit Save Draft — flushes the pending debounce immediately.
  const submitLockRef = useRef(false);
  async function handleSaveDraft() {
    if (!me) return;
    if (mine.row?.status === "submitted") return;
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    setSaveStatus("saving");
    await enqueueSync({
      kind: "write_page",
      spaceId,
      userId: me,
      date: activeDate,
      patch: {
        body: mine.body, mood: mine.mood, weather: mine.weather,
        song_url: mine.song_url, location: mine.location, photos: mine.photos,
      },
      serverUpdatedAt: mine.row?.updated_at ? new Date(mine.row.updated_at).getTime() : null,
    });
    setNotice({ id: "draft-" + Date.now(), title: "🕯 Draft kept.", body: "Only you can see it." });
  }


  async function handleSubmit() {
    if (!me) return;
    if (submitLockRef.current) return; // duplicate-press guard
    submitLockRef.current = true;
    try {
      if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
      dirtyRef.current = false;
      // Enqueue the seal — durable, retryable, offline-safe.
      await enqueueSync({
        kind: "seal_page",
        spaceId,
        userId: me,
        date: activeDate,
        patch: {
          body: mine.body, mood: mine.mood, weather: mine.weather,
          song_url: mine.song_url, location: mine.location, photos: mine.photos,
        },
      });
      // Optimistically mark the local page sealed so the ritual plays.
      const optimistic: EntryRow = {
        id: mine.row?.id ?? "pending-" + Date.now(),
        space_id: spaceId,
        author_id: me,
        entry_date: activeDate,
        body: mine.body,
        mood: mine.mood,
        weather: mine.weather,
        song_url: mine.song_url,
        song_provider: null,
        location: mine.location,
        photos: mine.photos,
        status: "submitted",
        submitted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setMine((p) => ({ ...p, row: optimistic }));
      setSubmitting("drying");
      await new Promise((r) => setTimeout(r, 1600));
      setSubmitting("closing");
      await new Promise((r) => setTimeout(r, 900));
      setSubmitting("preserved");
      setAllEntries((prev) => {
        const idx = prev.findIndex((x) => x.id === optimistic.id);
        if (idx >= 0) { const cp = [...prev]; cp[idx] = optimistic; return cp; }
        return [optimistic, ...prev];
      });
      await new Promise((r) => setTimeout(r, 2400));
      setSubmitting(false);
    } finally {
      submitLockRef.current = false;
    }
  }


  // bookmarks from real entries (mine + partner submitted, RLS-filtered)
  const monthBookmarks = useMemo(() => {
    const seen = new Map<string, { date: string; label: string }>();
    for (const e of allEntries) {
      const ym = e.entry_date.slice(0, 7);
      if (!seen.has(ym)) seen.set(ym, { date: e.entry_date, label: monthLabel(e.entry_date) });
    }
    return Array.from(seen.values()).slice(0, 7);
  }, [allEntries]);
  

  // Identify members for labels (creator = A on left, joiner = B on right)
  const creator = members.find((m) => m.role === "creator");
  const joiner = members.find((m) => m.role === "joiner");
  // Decide left/right: User A (creator) on left, User B (joiner) on right.
  // If I'm the joiner, my page is on the right; partner on the left. Either way the visible roles are stable.
  const leftAuthorId = creator?.user_id;
  const rightAuthorId = joiner?.user_id;

  function nameFor(uid: string | undefined): string {
    if (!uid) return "…";
    if (uid === me) return meProfile?.nickname || meProfile?.display_name || "you";
    const m = members.find((x) => x.user_id === uid);
    return m?.nickname || m?.display_name || "your partner";
  }

  function pageForAuthor(authorId: string | undefined) {
    if (!authorId) return { row: null as EntryRow | null, isMine: false, label: "Awaiting…" };
    const isMine = authorId === me;
    if (isMine) return { row: mine.row ?? null, isMine: true, label: nameFor(me) };
    return {
      row: theirs && theirs.author_id === authorId ? theirs : null,
      isMine: false,
      label: nameFor(authorId),
    };
  }

  const leftSide = pageForAuthor(leftAuthorId);
  const rightSide = pageForAuthor(rightAuthorId);
  const partnerId = members.find((m) => m.user_id !== me)?.user_id;
  const partnerName = partnerId ? nameFor(partnerId) : null;
  const partnerIsTyping = !!partnerId && typing.includes(partnerId);

  return (
    <main
      className={`relative min-h-dvh px-3 py-6 sm:px-6 sm:py-10 ${readingMode ? "reading-mode" : ""}`}
      style={{ background: readingMode ? "var(--paper)" : ambientBackground(tod) }}
    >

      <DiaryNotice notice={notice} onDismiss={() => setNotice(null)} />

      {recoveryDraft && (
        <DraftRecoveryDialog
          draft={recoveryDraft}
          onContinue={() => {
            const d = recoveryDraft;
            setMine((prev) => ({
              ...prev,
              body: d.body,
              mood: d.mood as PageState["mood"],
              weather: d.weather as PageState["weather"],
              song_url: d.song_url,
              location: d.location,
              photos: d.photos as PageState["photos"],
            }));
            dirtyRef.current = true;
            setSaveStatus("saving");
            setRecoveryDraft(null);
          }}
          onDiscard={async () => {
            if (me) await clearLocalDraft(spaceId, me, activeDate);
            setRecoveryDraft(null);
          }}
        />
      )}

      {/* Rain overlay if either page reports rain today */}
      {(mine.weather === "rain" || theirs?.weather === "rain") && (
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
          {Array.from({ length: 40 }).map((_, i) => (
            <span
              key={i}
              className="absolute top-0 h-8 w-px bg-sky/40"
              style={{
                left: `${(i * 2.7) % 100}%`,
                animation: `rain-fall ${0.9 + ((i * 13) % 9) / 10}s linear ${((i * 7) % 20) / 10}s infinite`,
              }}
            />
          ))}
        </div>
      )}

      {/* Top bar */}
      {!readingMode && (
        <header className="animate-fade-in relative z-10 mx-auto mb-6 flex max-w-6xl items-center justify-between px-2">
          <button
            onClick={onClose}
            className="rounded-full border px-4 py-1.5 text-xs uppercase tracking-[0.25em] backdrop-blur transition hover:shadow-photo"
            style={{
              background: night ? "rgba(40,36,50,0.5)" : "rgba(255,253,249,0.7)",
              borderColor: night ? "rgba(230,220,240,0.18)" : "rgba(62,58,54,0.1)",
              color: night ? "rgba(230,220,240,0.75)" : "var(--ink-soft)",
            }}
          >
            ← Close
          </button>
          <div className="flex items-center gap-3">
            <div className="font-hand text-2xl" style={{ color: night ? "rgba(230,220,240,0.7)" : "var(--ink-soft)" }}>
              Between Us
            </div>
            {!joiner && (
              <span className="hidden rounded-full border border-ink/15 bg-paper/70 px-3 py-1 text-[10px] uppercase tracking-[0.25em] text-ink-soft md:inline">
                invite: <span className="ml-1 font-display text-sm tracking-[0.3em] text-ink">{/* shown in onboarding too */}</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!isToday && (
              <button
                onClick={() => setReadingMode(true)}
                className="rounded-full border px-4 py-1.5 text-xs uppercase tracking-[0.25em] backdrop-blur transition hover:shadow-photo"
                style={{
                  background: night ? "rgba(40,36,50,0.5)" : "rgba(255,253,249,0.7)",
                  borderColor: night ? "rgba(230,220,240,0.18)" : "rgba(62,58,54,0.1)",
                  color: night ? "rgba(230,220,240,0.75)" : "var(--ink-soft)",
                }}
              >
                Read
              </button>
            )}
            <button
              onClick={() => setShowCapsules(true)}
              className="rounded-full border px-4 py-1.5 text-xs uppercase tracking-[0.25em] backdrop-blur transition hover:shadow-photo"
              style={{
                background: night ? "rgba(40,36,50,0.5)" : "rgba(255,253,249,0.7)",
                borderColor: night ? "rgba(230,220,240,0.18)" : "rgba(62,58,54,0.1)",
                color: night ? "rgba(230,220,240,0.75)" : "var(--ink-soft)",
              }}
            >
              Capsules
            </button>
            <button
              onClick={() => setShowCalendar((s) => !s)}
              className="rounded-full border px-4 py-1.5 text-xs uppercase tracking-[0.25em] backdrop-blur transition hover:shadow-photo"
              style={{
                background: night ? "rgba(40,36,50,0.5)" : "rgba(255,253,249,0.7)",
                borderColor: night ? "rgba(230,220,240,0.18)" : "rgba(62,58,54,0.1)",
                color: night ? "rgba(230,220,240,0.75)" : "var(--ink-soft)",
              }}
            >

              All pages
            </button>
            <button
              onClick={onSignOut}
              title="Sign out"
              className="rounded-full border px-3 py-1.5 text-xs uppercase tracking-[0.25em] backdrop-blur transition hover:shadow-photo"
              style={{
                background: night ? "rgba(40,36,50,0.5)" : "rgba(255,253,249,0.7)",
                borderColor: night ? "rgba(230,220,240,0.18)" : "rgba(62,58,54,0.1)",
                color: night ? "rgba(230,220,240,0.75)" : "var(--ink-soft)",
              }}
            >
              ↩
            </button>
          </div>
        </header>
      )}

      {readingMode && (
        <button
          onClick={() => setReadingMode(false)}
          className="animate-fade-in fixed right-6 top-6 z-30 rounded-full border border-ink/15 bg-paper/80 px-4 py-1.5 text-xs uppercase tracking-[0.25em] text-ink-soft backdrop-blur transition hover:text-ink hover:shadow-photo"
        >
          Exit reading
        </button>
      )}

      {/* Partner header + daily prompt (hidden in reading mode) */}
      {!readingMode && (
        <>
          <PartnerHeader
            left={leftAuthorId ? members.find((m) => m.user_id === leftAuthorId) ?? null : null}
            right={rightAuthorId ? members.find((m) => m.user_id === rightAuthorId) ?? null : null}
            myUserId={me}
            invite={_space?.invite_code}
          />
          {isToday && <DailyPrompt dateKey={activeDate} />}
          <div className="mx-auto -mb-2 flex max-w-6xl items-center justify-between px-4">
            <SaveStatusPill status={saveStatus} />
            <WritingPresence name={partnerName} visible={partnerIsTyping} />
          </div>
        </>
      )}

      {/* The book */}
      <div className="relative mx-auto max-w-6xl" style={{ perspective: "2400px" }}>
        <div
          className={`grid grid-cols-1 overflow-hidden rounded-2xl md:grid-cols-2 ${
            flip === "fwd" ? "animate-page-flip-fwd" : flip === "back" ? "animate-page-flip-back" : ""
          }`}
          style={{
            boxShadow:
              "0 1px 0 rgba(255,255,255,0.6) inset, 0 30px 80px -30px rgba(62,58,54,0.45), 0 80px 120px -60px rgba(62,58,54,0.30)",
            transformStyle: "preserve-3d",
          }}
        >
          <DiaryPage
            side="left"
            isMine={leftSide.isMine}
            authorLabel={leftSide.label}
            row={leftSide.isMine ? mine.row ?? null : leftSide.row}
            localState={leftSide.isMine ? mine : null}
            otherIsSubmitted={leftSide.isMine ? myIsSubmitted : (leftSide.row?.status === "submitted")}
            activeDate={activeDate}
            isToday={isToday}
            isFuture={isFuture}
            readOnly={!leftSide.isMine || !canEditMine}
            now={now}
            quote={quote}
            savedAt={leftSide.isMine ? savedAt : null}
            submitting={leftSide.isMine ? submitting : false}
            members={members}
            onChange={leftSide.isMine ? queueSave : () => {}}
            onPrev={() => goTo(shiftDate(activeDate, -1))}
            onNext={() => goTo(shiftDate(activeDate, 1))}
            onSubmit={handleSubmit}
            onSaveDraft={leftSide.isMine ? handleSaveDraft : undefined}
            onAddPhotos={handlePhotos}
            onRemovePhoto={removePhoto}
            onCaptionPhoto={captionPhoto}
            fileInputRef={fileInputRef}
            readingMode={readingMode}
          />

          <DiaryPage
            side="right"
            isMine={rightSide.isMine}
            authorLabel={rightSide.label}
            row={rightSide.isMine ? mine.row ?? null : rightSide.row}
            localState={rightSide.isMine ? mine : null}
            otherIsSubmitted={rightSide.isMine ? myIsSubmitted : (rightSide.row?.status === "submitted")}
            activeDate={activeDate}
            isToday={isToday}
            isFuture={isFuture}
            readOnly={!rightSide.isMine || !canEditMine}
            now={now}
            quote={quote}
            savedAt={rightSide.isMine ? savedAt : null}
            submitting={rightSide.isMine ? submitting : false}
            members={members}
            onChange={rightSide.isMine ? queueSave : () => {}}
            onPrev={() => goTo(shiftDate(activeDate, -1))}
            onNext={() => goTo(shiftDate(activeDate, 1))}
            onSubmit={handleSubmit}
            onSaveDraft={rightSide.isMine ? handleSaveDraft : undefined}
            onAddPhotos={handlePhotos}
            onRemovePhoto={removePhoto}
            onCaptionPhoto={captionPhoto}
            fileInputRef={fileInputRef}
            readingMode={readingMode}
          />

        </div>

        {!readingMode && (
          <MonthBookmarks bookmarks={monthBookmarks} onJump={goTo} />
        )}


        {/* Preserved bookmark slides in after submission */}
        {submitting === "preserved" && (
          <div
            aria-hidden
            className="animate-bookmark-slide pointer-events-none absolute -top-2 right-16 z-30 h-28 w-6 rounded-b-md"
            style={{
              background: "linear-gradient(180deg, var(--rose) 0%, color-mix(in oklab, var(--rose) 70%, var(--ink)) 100%)",
              boxShadow: "0 4px 10px rgba(62,58,54,0.3)",
            }}
          />
        )}
        {submitting === "preserved" && (
          <div className="animate-fade-up pointer-events-none absolute inset-x-0 -bottom-2 z-30 text-center">
            <p className="font-display text-2xl italic text-ink">Today's Page Preserved.</p>
            <p className="font-hand text-base text-ink-soft">a memory, sealed</p>
          </div>
        )}
      </div>

      {/* Calendar drawer */}
      {showCalendar && (
        <aside
          className="fixed inset-0 z-30 flex items-end justify-center bg-ink/30 backdrop-blur-sm md:items-center"
          onClick={() => setShowCalendar(false)}
        >
          <div
            className="paper-plain animate-fade-up w-full max-w-2xl rounded-t-2xl p-8 md:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-3xl text-ink">Your pages</h2>
              <button
                onClick={() => setShowCalendar(false)}
                className="text-sm uppercase tracking-[0.25em] text-ink-soft hover:text-ink"
              >
                close
              </button>
            </div>

            {allEntries.length === 0 ? (
              <p className="mt-8 font-serif text-lg italic text-ink-soft">
                No pages yet. Tonight is a good night to start.
              </p>
            ) : (
              <ul className="mt-6 max-h-[60vh] divide-y divide-ink/5 overflow-y-auto">
                {Array.from(new Set(allEntries.map((e) => e.entry_date))).map((date) => {
                  const rows = allEntries.filter((e) => e.entry_date === date);
                  const mineRow = rows.find((r) => r.author_id === me);
                  const theirRow = rows.find((r) => r.author_id !== me);
                  return (
                    <li key={date}>
                      <button
                        onClick={() => { setShowCalendar(false); goTo(date); }}
                        className="flex w-full items-center gap-4 py-4 text-left transition hover:opacity-80"
                      >
                        <div className="flex w-20 flex-col items-start">
                          <p className="font-serif text-lg text-ink">{formatLongDate(date).split(",")[0]}</p>
                          <p className="font-hand text-base text-ink-soft">
                            {formatLongDate(date).split(",")[1]}
                          </p>
                        </div>
                        <div className="flex-1">
                          {mineRow && (
                            <p className="line-clamp-1 text-sm text-ink">
                              <span className="font-hand mr-2 text-ink-soft">{nameFor(me ?? undefined).toLowerCase()} —</span>
                              {mineRow.body.trim() || "— a quiet page —"}
                              {mineRow.status === "draft" && <span className="ml-2 text-[10px] uppercase tracking-[0.2em] text-ink-soft/70">draft</span>}
                            </p>
                          )}
                          {theirRow && (
                            <p className="mt-0.5 line-clamp-1 text-sm text-ink-soft">
                              <span className="font-hand mr-2">{nameFor(theirRow.author_id).toLowerCase()} —</span>
                              {theirRow.body.trim() || "— a quiet page —"}
                            </p>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      )}

      {!readingMode && <AmbientPlayer />}
      {showCapsules && (
        <TimeCapsules
          spaceId={spaceId}
          me={me}
          members={members}
          onClose={() => setShowCapsules(false)}
        />
      )}
    </main>

  );
}

/* ──────────────────────────────────────────────────────────────── */
/*  A single page — either YOURS (editable) or THEIRS (read-only)   */
/* ──────────────────────────────────────────────────────────────── */
function DiaryPage({
  side, isMine, authorLabel, row, localState, activeDate, isToday, isFuture,
  readOnly, now, quote, savedAt, submitting, members: _members, onChange, onPrev, onNext, onSubmit, onSaveDraft,
  onAddPhotos, onRemovePhoto, onCaptionPhoto, fileInputRef, otherIsSubmitted: _otherIsSubmitted,
  readingMode,
}: {
  side: "left" | "right";
  isMine: boolean;
  authorLabel: string;
  row: EntryRow | null;
  localState: PageState | null;
  otherIsSubmitted: boolean;
  activeDate: string;
  isToday: boolean;
  isFuture: boolean;
  readOnly: boolean;
  now: Date;
  quote: string;
  savedAt: number | null;
  submitting: false | "drying" | "closing" | "preserved";
  members: PartnerProfile[];
  onChange: (s: PageState) => void;
  onPrev: () => void;
  onNext: () => void;
  onSubmit: () => void;
  onSaveDraft?: () => void;
  onAddPhotos: (f: FileList | null) => void;
  onRemovePhoto: (id: string) => void;
  onCaptionPhoto: (id: string, caption: string) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  readingMode?: boolean;
}) {

  const state: PageState = localState ?? rowToState(row ?? undefined, activeDate);
  const dateParts = formatLongDate(activeDate).split(",");
  const isSubmitted = row?.status === "submitted";
  const isPartnerPage = !isMine;
  const partnerHasNothing = isPartnerPage && !row;
  const wordCount = state.body.trim().split(/\s+/).filter(Boolean).length;
  const isEmpty = !state.body.trim() && state.photos.length === 0;
  const closeClass = submitting === "closing" || submitting === "preserved" ? "animate-page-close" : "";
  const dryClass = submitting === "drying" ? "animate-ink-dry" : "";

  return (
    <section
      className={`paper-plain relative px-7 py-9 sm:px-10 sm:py-12 ${closeClass}`}
      style={{
        borderRight: side === "left" ? "1px solid color-mix(in oklab, var(--ink) 8%, transparent)" : undefined,
      }}
    >
      {/* center fold */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 hidden w-12 md:block"
        style={{
          [side === "left" ? "right" : "left"]: 0,
          background:
            side === "left"
              ? "linear-gradient(to right, transparent, color-mix(in oklab, var(--ink) 12%, transparent))"
              : "linear-gradient(to left, transparent, color-mix(in oklab, var(--ink) 12%, transparent))",
        } as React.CSSProperties}
      />

      {/* header row: author + nav */}
      <div className="flex items-center justify-between">
        {side === "left" ? (
          <button onClick={onPrev} className="text-ink-soft transition hover:text-ink" aria-label="Previous day">
            ‹ prev
          </button>
        ) : <div />}

        <p className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">
          <span className={isMine ? "text-ink" : ""}>{authorLabel}</span>
          {isSubmitted && <span className="ml-2 text-sage/80">· preserved</span>}
          {isMine && !isSubmitted && !isFuture && <span className="ml-2 italic">· draft</span>}
        </p>

        {side === "right" ? (
          <button onClick={onNext} disabled={isToday || isFuture} className="text-ink-soft transition hover:text-ink disabled:opacity-30" aria-label="Next day">
            next ›
          </button>
        ) : <div />}
      </div>

      {/* Date on the left page only, big heading */}
      {side === "left" && (
        <>
          <h1 className="mt-8 font-display text-5xl leading-tight text-ink">
            {dateParts.slice(1).join(",").trim()}
          </h1>
          <p className="mt-2 font-hand text-3xl text-ink-soft">{dateParts[0]}</p>
          {isToday && isMine && (
            <p className="mt-4 font-serif text-xl italic text-ink-soft">
              {now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
            </p>
          )}
        </>
      )}
      {side === "right" && (
        <p className="mt-2 font-hand text-2xl text-ink-soft">Dear diary,</p>
      )}

      {/* Partner missing page */}
      {partnerHasNothing ? (
        <EmptyPage
          variant={isFuture ? "future" : isToday ? "today" : "past"}
          authorLabel={authorLabel}
        />
      ) : (

        <>
          {/* MOOD / WEATHER / META — show on whichever side has them, kept compact when read-only */}
          <div className="mt-8 space-y-6">
            {/* Mood */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">how you feel</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {readOnly ? (
                  state.mood ? (
                    <span className="flex items-center gap-2 rounded-full border border-ink/15 px-3 py-1 text-xs">
                      <MoodIcon mood={state.mood} size={20} />
                      <span className="font-serif">{MOODS.find((m) => m.key === state.mood)?.label}</span>
                    </span>
                  ) : <span className="font-serif text-sm italic text-ink-soft/60">— unspoken —</span>
                ) : MOODS.map((m) => {
                  const active = state.mood === m.key;
                  return (
                    <button
                      key={m.key}
                      onClick={() => onChange({ ...state, mood: active ? null : m.key })}
                      title={m.label}
                      className={`flex items-center gap-1.5 rounded-full border px-2 py-1 text-xs transition ${
                        active ? "border-ink/30 bg-ink/5 text-ink" : "border-transparent text-ink-soft hover:border-ink/15"
                      }`}
                    >
                      <MoodIcon mood={m.key} size={20} />
                      <span className="font-serif">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Weather */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">the sky today</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {readOnly ? (
                  state.weather ? (
                    <span className="flex items-center gap-2 rounded-full border border-ink/15 px-3 py-1 text-xs">
                      <WeatherIcon weather={state.weather} size={20} />
                      <span className="font-serif">{WEATHERS.find((w) => w.key === state.weather)?.label}</span>
                    </span>
                  ) : <span className="font-serif text-sm italic text-ink-soft/60">— a still sky —</span>
                ) : WEATHERS.map((w) => {
                  const active = state.weather === w.key;
                  return (
                    <button
                      key={w.key}
                      onClick={() => onChange({ ...state, weather: active ? null : w.key })}
                      title={w.label}
                      className={`flex items-center gap-1.5 rounded-full border px-2 py-1 text-xs transition ${
                        active ? "border-ink/30 bg-ink/5 text-ink" : "border-transparent text-ink-soft hover:border-ink/15"
                      }`}
                    >
                      <WeatherIcon weather={w.key} size={20} />
                      <span className="font-serif">{w.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Body */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">today, in words</p>
              {readOnly ? (
                isEmpty ? (
                  <div className="mt-3 flex flex-col items-center py-6 text-center">
                    <FountainPen className="h-14 w-44 opacity-50" />
                    <p className="mt-4 max-w-xs font-serif text-base italic text-ink-soft">
                      A blank page is tomorrow's memory waiting to be written.
                    </p>
                  </div>
                ) : (
                  <article className={`mt-3 whitespace-pre-wrap font-serif text-lg leading-8 text-ink ${dryClass}`}>
                    {state.body}
                  </article>
                )
              ) : (
                <textarea
                  value={state.body}
                  onChange={(e) => onChange({ ...state, body: e.target.value })}
                  placeholder={isToday ? "Today began like this…" : "A memory not yet written…"}
                  className="mt-2 min-h-[260px] w-full resize-none border-0 bg-transparent font-serif text-lg leading-8 text-ink placeholder:italic placeholder:text-ink-soft/50 focus:outline-none"
                  style={{ caretColor: "var(--ink)" }}
                />
              )}
            </div>

            {/* Song + location */}
            <div className="space-y-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">song of the day</p>
                {readOnly ? (
                  state.song_url ? (
                    <div className="mt-2"><MusicEmbed url={state.song_url} /></div>
                  ) : <p className="mt-1 font-serif text-sm italic text-ink-soft/60">— a silent day —</p>
                ) : (
                  <>
                    <input
                      value={state.song_url ?? ""}
                      onChange={(e) => onChange({ ...state, song_url: e.target.value || null })}
                      placeholder="Paste a Spotify, Apple Music, or YouTube link…"
                      className="mt-1.5 w-full border-b border-ink/10 bg-transparent pb-1 font-serif text-base italic text-ink placeholder:text-ink-soft/50 focus:border-ink/30 focus:outline-none"
                    />
                    {state.song_url && (
                      <div className="mt-3">
                        <MusicEmbed url={state.song_url} onClear={() => onChange({ ...state, song_url: null })} />
                      </div>
                    )}
                  </>
                )}
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">where you are</p>
                {readOnly ? (
                  <p className="mt-1 font-serif text-lg italic text-ink">
                    {state.location || <span className="text-ink-soft/50">— left blank —</span>}
                  </p>
                ) : (
                  <input
                    value={state.location ?? ""}
                    onChange={(e) => onChange({ ...state, location: e.target.value })}
                    placeholder="A street, a town, a kitchen…"
                    className="mt-1.5 w-full border-b border-ink/10 bg-transparent pb-1 font-serif text-lg italic text-ink placeholder:text-ink-soft/50 focus:border-ink/30 focus:outline-none"
                  />
                )}
              </div>
            </div>

            {/* Photos — as printed polaroids */}
            {state.photos.length > 0 && (
              <div className="flex flex-wrap items-start gap-6 pt-4 sm:gap-8">
                {state.photos.map((p, i) => (
                  <Polaroid
                    key={p.id}
                    photo={p}
                    index={i}
                    readOnly={readOnly}
                    onCaption={(c) => onCaptionPhoto(p.id, c)}
                    onRemove={() => onRemovePhoto(p.id)}
                  />
                ))}
              </div>
            )}

          </div>

          {/* Footer area: mine — save status + submit, theirs — quote */}
          {isMine && !readOnly ? (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-full border border-ink/15 bg-paper px-4 py-2 text-sm font-serif text-ink transition hover:shadow-photo"
                >
                  + Tape in a photo
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => { onAddPhotos(e.target.files); e.target.value = ""; }}
                />
                <p className="font-hand text-base text-ink-soft">{wordCount} words</p>
                {savedAt && (
                  <span className="animate-fade-in inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.25em] text-ink-soft">
                    <span className="h-1 w-1 rounded-full bg-sage" /> draft kept
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onSaveDraft?.()}
                  disabled={!!submitting}
                  className="rounded-full border border-ink/20 bg-paper px-4 py-2.5 font-serif text-sm tracking-wide text-ink transition hover:shadow-photo disabled:opacity-40"
                >
                  Save Draft
                </button>
                <button
                  onClick={onSubmit}
                  disabled={!state.body.trim() || !!submitting}
                  className="btn-breathe rounded-full bg-ink px-5 py-2.5 font-serif text-sm tracking-wide text-paper transition hover:opacity-90 disabled:opacity-40"
                >
                  {submitting === "drying" ? "The ink is drying…"
                    : submitting === "closing" ? "Closing the page…"
                    : submitting === "preserved" ? "Preserved ✓"
                    : "Seal Today's Page"}
                </button>

              </div>
            </div>
          ) : isMine && isSubmitted ? (
            <div className="mt-8 flex items-center justify-between">
              <p className="font-hand text-lg text-ink-soft">a page sealed, in your hand</p>
              <span className="rounded-full border border-sage/30 bg-sage/10 px-3 py-1 text-[10px] uppercase tracking-[0.25em] text-sage">
                preserved
              </span>
            </div>
          ) : !readingMode ? (
            <figure className="mt-8 border-l-2 border-rose/50 pl-4">
              <blockquote className="font-serif text-sm italic text-ink-soft">"{quote}"</blockquote>
            </figure>
          ) : null}

        </>
      )}
    </section>
  );
}


