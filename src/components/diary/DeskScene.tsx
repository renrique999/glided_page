import { useEffect, useMemo, useState } from "react";
import { ambientBackground, isNight, timeOfDay } from "@/lib/time-of-day";

// Deterministic pseudo-random so SSR + client agree (avoids hydration mismatch)
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/** Cinematic opening scene: warm desk, notebook, time-aware lighting. */
interface DeskSceneProps {
  onOpen: () => void;
  coverColor?: string;
  ribbonColor?: string;
  title?: string;
  subtitle?: string;
  memoryCount?: number;
}

/** Cinematic opening scene: warm desk, notebook, time-aware lighting. */
export function DeskScene({ onOpen, coverColor, ribbonColor, title, subtitle, memoryCount }: DeskSceneProps) {
  const [stage, setStage] = useState<"resting" | "opening">("resting");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Compute time-of-day only after mount to keep SSR HTML neutral.
  const tod = mounted ? timeOfDay() : "morning";
  const night = isNight(tod);

  // Particles: deterministic seed
  const particles = useMemo(() => {
    const r = seeded(night ? 7 : 13);
    const count = night ? 28 : 18;
    return Array.from({ length: count }, () => ({
      left: r() * 100,
      top: r() * 60,
      delay: r() * 12,
      duration: 18 + r() * 16,
      size: 1 + r() * 2.5,
    }));
  }, [night]);

  useEffect(() => {
    if (stage !== "opening") return;
    const t = setTimeout(onOpen, 1300);
    return () => clearTimeout(t);
  }, [stage, onOpen]);

  return (
    <main
      className="relative min-h-dvh overflow-hidden"
      style={{ background: ambientBackground(tod) }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: night
            ? "radial-gradient(ellipse at 75% 12%, rgba(220, 220, 255, 0.18), transparent 55%)"
            : "radial-gradient(ellipse at 78% -10%, rgba(255, 230, 180, 0.55), transparent 55%)",
        }}
      />

      {mounted && (
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {night
            ? particles.map((p, i) => (
                <span
                  key={i}
                  className="absolute rounded-full bg-white"
                  style={{
                    left: `${p.left}%`,
                    top: `${p.top}%`,
                    width: p.size,
                    height: p.size,
                    opacity: 0.6,
                    animation: `twinkle ${4 + p.delay}s ease-in-out ${p.delay}s infinite`,
                    filter: "blur(0.3px)",
                  }}
                />
              ))
            : particles.map((p, i) => (
                <span
                  key={i}
                  className="absolute bottom-[-10px] rounded-full"
                  style={{
                    left: `${p.left}%`,
                    width: p.size,
                    height: p.size,
                    background: "rgba(216, 195, 165, 0.7)",
                    animation: `float-dust ${p.duration}s linear ${p.delay}s infinite`,
                    filter: "blur(0.5px)",
                  }}
                />
              ))}
        </div>
      )}

      <section
        className={`relative mx-auto flex min-h-dvh max-w-3xl flex-col items-center justify-center px-6 text-center ${
          stage === "opening" ? "animate-scene-zoom" : ""
        }`}
      >
        <p
          className="animate-fade-up font-hand text-2xl"
          style={{
            animationDelay: "0.1s",
            color: night ? "rgba(230, 220, 240, 0.7)" : "var(--ink-soft)",
          }}
        >
          {night ? "good evening" : "welcome back"}
        </p>
        <h1
          className="animate-fade-up mt-2 font-display text-6xl tracking-tight sm:text-7xl md:text-8xl"
          style={{
            animationDelay: "0.35s",
            color: night ? "#F4ECDC" : "var(--ink)",
          }}
        >
          Between Us
        </h1>
        <p
          className="animate-fade-up mt-6 max-w-md font-serif text-lg italic sm:text-xl"
          style={{
            animationDelay: "0.7s",
            color: night ? "rgba(230, 220, 240, 0.75)" : "var(--ink-soft)",
          }}
        >
          Every page holds a memory.
        </p>

        <div
          className="animate-fade-up mt-16"
          style={{ animationDelay: "1s", perspective: "1800px" }}
        >
          <button
            onClick={() => stage === "resting" && setStage("opening")}
            aria-label="Open the diary"
            className="group relative block focus:outline-none"
          >
            <div
              aria-hidden
              className="absolute -bottom-6 left-1/2 h-8 w-72 -translate-x-1/2 rounded-[50%] bg-black/30 blur-2xl"
            />

            <div className="relative h-56 w-72">
              <div
                aria-hidden
                className="absolute inset-0 rounded-[5px]"
                style={{
                  background: "linear-gradient(180deg, #FFFDF9 0%, #F6F0E4 100%)",
                  boxShadow:
                    "inset 0 0 0 1px rgba(62,58,54,0.06), inset 0 0 30px rgba(62,58,54,0.08)",
                }}
              >
                <div className="absolute inset-y-3 left-1/2 w-px bg-ink/10" />
              </div>

              <div
                className={`absolute inset-0 origin-left rounded-[6px] rounded-l-[3px] ${
                  stage === "resting"
                    ? "animate-breathe transition-transform duration-700 ease-out group-hover:-translate-y-1 group-hover:rotate-[-0.5deg]"
                    : "animate-cover-open"
                }`}
                style={{
                  background: coverColor
                    ? `linear-gradient(135deg, ${coverColor} 0%, color-mix(in oklab, ${coverColor} 75%, black) 60%, color-mix(in oklab, ${coverColor} 55%, black) 100%)`
                    : "linear-gradient(135deg, oklch(0.42 0.045 50) 0%, oklch(0.32 0.040 45) 60%, oklch(0.28 0.035 40) 100%)",
                  boxShadow:
                    "inset 0 0 0 1px rgba(255,240,210,0.08), inset 6px 0 12px rgba(0,0,0,0.35), 0 30px 50px -20px rgba(62,58,54,0.55)",
                  backfaceVisibility: "hidden",
                }}
              >
                <div className="absolute inset-y-0 left-0 w-2 rounded-l-[3px] bg-black/30" />
                <div
                  className="absolute left-1/2 top-1/2 w-[85%] -translate-x-1/2 -translate-y-1/2 text-center"
                  style={{ color: "oklch(0.85 0.07 80)" }}
                >
                  <div className="font-display text-xl italic tracking-wide">{title ?? "Between Us"}</div>
                  {subtitle && <div className="mt-1 font-hand text-sm opacity-80">{subtitle}</div>}
                  <div className="mt-1 text-[10px] uppercase tracking-[0.4em] opacity-70">diary</div>
                </div>
                <div
                  aria-hidden
                  className="absolute -bottom-6 right-8 h-12 w-3"
                  style={{
                    background: ribbonColor ?? "oklch(0.55 0.12 25)",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
                  }}
                />
              </div>
            </div>

            <span
              className="mt-10 inline-block rounded-full border px-7 py-2.5 font-serif text-base tracking-wide backdrop-blur transition group-hover:shadow-photo"
              style={{
                background: night ? "rgba(40, 36, 50, 0.5)" : "rgba(255, 253, 249, 0.7)",
                borderColor: night ? "rgba(230, 220, 240, 0.2)" : "rgba(62, 58, 54, 0.15)",
                color: night ? "#F4ECDC" : "var(--ink)",
              }}
            >
              Open Diary
            </span>
          </button>
        </div>

        <p
          className="animate-fade-up mt-10 text-xs uppercase tracking-[0.3em]"
          style={{
            animationDelay: "1.4s",
            color: night ? "rgba(230, 220, 240, 0.4)" : "rgba(111, 106, 99, 0.6)",
          }}
        >
          {tod === "golden" ? "the golden hour" : tod === "night" ? "after the day" : "press to begin"}
        </p>

        {typeof memoryCount === "number" && (
          <p
            className="animate-fade-up mt-4 font-serif text-base italic"
            style={{
              animationDelay: "1.6s",
              color: night ? "rgba(230, 220, 240, 0.6)" : "var(--ink-soft)",
            }}
          >
            {memoryCount === 0
              ? "No memories yet — tonight is a good night to write the first."
              : `You have preserved ${memoryCount} ${memoryCount === 1 ? "memory" : "memories"} together.`}
          </p>
        )}
      </section>
    </main>
  );
}
