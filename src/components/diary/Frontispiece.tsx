import type { MemorySpace, PartnerProfile } from "@/lib/space";
import { MemoryCounter } from "./MemoryCounter";

interface Props {
  space: MemorySpace;
  creator: PartnerProfile | null;
  memoryCount: number;
  onOpen: () => void;
}

/**
 * The un-editable first page: title, date, created-by, dedication.
 * Rendered as a two-page spread before any diary entry.
 */
export function Frontispiece({ space, creator, memoryCount, onOpen }: Props) {
  const created = new Date(space.created_at ?? Date.now()).toLocaleDateString(undefined, {
    month: "long", day: "numeric", year: "numeric",
  });
  return (
    <div
      className="mx-auto grid max-w-6xl grid-cols-1 overflow-hidden rounded-2xl md:grid-cols-2"
      style={{
        boxShadow:
          "0 1px 0 rgba(255,255,255,0.6) inset, 0 30px 80px -30px rgba(62,58,54,0.45), 0 80px 120px -60px rgba(62,58,54,0.30)",
      }}
    >
      {/* Left: title page */}
      <section className="paper-plain relative flex flex-col items-center justify-center px-8 py-16 text-center">
        <p className="text-[10px] uppercase tracking-[0.4em] text-ink-soft">a shared diary</p>
        <h1 className="mt-6 font-display text-5xl italic leading-tight text-ink">
          {space.title || "Between Us"}
        </h1>
        {space.subtitle && (
          <p className="mt-3 font-hand text-2xl text-ink-soft">{space.subtitle}</p>
        )}
        <div
          aria-hidden
          className="mt-8 h-px w-24"
          style={{ background: "color-mix(in oklab, var(--ink) 20%, transparent)" }}
        />
        <p className="mt-6 font-serif italic text-ink-soft">Begun on {created}</p>
        {creator && (
          <p className="mt-1 font-serif italic text-ink-soft">
            by <span className="font-hand text-lg not-italic text-ink">{creator.nickname || creator.display_name}</span>
          </p>
        )}
      </section>

      {/* Right: dedication + counter + enter */}
      <section
        className="paper-plain relative flex flex-col items-center justify-center px-8 py-16 text-center"
        style={{ borderLeft: "1px solid color-mix(in oklab, var(--ink) 8%, transparent)" }}
      >
        {space.dedication ? (
          <>
            <p className="text-[10px] uppercase tracking-[0.4em] text-ink-soft">dedication</p>
            <blockquote className="mt-6 max-w-sm font-serif text-2xl italic leading-relaxed text-ink">
              "{space.dedication}"
            </blockquote>
          </>
        ) : (
          <p className="max-w-sm font-serif text-2xl italic leading-relaxed text-ink-soft">
            Every page here is a small, quiet forever.
          </p>
        )}

        <div className="mt-10">
          <MemoryCounter count={memoryCount} className="font-serif text-lg italic text-ink-soft" />
        </div>

        <button
          onClick={onOpen}
          className="mt-10 rounded-full bg-ink px-6 py-3 font-serif text-paper transition hover:opacity-90"
        >
          Turn the page →
        </button>
      </section>
    </div>
  );
}
