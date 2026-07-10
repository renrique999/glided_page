import { useEffect, useMemo, useRef, useState } from "react";
import {
  type TimeCapsule,
  type CapsuleContents,
  WAX_COLORS,
  daysUntil,
  fetchCapsuleContents,
  fetchCapsules,
  formatUnlockLabel,
  isUnlocked,
  markCapsuleOpened,
  todayKey,
} from "@/lib/capsules";
import { enqueue as enqueueSync } from "@/lib/sync-queue";

import type { PartnerProfile } from "@/lib/space";
import { WaxSeal } from "./WaxSeal";
import { Polaroid } from "./Polaroid";

interface Props {
  spaceId: string;
  me: string | null;
  members: PartnerProfile[];
  onClose: () => void;
}

function initialsOf(members: PartnerProfile[]): string {
  const chars = members
    .map((m) => (m.nickname || m.display_name || "").trim()[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("");
  return (chars || "B").toUpperCase();
}

function nameOf(id: string | null, members: PartnerProfile[]): string {
  if (!id) return "Someone";
  const m = members.find((x) => x.user_id === id);
  return m?.nickname || m?.display_name || "Someone";
}

/** A minimum unlock date of tomorrow. */
function tomorrowKey(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return todayKey(d);
}

export function TimeCapsules({ spaceId, me, members, onClose }: Props) {
  const [capsules, setCapsules] = useState<TimeCapsule[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const initials = useMemo(() => initialsOf(members), [members]);

  const refresh = async () => {
    try {
      const rows = await fetchCapsules(spaceId);
      setCapsules(rows);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spaceId]);

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 overflow-y-auto"
      style={{
        background:
          "radial-gradient(120% 90% at 50% 0%, rgba(30,20,20,0.55), rgba(20,14,20,0.85))",
        backdropFilter: "blur(8px)",
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Time capsules"
    >
      <div className="mx-auto max-w-5xl px-6 py-10">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-[0.35em] text-paper/60">Between Us</div>
            <h2 className="mt-1 font-hand text-4xl text-paper">Time Capsules</h2>
            <p className="mt-1 max-w-xl text-sm text-paper/70">
              Seal a page today. It stays hidden — even from you — until the day you chose.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCreating(true)}
              className="rounded-full border border-paper/30 bg-paper/10 px-4 py-2 text-xs uppercase tracking-[0.25em] text-paper transition hover:bg-paper/20"
            >
              + New capsule
            </button>
            <button
              onClick={onClose}
              className="rounded-full border border-paper/20 px-4 py-2 text-xs uppercase tracking-[0.25em] text-paper/80 transition hover:bg-paper/10"
            >
              Close
            </button>
          </div>
        </header>

        {loading ? (
          <div className="py-24 text-center text-paper/60">Opening the drawer…</div>
        ) : capsules.length === 0 ? (
          <EmptyState onCreate={() => setCreating(true)} />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {capsules.map((c) => (
              <CapsuleCard
                key={c.id}
                capsule={c}
                initials={initials}
                authorName={nameOf(c.author_id, members)}
                onOpen={() => setOpenId(c.id)}
              />
            ))}
          </div>
        )}
      </div>

      {creating && (
        <CreateCapsule
          spaceId={spaceId}
          onClose={() => setCreating(false)}
          onCreated={async () => {
            setCreating(false);
            await refresh();
          }}
        />
      )}

      {openId && (
        <OpenCapsule
          capsule={capsules.find((c) => c.id === openId)!}
          initials={initials}
          authorName={nameOf(capsules.find((c) => c.id === openId)?.author_id ?? null, members)}
          onClose={() => {
            setOpenId(null);
            refresh();
          }}
          canRead={isUnlocked(capsules.find((c) => c.id === openId)!.unlock_date)}
          isMine={me === capsules.find((c) => c.id === openId)?.author_id}
        />
      )}
    </div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-paper/15 bg-paper/5 px-8 py-14 text-center">
      <div className="mx-auto mb-6 h-20 w-20">
        <WaxSeal color="crimson" size={80} />
      </div>
      <h3 className="font-hand text-2xl text-paper">No capsules yet</h3>
      <p className="mt-2 text-sm text-paper/70">
        Write to your future selves. A birthday, an anniversary, a year from tonight.
      </p>
      <button
        onClick={onCreate}
        className="mt-6 rounded-full bg-paper px-5 py-2 text-xs uppercase tracking-[0.25em] text-ink transition hover:shadow-photo"
      >
        Seal your first page
      </button>
    </div>
  );
}

function CapsuleCard({
  capsule,
  initials,
  authorName,
  onOpen,
}: {
  capsule: TimeCapsule;
  initials: string;
  authorName: string;
  onOpen: () => void;
}) {
  const unlocked = isUnlocked(capsule.unlock_date);
  const days = daysUntil(capsule.unlock_date);
  return (
    <button
      onClick={onOpen}
      className="group relative overflow-hidden rounded-2xl border border-paper/15 bg-[color:var(--paper)] px-6 py-7 text-left shadow-photo transition hover:-translate-y-0.5 hover:shadow-xl paper-fibers"
      style={{ transformOrigin: "center bottom" }}
    >
      <div className="pointer-events-none absolute inset-x-6 top-3 h-6 rotate-[-2deg] rounded-sm bg-[color:var(--peach)]/40" />
      <div className="relative flex items-start gap-4">
        <WaxSeal color={capsule.wax_color} size={72} initials={initials} />
        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">
            {unlocked ? "Ready to open" : "Sealed"}
          </div>
          <div className="mt-1 font-hand text-2xl leading-tight text-ink line-clamp-2">
            {capsule.title}
          </div>
          {capsule.cover_note && (
            <div className="mt-1 font-hand text-base text-ink-soft line-clamp-2">
              “{capsule.cover_note}”
            </div>
          )}
        </div>
      </div>
      <div className="relative mt-5 flex items-end justify-between border-t border-ink/10 pt-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.25em] text-ink-soft">Unlocks</div>
          <div className="font-display text-sm text-ink">{formatUnlockLabel(capsule.unlock_date)}</div>
        </div>
        <div className="text-right">
          <div className="font-hand text-2xl text-ink">
            {unlocked ? (capsule.opened_at ? "Opened" : "Today") : days === 1 ? "Tomorrow" : `${days} days`}
          </div>
          <div className="text-[10px] uppercase tracking-[0.25em] text-ink-soft">from {authorName}</div>
        </div>
      </div>
    </button>
  );
}

function CreateCapsule({
  spaceId,
  onClose,
  onCreated,
}: {
  spaceId: string;
  onClose: () => void;
  onCreated: () => void | Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [coverNote, setCoverNote] = useState("");
  const [body, setBody] = useState("");
  const [unlockDate, setUnlockDate] = useState(tomorrowKey());
  const [wax, setWax] = useState<string>("crimson");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const min = tomorrowKey();

  const localIdRef = useRef<string>(
    `cap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
  );

  const submit = async () => {
    setErr(null);
    if (!body.trim()) { setErr("Write something to seal inside."); return; }
    if (busy) return; // duplicate-press guard
    setBusy(true);
    try {
      await enqueueSync({
        kind: "create_capsule",
        localId: localIdRef.current,
        input: {
          spaceId,
          title, coverNote, body,
          unlockDate, waxColor: wax,
          photos: [],
        },
      });
      await onCreated();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not seal capsule");
    } finally {
      setBusy(false);
    }
  };


  return (
    <div
      className="animate-fade-in fixed inset-0 z-[60] flex items-center justify-center p-6"
      style={{ background: "rgba(15,10,15,0.6)", backdropFilter: "blur(10px)" }}
      role="dialog" aria-modal="true"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-ink/10 bg-[color:var(--paper)] paper-fibers shadow-2xl">
        <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">Seal a new capsule</div>
            <div className="font-hand text-2xl text-ink">A letter to a future day</div>
          </div>
          <button onClick={onClose} className="text-ink-soft hover:text-ink" aria-label="Close">✕</button>
        </div>
        <div className="grid gap-4 px-6 py-5">
          <label className="grid gap-1">
            <span className="text-[10px] uppercase tracking-[0.25em] text-ink-soft">Title</span>
            <input
              value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="For our first anniversary"
              className="rounded-lg border border-ink/10 bg-transparent px-3 py-2 font-hand text-xl text-ink outline-none focus:border-gold"
            />
          </label>
          <label className="grid gap-1">
            <span className="text-[10px] uppercase tracking-[0.25em] text-ink-soft">Handwritten label (visible while sealed)</span>
            <input
              value={coverNote} onChange={(e) => setCoverNote(e.target.value)}
              placeholder="Don't peek. — with love"
              className="rounded-lg border border-ink/10 bg-transparent px-3 py-2 font-hand text-lg text-ink outline-none focus:border-gold"
            />
          </label>
          <label className="grid gap-1">
            <span className="text-[10px] uppercase tracking-[0.25em] text-ink-soft">Sealed message (hidden until unlock date)</span>
            <textarea
              value={body} onChange={(e) => setBody(e.target.value)}
              rows={7}
              placeholder="Write what you'd want to remember, or say, or hear again."
              className="rounded-lg border border-ink/10 bg-white/40 px-3 py-2 font-hand text-lg leading-relaxed text-ink outline-none focus:border-gold"
            />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="grid gap-1">
              <span className="text-[10px] uppercase tracking-[0.25em] text-ink-soft">Unlock date</span>
              <input
                type="date" value={unlockDate} min={min}
                onChange={(e) => setUnlockDate(e.target.value)}
                className="rounded-lg border border-ink/10 bg-transparent px-3 py-2 font-display text-ink outline-none focus:border-gold"
              />
            </label>
            <div className="grid gap-1">
              <span className="text-[10px] uppercase tracking-[0.25em] text-ink-soft">Wax color</span>
              <div className="flex items-center gap-2">
                {WAX_COLORS.map((w) => (
                  <button key={w.key}
                    type="button"
                    onClick={() => setWax(w.key)}
                    aria-label={w.label}
                    className={`h-8 w-8 rounded-full border transition ${wax === w.key ? "ring-2 ring-gold ring-offset-2 ring-offset-[color:var(--paper)]" : "border-ink/20"}`}
                    style={{ background: w.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {err && <div className="text-sm text-[color:var(--destructive,#a33)]">{err}</div>}

          <div className="mt-2 flex items-center justify-between rounded-xl border border-ink/10 bg-white/30 px-4 py-3">
            <div className="text-xs text-ink-soft">
              Once sealed, this cannot be edited or opened early — by anyone.
            </div>
            <div className="flex items-center gap-2">
              <button onClick={onClose} className="rounded-full px-4 py-2 text-xs uppercase tracking-[0.25em] text-ink-soft hover:text-ink">Cancel</button>
              <button
                disabled={busy}
                onClick={submit}
                className="btn-breathe rounded-full bg-ink px-5 py-2 text-xs uppercase tracking-[0.25em] text-paper transition hover:shadow-photo disabled:opacity-60"
              >
                {busy ? "Sealing…" : "Pour wax & seal"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function OpenCapsule({
  capsule,
  initials,
  authorName,
  canRead,
  isMine,
  onClose,
}: {
  capsule: TimeCapsule;
  initials: string;
  authorName: string;
  canRead: boolean;
  isMine: boolean;
  onClose: () => void;
}) {
  const [breaking, setBreaking] = useState(false);
  const [broken, setBroken] = useState(!!capsule.opened_at);
  const [contents, setContents] = useState<CapsuleContents | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    if (!broken || loaded.current || !canRead) return;
    loaded.current = true;
    fetchCapsuleContents(capsule.id).then(setContents).catch((e) => setErr(String(e)));
    if (!capsule.opened_at) markCapsuleOpened(capsule.id).catch(() => {});
  }, [broken, canRead, capsule.id, capsule.opened_at]);

  const breakSeal = () => {
    if (!canRead) return;
    setBreaking(true);
    setTimeout(() => { setBreaking(false); setBroken(true); }, 1100);
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto p-6"
      style={{ background: "rgba(10,8,12,0.78)", backdropFilter: "blur(12px)" }}
      role="dialog" aria-modal="true"
    >
      <div className="my-10 w-full max-w-3xl">
        <div className="mb-4 flex items-center justify-between text-paper/70">
          <div className="text-[10px] uppercase tracking-[0.3em]">Capsule from {authorName}</div>
          <button onClick={onClose} className="rounded-full border border-paper/20 px-3 py-1 text-xs uppercase tracking-[0.25em] hover:bg-paper/10">Close</button>
        </div>

        <div
          className={`relative overflow-hidden rounded-3xl bg-[color:var(--paper)] paper-fibers shadow-2xl ${broken ? "capsule-unfold-open" : ""}`}
          style={{ transformOrigin: "top center" }}
        >
          {/* Front / cover */}
          {!broken && (
            <div className={`px-10 py-14 text-center ${breaking ? "capsule-cover-out" : ""}`}>
              <div className="text-[10px] uppercase tracking-[0.35em] text-ink-soft">Sealed capsule</div>
              <h3 className="mt-2 font-hand text-4xl text-ink">{capsule.title}</h3>
              {capsule.cover_note && (
                <p className="mt-3 font-hand text-xl italic text-ink-soft">“{capsule.cover_note}”</p>
              )}
              <div className="mx-auto my-8 flex justify-center">
                <div className={breaking ? "wax-breaking" : ""}>
                  <WaxSeal color={capsule.wax_color} size={168} initials={initials} breaking={breaking} />
                </div>
              </div>
              <div className="font-display text-sm text-ink-soft">
                Unlocks {formatUnlockLabel(capsule.unlock_date)}
              </div>
              <div className="mt-8">
                {canRead ? (
                  <button
                    disabled={breaking}
                    onClick={breakSeal}
                    className="btn-breathe rounded-full bg-ink px-6 py-2.5 text-xs uppercase tracking-[0.3em] text-paper transition hover:shadow-photo disabled:opacity-60"
                  >
                    {breaking ? "Breaking the seal…" : "Break the seal"}
                  </button>
                ) : (
                  <div className="mx-auto max-w-md rounded-2xl border border-ink/10 bg-white/40 px-5 py-4">
                    <div className="font-hand text-lg text-ink">
                      {daysUntil(capsule.unlock_date) === 1
                        ? "Opens tomorrow."
                        : `${daysUntil(capsule.unlock_date)} days to wait.`}
                    </div>
                    <div className="mt-1 text-xs text-ink-soft">
                      {isMine
                        ? "Even you can't read this early — you sealed it."
                        : "The wax will only break on the chosen day."}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Opened contents */}
          {broken && (
            <div className="capsule-page-in px-10 py-12">
              <div className="mb-4 text-center">
                <div className="text-[10px] uppercase tracking-[0.35em] text-ink-soft">Opened {formatUnlockLabel(capsule.unlock_date)}</div>
                <h3 className="mt-1 font-hand text-3xl text-ink">{capsule.title}</h3>
              </div>
              {!contents && !err && <div className="py-16 text-center text-ink-soft">Unfolding the page…</div>}
              {err && <div className="text-sm text-[color:var(--destructive,#a33)]">{err}</div>}
              {contents && (
                <>
                  <article className="mx-auto max-w-2xl whitespace-pre-wrap font-hand text-xl leading-[1.9] text-ink">
                    {contents.body || <span className="text-ink-soft">(a wordless capsule)</span>}
                  </article>
                  {contents.photos?.length ? (
                    <div className="mt-8 flex flex-wrap justify-center gap-6">
                      {contents.photos.map((p) => (
                        <Polaroid
                          key={p.id}
                          photo={{ id: p.id, dataUrl: p.dataUrl, rotation: p.rotation ?? 0, caption: p.caption }}
                          index={0}
                          readOnly
                        />

                      ))}
                    </div>
                  ) : null}
                  <div className="mt-8 text-center text-xs uppercase tracking-[0.3em] text-ink-soft">
                    Sealed by {authorName}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
