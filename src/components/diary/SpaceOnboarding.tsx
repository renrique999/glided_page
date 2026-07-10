import { useState } from "react";
import { createSpace, joinSpaceByCode, type MemorySpace } from "@/lib/space";
import { ambientBackground, isNight, timeOfDay } from "@/lib/time-of-day";

interface Props {
  onReady: (space: MemorySpace | { id: string }) => void;
  onSignOut: () => void;
}

export function SpaceOnboarding({ onReady, onSignOut }: Props) {
  const [mode, setMode] = useState<"choose" | "create" | "join">("choose");
  const [space, setSpace] = useState<MemorySpace | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const tod = timeOfDay();
  const night = isNight(tod);

  async function handleCreate() {
    setBusy(true); setErr(null);
    try {
      const s = await createSpace();
      setSpace(s);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not begin a memory space.");
    } finally { setBusy(false); }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const id = await joinSpaceByCode(code);
      onReady({ id });
    } catch (er) {
      setErr(er instanceof Error ? er.message : "That invite couldn't be found.");
    } finally { setBusy(false); }
  }

  return (
    <main
      className="relative flex min-h-dvh items-center justify-center px-6 py-12"
      style={{ background: ambientBackground(tod) }}
    >
      <section className="paper-plain w-full max-w-lg rounded-2xl px-8 py-10 shadow-photo">
        <header className="text-center">
          <p
            className="font-hand text-2xl"
            style={{ color: night ? "rgba(120,110,130,0.9)" : "var(--ink-soft)" }}
          >
            a place for two
          </p>
          <h1 className="mt-1 font-display text-4xl text-ink">Your Memory Space</h1>
          <p className="mt-3 font-serif italic text-ink-soft">
            One diary, written between two people. Begin a new one, or step into one already waiting for you.
          </p>
        </header>

        {space ? (
          <div className="mt-10 text-center">
            <p className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">your diary key</p>
            <p className="mt-2 select-all font-display text-5xl tracking-[0.4em] text-ink">{space.invite_code}</p>
            <p className="mt-4 font-serif italic text-ink-soft">
              Share this Diary Key with the one person you want beside you here.
              They'll enter it from this same screen.
            </p>
            <button
              onClick={() => onReady(space)}
              className="mt-8 rounded-full bg-ink px-6 py-3 font-serif text-paper transition hover:opacity-90"
            >
              Enter the diary
            </button>
          </div>
        ) : mode === "choose" ? (
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <button
              onClick={() => setMode("create")}
              className="rounded-xl border border-ink/10 bg-paper/60 p-6 text-left transition hover:shadow-photo"
            >
              <p className="font-display text-xl text-ink">Begin a new diary</p>
              <p className="mt-1 font-serif text-sm italic text-ink-soft">
                Open the first page. You'll get a Diary Key to share.
              </p>
            </button>
            <button
              onClick={() => setMode("join")}
              className="rounded-xl border border-ink/10 bg-paper/60 p-6 text-left transition hover:shadow-photo"
            >
              <p className="font-display text-xl text-ink">Join with a Diary Key</p>
              <p className="mt-1 font-serif text-sm italic text-ink-soft">
                Step into a diary already started by someone dear.
              </p>
            </button>
          </div>
        ) : mode === "create" ? (
          <div className="mt-10 text-center">
            <p className="font-serif italic text-ink-soft">
              Ready to open the first page? Your Diary Key will appear after.
            </p>
            {err && <p className="mt-3 text-sm text-rose">{err}</p>}
            <div className="mt-6 flex items-center justify-center gap-3">
              <button onClick={() => setMode("choose")} className="text-sm text-ink-soft hover:text-ink">
                back
              </button>
              <button
                onClick={handleCreate}
                disabled={busy}
                className="rounded-full bg-ink px-6 py-3 font-serif text-paper transition hover:opacity-90 disabled:opacity-50"
              >
                {busy ? "Opening the cover…" : "Begin"}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleJoin} className="mt-10 space-y-4">
            <label className="block">
              <span className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">diary key</span>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="ABC123"
                maxLength={8}
                className="mt-1.5 w-full border-b border-ink/15 bg-transparent pb-2 text-center font-display text-3xl tracking-[0.4em] text-ink placeholder:text-ink-soft/40 focus:border-ink/40 focus:outline-none"
              />
            </label>
            {err && <p className="text-sm text-rose">{err}</p>}
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setMode("choose")} className="text-sm text-ink-soft hover:text-ink">
                back
              </button>
              <button
                type="submit"
                disabled={busy || code.length < 4}
                className="rounded-full bg-ink px-6 py-3 font-serif text-paper transition hover:opacity-90 disabled:opacity-50"
              >
                {busy ? "Knocking…" : "Step inside"}
              </button>
            </div>
          </form>
        )}

        <div className="mt-10 text-center">
          <button onClick={onSignOut} className="text-xs uppercase tracking-[0.3em] text-ink-soft/70 hover:text-ink">
            sign out
          </button>
        </div>
      </section>
    </main>
  );
}
