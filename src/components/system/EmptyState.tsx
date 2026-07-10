import type { ReactNode } from "react";

interface Props {
  /** Handwritten eyebrow above the title. */
  eyebrow?: string;
  title: string;
  message?: string;
  /** Optional CTA button. */
  action?: { label: string; onClick: () => void };
  /** Optional custom illustration (SVG/emoji/icon). */
  illustration?: ReactNode;
}

/**
 * Warm, handcrafted empty state. Never "No items found."
 */
export function EmptyState({ eyebrow, title, message, action, illustration }: Props) {
  return (
    <section className="mx-auto flex max-w-md flex-col items-center px-6 py-14 text-center">
      {illustration ? (
        <div aria-hidden className="mb-6 opacity-90">
          {illustration}
        </div>
      ) : (
        <div
          aria-hidden
          className="mb-6 h-14 w-14 rounded-full"
          style={{
            background:
              "radial-gradient(circle at 30% 30%, var(--gold), color-mix(in oklab, var(--gold) 55%, var(--rose)))",
            boxShadow:
              "inset 0 2px 4px rgba(255,255,255,0.35), inset 0 -6px 10px rgba(62,58,54,0.18), 0 8px 18px -8px rgba(62,58,54,0.35)",
          }}
        />
      )}
      {eyebrow && (
        <p className="font-hand text-xl text-ink-soft">{eyebrow}</p>
      )}
      <h3 className="mt-1 font-display text-2xl text-ink text-balance">{title}</h3>
      {message && (
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-soft text-pretty">
          {message}
        </p>
      )}
      {action && (
        <button
          onClick={action.onClick}
          className="mt-7 inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-6 text-sm text-paper transition hover:opacity-90"
        >
          {action.label}
        </button>
      )}
    </section>
  );
}
