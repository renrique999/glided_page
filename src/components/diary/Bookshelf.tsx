import { useEffect, useMemo, useRef, useState } from "react";
import { ambientBackground, isNight, timeOfDay } from "@/lib/time-of-day";
import { fetchJournalYears, landingDateForYear, leatherFor, type JournalYear } from "@/lib/bookshelf";

interface Props {
  spaceId: string;
  spaceTitle?: string;
  customTitles?: Record<number, string>; // optional per-year custom titles
  onOpenYear: (year: JournalYear, landingDate: string) => void;
}

/** Deterministic pseudo-random so SSR + client agree. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

const DEFAULT_TITLES: Record<number, string> = {};

export function Bookshelf({ spaceId, spaceTitle, customTitles = DEFAULT_TITLES, onOpenYear }: Props) {
  const [years, setYears] = useState<JournalYear[] | null>(null);
  const [selecting, setSelecting] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const cursorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    let cancel = false;
    fetchJournalYears(spaceId)
      .then((y) => {
        if (!cancel) setYears(y);
      })
      .catch((e) => console.error("bookshelf load failed", e));
    return () => {
      cancel = true;
    };
  }, [spaceId]);

  const tod = mounted ? timeOfDay() : "morning";
  const night = isNight(tod);

  const particles = useMemo(() => {
    const r = seeded(night ? 91 : 47);
    const count = 22;
    return Array.from({ length: count }, () => ({
      left: r() * 100,
      top: r() * 90,
      delay: r() * 14,
      duration: 20 + r() * 18,
      size: 1 + r() * 2,
    }));
  }, [night]);

  function handleSelect(y: JournalYear) {
    setSelecting(y.year);
    setTimeout(() => onOpenYear(y, landingDateForYear(y)), 950);
  }

  // Dust reacts to cursor via a CSS variable moved by mouse position.
  function handleMove(e: React.MouseEvent) {
    if (!cursorRef.current) return;
    const rect = cursorRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    cursorRef.current.style.setProperty("--cx", `${x}%`);
    cursorRef.current.style.setProperty("--cy", `${y}%`);
  }

  return (
    <main
      className="relative min-h-dvh overflow-hidden"
      style={{ background: ambientBackground(tod) }}
      onMouseMove={handleMove}
    >
      {/* Warm room lighting */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: night
            ? "radial-gradient(ellipse at 20% 15%, rgba(240, 210, 150, 0.28), transparent 55%), radial-gradient(ellipse at 85% 90%, rgba(160, 170, 220, 0.12), transparent 60%)"
            : "radial-gradient(ellipse at 15% 10%, rgba(255, 232, 180, 0.55), transparent 55%), radial-gradient(ellipse at 90% 85%, rgba(255, 210, 160, 0.20), transparent 60%)",
        }}
      />

      {/* Cursor-reactive dust cone */}
      <div
        ref={cursorRef}
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at var(--cx, 50%) var(--cy, 40%), rgba(255, 230, 180, 0.08), transparent 22%)",
          transition: "background 0.3s ease",
        }}
      />

      {/* Floating dust */}
      {mounted && (
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {particles.map((p, i) => (
            <span
              key={i}
              className="absolute rounded-full"
              style={{
                left: `${p.left}%`,
                top: `${p.top}%`,
                width: p.size,
                height: p.size,
                background: night
                  ? "rgba(220, 220, 255, 0.55)"
                  : "rgba(230, 205, 165, 0.75)",
                animation: `float-dust ${p.duration}s linear ${p.delay}s infinite`,
                filter: "blur(0.5px)",
              }}
            />
          ))}
        </div>
      )}

      <section className="relative mx-auto flex min-h-dvh max-w-6xl flex-col items-center px-4 py-14 sm:px-8">
        <header className="mb-10 text-center">
          <p className="animate-fade-up font-hand text-xl text-ink-soft" style={{ animationDelay: "0.05s" }}>
            {night ? "a quiet library, after hours" : "welcome to your library"}
          </p>
          <h1
            className="animate-fade-up mt-2 font-display text-5xl tracking-tight sm:text-6xl"
            style={{ animationDelay: "0.25s", color: night ? "#F4ECDC" : "var(--ink)" }}
          >
            {spaceTitle ?? "Between Us"}
          </h1>
          <p
            className="animate-fade-up mt-3 font-serif text-base italic text-ink-soft"
            style={{ animationDelay: "0.45s" }}
          >
            Every year, a new volume.
          </p>
        </header>

        {years === null ? (
          <p className="mt-20 font-hand text-2xl text-ink-soft">dusting the shelves…</p>
        ) : (
          <Shelf
            years={years}
            customTitles={customTitles}
            selecting={selecting}
            onSelect={handleSelect}
          />
        )}
      </section>
    </main>
  );
}

function Shelf({
  years,
  customTitles,
  selecting,
  onSelect,
}: {
  years: JournalYear[];
  customTitles: Record<number, string>;
  selecting: number | null;
  onSelect: (y: JournalYear) => void;
}) {
  return (
    <div className="relative w-full">
      {/* Wooden back panel */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-8 bottom-0 rounded-md"
        style={{
          background:
            "linear-gradient(180deg, #3a271b 0%, #4a3020 40%, #5a3a24 100%), repeating-linear-gradient(90deg, rgba(0,0,0,0.05) 0 2px, transparent 2px 60px)",
          boxShadow:
            "inset 0 12px 30px rgba(0,0,0,0.55), inset 0 -8px 20px rgba(0,0,0,0.4), 0 30px 60px -20px rgba(0,0,0,0.5)",
        }}
      />
      {/* Wood grain overlay */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-8 bottom-0 rounded-md opacity-40 mix-blend-overlay"
        style={{
          background:
            "repeating-linear-gradient(88deg, rgba(255,220,180,0.08) 0 1px, transparent 1px 7px), repeating-linear-gradient(92deg, rgba(30,15,5,0.15) 0 1px, transparent 1px 23px)",
        }}
      />

      <div className="relative pt-10 pb-2">
        <ul
          role="list"
          aria-label="Yearly journals"
          className="flex flex-wrap items-end justify-center gap-3 px-4 pb-6 sm:gap-4"
        >
          {years.map((y) => (
            <li key={y.year}>
              <BookSpine
                year={y}
                customTitle={customTitles[y.year]}
                lifting={selecting === y.year}
                dimmed={selecting !== null && selecting !== y.year}
                onSelect={() => onSelect(y)}
              />
            </li>
          ))}
        </ul>

        {/* Shelf plank */}
        <div
          aria-hidden
          className="mx-2 h-6 rounded-sm"
          style={{
            background:
              "linear-gradient(180deg, #6b4526 0%, #4a2e18 100%), repeating-linear-gradient(90deg, rgba(0,0,0,0.08) 0 3px, transparent 3px 90px)",
            boxShadow:
              "inset 0 2px 4px rgba(255,220,180,0.15), inset 0 -3px 6px rgba(0,0,0,0.5), 0 8px 16px rgba(0,0,0,0.35)",
          }}
        />
        <div
          aria-hidden
          className="mx-6 h-3 -mt-1 rounded-b-md opacity-70"
          style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35), transparent)" }}
        />
      </div>
    </div>
  );
}

function BookSpine({
  year,
  customTitle,
  lifting,
  dimmed,
  onSelect,
}: {
  year: JournalYear;
  customTitle?: string;
  lifting: boolean;
  dimmed: boolean;
  onSelect: () => void;
}) {
  const palette = leatherFor(year.year);
  const isEmpty = year.count === 0;
  const tilt = ((year.year * 37) % 5) - 2; // -2..+2 deg subtle imperfection
  const height = 200 + ((year.year * 11) % 24); // 200..224px varied heights
  const width = 46 + ((year.year * 7) % 8); // 46..53px

  return (
    <button
      onClick={onSelect}
      aria-label={`Open journal for ${year.year}${customTitle ? `, titled ${customTitle}` : ""}, ${year.count} ${year.count === 1 ? "memory" : "memories"}`}
      className={`book-spine group relative block focus-visible:outline-none ${
        lifting ? "book-lifting" : ""
      } ${dimmed ? "opacity-30 blur-[1px]" : ""}`}
      style={{
        width,
        height,
        transform: `rotate(${tilt}deg)`,
        transition: "opacity 0.5s ease, filter 0.5s ease",
      }}
    >
      {/* Cast shadow that grows on lift */}
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-2 left-1/2 h-3 -translate-x-1/2 rounded-[50%] bg-black/50 blur-md transition-all duration-300 group-hover:h-4"
        style={{ width: width * 1.15 }}
      />

      {/* Leather spine */}
      <span
        aria-hidden
        className="absolute inset-0 rounded-[3px]"
        style={{
          background: `linear-gradient(90deg, ${palette.accent} 0%, ${palette.cover} 18%, ${palette.cover} 82%, ${palette.accent} 100%)`,
          boxShadow:
            "inset 0 0 0 1px rgba(255,235,200,0.06), inset 2px 0 3px rgba(0,0,0,0.35), inset -2px 0 3px rgba(0,0,0,0.35), inset 0 4px 6px rgba(255,235,200,0.08), inset 0 -6px 8px rgba(0,0,0,0.4)",
        }}
      />

      {/* Leather grain */}
      <span
        aria-hidden
        className="absolute inset-0 rounded-[3px] opacity-40 mix-blend-overlay"
        style={{
          background:
            "repeating-radial-gradient(circle at 30% 20%, rgba(255,220,180,0.15) 0 1px, transparent 1px 4px), repeating-radial-gradient(circle at 70% 60%, rgba(30,15,5,0.2) 0 1px, transparent 1px 5px)",
        }}
      />

      {/* Gold bands */}
      <span aria-hidden className="absolute inset-x-1 top-6 h-px bg-[color:var(--gold,#c9a24d)] opacity-70" />
      <span aria-hidden className="absolute inset-x-1 top-8 h-px bg-[color:var(--gold,#c9a24d)] opacity-50" />
      <span aria-hidden className="absolute inset-x-1 bottom-10 h-px bg-[color:var(--gold,#c9a24d)] opacity-70" />
      <span aria-hidden className="absolute inset-x-1 bottom-12 h-px bg-[color:var(--gold,#c9a24d)] opacity-50" />

      {/* Gold embossed year (vertical) */}
      <span
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-display text-base tracking-[0.35em]"
        style={{
          writingMode: "vertical-rl",
          transform: "translate(-50%, -50%) rotate(180deg)",
          color: "#e6c979",
          textShadow: "0 1px 0 rgba(0,0,0,0.55), 0 0 6px rgba(230,201,121,0.35)",
        }}
      >
        {year.year}
      </span>

      {/* Small flower decoration near the top */}
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        className="absolute left-1/2 top-3 h-3 w-3 -translate-x-1/2 opacity-80"
        style={{ color: "#e6c979" }}
      >
        <g fill="currentColor">
          <circle cx="10" cy="6" r="1.6" />
          <circle cx="14" cy="10" r="1.6" />
          <circle cx="10" cy="14" r="1.6" />
          <circle cx="6" cy="10" r="1.6" />
          <circle cx="10" cy="10" r="1.4" fill="#3a1e0a" />
        </g>
      </svg>

      {/* Custom title (bottom, tiny) */}
      {customTitle && (
        <span
          className="absolute inset-x-1 bottom-3 text-center font-hand text-[9px] leading-tight"
          style={{ color: "#e6c979", textShadow: "0 1px 0 rgba(0,0,0,0.55)" }}
        >
          {customTitle}
        </span>
      )}

      {/* Cloth bookmark ribbon — only if the journal has entries */}
      {!isEmpty && (
        <span
          aria-hidden
          className="ribbon-sway absolute -bottom-6 left-1/2 h-8 w-2 -translate-x-1/2"
          style={{
            background: `linear-gradient(180deg, ${palette.ribbon} 0%, color-mix(in oklab, ${palette.ribbon} 70%, black) 100%)`,
            boxShadow: "0 2px 3px rgba(0,0,0,0.35)",
            clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)",
            transformOrigin: "top center",
          }}
        />
      )}

      {/* Aged top edge */}
      <span
        aria-hidden
        className="absolute inset-x-0 -top-[3px] h-[3px] rounded-t-[2px]"
        style={{
          background: "linear-gradient(180deg, #d6b98a 0%, #a78654 100%)",
          boxShadow: "inset 0 1px 0 rgba(255,240,210,0.4)",
        }}
      />

      {/* Hover label — appears above */}
      <span className="pointer-events-none absolute left-1/2 -top-9 -translate-x-1/2 whitespace-nowrap rounded-full bg-paper/95 px-3 py-1 font-hand text-xs text-ink opacity-0 shadow-photo transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
        {isEmpty ? "Waiting to be written." : `${year.count} ${year.count === 1 ? "memory" : "memories"}`}
      </span>
    </button>
  );
}
