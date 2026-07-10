import { useState } from "react";
import { updateSpaceCover, type MemorySpace } from "@/lib/space";
import { ambientBackground, timeOfDay } from "@/lib/time-of-day";

const COVERS = [
  { label: "Cognac", value: "#6B4A38" },
  { label: "Oxblood", value: "#5A2A2A" },
  { label: "Forest", value: "#31463A" },
  { label: "Ink", value: "#2A2A34" },
  { label: "Sand", value: "#B39472" },
  { label: "Rose", value: "#8A5057" },
];

const PAPERS: Array<{ key: string; label: string; hint: string }> = [
  { key: "cream", label: "Cream", hint: "warm, slightly ruled" },
  { key: "linen", label: "Linen", hint: "textured, unlined" },
  { key: "ledger", label: "Ledger", hint: "faint blue rules" },
  { key: "midnight", label: "Midnight", hint: "dark paper, pale ink" },
];

const RIBBONS = ["#B94A4A", "#C89898", "#9BB59A", "#D6B77A", "#B6A6CE", "#9CB8D6", "#E6B48A"];

interface Props {
  space: MemorySpace;
  displayName: string;
  onDone: (space: MemorySpace) => void;
  onSkip?: () => void;
}

export function CoverEditor({ space, displayName, onDone, onSkip }: Props) {
  const [title, setTitle] = useState(space.title ?? "");
  const [subtitle, setSubtitle] = useState(space.subtitle ?? "");
  const [dedication, setDedication] = useState(space.dedication ?? "");
  const [coverColor, setCoverColor] = useState(space.cover_color ?? COVERS[0].value);
  const [paperStyle, setPaperStyle] = useState(space.paper_style ?? "cream");
  const [ribbonColor, setRibbonColor] = useState(space.ribbon_color ?? RIBBONS[0]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const tod = timeOfDay();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const saved = await updateSpaceCover(space.id, {
        title: title.trim() || "Between Us",
        subtitle: subtitle.trim() || null,
        dedication: dedication.trim() || null,
        cover_color: coverColor,
        paper_style: paperStyle,
        ribbon_color: ribbonColor,
        first_page_sealed: true,
      });
      onDone(saved);
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Could not save the cover.");
    } finally { setBusy(false); }
  }

  return (
    <main
      className="relative min-h-dvh px-6 py-10"
      style={{ background: ambientBackground(tod) }}
    >
      <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        {/* Live cover preview */}
        <aside className="flex flex-col items-center">
          <p className="mb-4 font-hand text-xl text-ink-soft">your diary</p>
          <div
            className="relative h-72 w-52 rounded-l-[3px] rounded-r-[6px]"
            style={{
              background: `linear-gradient(135deg, ${coverColor} 0%, color-mix(in oklab, ${coverColor} 75%, black) 60%, color-mix(in oklab, ${coverColor} 60%, black) 100%)`,
              boxShadow:
                "inset 0 0 0 1px rgba(255,240,210,0.08), inset 6px 0 12px rgba(0,0,0,0.35), 0 30px 50px -20px rgba(62,58,54,0.55)",
            }}
          >
            <div className="absolute inset-y-0 left-0 w-2 rounded-l-[3px] bg-black/30" />
            <div
              className="absolute left-1/2 top-1/2 w-[85%] -translate-x-1/2 -translate-y-1/2 text-center"
              style={{ color: "oklch(0.85 0.07 80)" }}
            >
              <div className="font-display text-xl italic leading-tight">{title || "Untitled"}</div>
              {subtitle && <div className="mt-1 font-hand text-sm opacity-80">{subtitle}</div>}
              <div className="mt-3 text-[9px] uppercase tracking-[0.4em] opacity-70">diary</div>
            </div>
            <div
              aria-hidden
              className="absolute -bottom-6 right-8 h-12 w-3"
              style={{ background: ribbonColor, boxShadow: "0 2px 4px rgba(0,0,0,0.3)" }}
            />
          </div>
          <p className="mt-8 font-serif text-xs italic text-ink-soft">
            {PAPERS.find((p) => p.key === paperStyle)?.hint}
          </p>
        </aside>

        <form onSubmit={submit} className="paper-plain rounded-2xl px-8 py-8 shadow-photo">
          <header>
            <p className="font-hand text-2xl text-ink-soft">every diary is different</p>
            <h1 className="mt-1 font-display text-3xl text-ink">Design the cover</h1>
          </header>

          <label className="mt-6 block">
            <span className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">title</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Between Us"
              maxLength={40}
              className="mt-1.5 w-full border-b border-ink/15 bg-transparent pb-2 font-display text-2xl text-ink placeholder:italic placeholder:text-ink-soft/50 focus:border-ink/40 focus:outline-none"
            />
          </label>

          <label className="mt-5 block">
            <span className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">subtitle <span className="lowercase italic opacity-60">(optional)</span></span>
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Volume One"
              maxLength={60}
              className="mt-1.5 w-full border-b border-ink/15 bg-transparent pb-2 font-hand text-xl text-ink placeholder:italic placeholder:text-ink-soft/50 focus:border-ink/40 focus:outline-none"
            />
          </label>

          <label className="mt-5 block">
            <span className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">dedication <span className="lowercase italic opacity-60">(sealed on the first page)</span></span>
            <textarea
              value={dedication}
              onChange={(e) => setDedication(e.target.value)}
              placeholder="For every ordinary day that became unforgettable."
              rows={3}
              maxLength={240}
              className="mt-1.5 w-full resize-none border-b border-ink/15 bg-transparent pb-2 font-serif text-lg italic text-ink placeholder:text-ink-soft/50 focus:border-ink/40 focus:outline-none"
            />
          </label>

          <div className="mt-6">
            <p className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">leather</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {COVERS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCoverColor(c.value)}
                  aria-label={c.label}
                  className={`h-9 w-9 rounded-md transition ${coverColor === c.value ? "ring-2 ring-offset-2 ring-ink/40" : ""}`}
                  style={{ background: c.value }}
                />
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">paper</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PAPERS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPaperStyle(p.key)}
                  className={`rounded-full border px-3 py-1 text-sm font-serif transition ${
                    paperStyle === p.key ? "border-ink/40 bg-ink/5 text-ink" : "border-ink/10 text-ink-soft hover:border-ink/25"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="text-[10px] uppercase tracking-[0.3em] text-ink-soft">ribbon</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {RIBBONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setRibbonColor(c)}
                  aria-label="Ribbon color"
                  className={`h-7 w-4 rounded-b transition ${ribbonColor === c ? "ring-2 ring-offset-2 ring-ink/40" : ""}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>

          <p className="mt-6 font-serif text-xs italic text-ink-soft">
            Created by <span className="font-hand text-base not-italic text-ink">{displayName || "you"}</span>
            {" · "}
            {new Date(space.created_at ?? Date.now()).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
          </p>

          {err && <p className="mt-3 text-sm text-rose">{err}</p>}

          <div className="mt-6 flex items-center justify-between">
            {onSkip && (
              <button type="button" onClick={onSkip} className="text-xs uppercase tracking-[0.25em] text-ink-soft hover:text-ink">
                do this later
              </button>
            )}
            <button
              type="submit"
              disabled={busy}
              className="ml-auto rounded-full bg-ink px-6 py-3 font-serif text-paper transition hover:opacity-90 disabled:opacity-50"
            >
              {busy ? "Sealing the cover…" : "Seal the cover"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
