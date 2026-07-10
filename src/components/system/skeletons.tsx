/**
 * Skeleton loaders that mimic real surfaces (paper, leather, polaroid, wax).
 * A slow shimmer sweeps across each — never a hard grey rectangle.
 */

const SHIMMER =
  "linear-gradient(100deg, transparent 30%, color-mix(in oklab, var(--paper) 60%, transparent) 45%, transparent 60%)";

const shimmerStyle: React.CSSProperties = {
  backgroundImage: SHIMMER,
  backgroundSize: "220% 100%",
  backgroundRepeat: "no-repeat",
  animation: "skeleton-sweep 2.4s ease-in-out infinite",
};

/** A ruled paper card. Height/width configurable. */
export function PaperSkeleton({
  lines = 6,
  className = "",
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div
      className={`paper-plain relative mx-auto max-w-2xl overflow-hidden rounded p-8 sm:p-12 ${className}`}
      role="status"
      aria-label="Loading page"
    >
      <div className="space-y-3">
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className="h-3 rounded-full"
            style={{
              width: `${72 + ((i * 13) % 22)}%`,
              background:
                "color-mix(in oklab, var(--ink) 8%, transparent)",
            }}
          />
        ))}
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0" style={shimmerStyle} />
    </div>
  );
}

/** A single leather book spine placeholder. */
export function BookSpineSkeleton({ index = 0 }: { index?: number }) {
  const height = 200 + ((index * 11) % 24);
  const width = 46 + ((index * 7) % 8);
  const tilt = ((index * 37) % 5) - 2;
  const hue = 20 + ((index * 47) % 40);
  return (
    <div
      className="relative"
      style={{
        width,
        height,
        transform: `rotate(${tilt}deg)`,
      }}
      aria-hidden
    >
      <div
        className="absolute inset-0 rounded-[3px]"
        style={{
          background: `linear-gradient(90deg, oklch(0.28 0.06 ${hue}), oklch(0.42 0.09 ${hue}) 18%, oklch(0.42 0.09 ${hue}) 82%, oklch(0.28 0.06 ${hue}))`,
          boxShadow:
            "inset 2px 0 3px rgba(0,0,0,0.35), inset -2px 0 3px rgba(0,0,0,0.35)",
        }}
      />
      <div className="absolute inset-0" style={shimmerStyle} />
    </div>
  );
}

/** A row of book spines for the bookshelf loading state. */
export function BookshelfSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="flex flex-wrap items-end justify-center gap-3 px-4 pb-6 sm:gap-4"
      role="status"
      aria-label="Loading library"
    >
      {Array.from({ length: count }).map((_, i) => (
        <BookSpineSkeleton key={i} index={i} />
      ))}
    </div>
  );
}

/** A polaroid placeholder with tape and caption strip. */
export function PolaroidSkeleton({ index = 0 }: { index?: number }) {
  const rotation = ((index * 17) % 9) - 4;
  return (
    <figure
      className="polaroid relative"
      style={{ transform: `rotate(${rotation}deg)` }}
      aria-hidden
    >
      <span className="polaroid-tape absolute -top-3 left-1/2 h-5 w-16 -translate-x-1/2" />
      <div className="polaroid-frame">
        <div className="polaroid-image-wrap relative overflow-hidden">
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(135deg, #e6dfd2 0%, #d9d1c3 100%)",
            }}
          />
          <div className="absolute inset-0" style={shimmerStyle} />
        </div>
        <figcaption className="polaroid-caption">
          <div
            className="mx-auto h-3 w-28 rounded-full"
            style={{
              background: "color-mix(in oklab, var(--ink) 10%, transparent)",
            }}
          />
        </figcaption>
      </div>
    </figure>
  );
}

/** A wax-sealed capsule placeholder. */
export function CapsuleSkeleton() {
  return (
    <div
      className="paper-plain relative mx-auto flex aspect-[3/4] max-w-xs flex-col items-center justify-center rounded p-6"
      role="status"
      aria-label="Loading capsule"
    >
      <div
        className="h-16 w-16 rounded-full"
        style={{
          background:
            "radial-gradient(circle at 35% 35%, #c94a4a, #7a1e1e 70%)",
          boxShadow: "inset 0 -6px 10px rgba(0,0,0,0.35), 0 6px 12px -4px rgba(0,0,0,0.35)",
        }}
      />
      <div
        className="mt-6 h-3 w-24 rounded-full"
        style={{ background: "color-mix(in oklab, var(--ink) 12%, transparent)" }}
      />
      <div className="absolute inset-0 pointer-events-none" style={shimmerStyle} />
    </div>
  );
}

// Inline keyframes for the shimmer sweep — appended once.
if (typeof document !== "undefined" && !document.getElementById("skeleton-sweep-kf")) {
  const style = document.createElement("style");
  style.id = "skeleton-sweep-kf";
  style.textContent = `
    @keyframes skeleton-sweep {
      0%   { background-position: -60% 0; }
      100% { background-position: 160% 0; }
    }
    @media (prefers-reduced-motion: reduce) {
      @keyframes skeleton-sweep { 0%,100% { background-position: 50% 0; } }
    }
  `;
  document.head.appendChild(style);
}
