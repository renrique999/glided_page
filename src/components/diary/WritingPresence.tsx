interface Props {
  name: string | null;
  visible: boolean;
}

/** "✍️ Ricky is writing…" — subtle, fades away when idle. */
export function WritingPresence({ name, visible }: Props) {
  if (!name) return null;
  return (
    <div
      className={`pointer-events-none flex items-center gap-2 font-hand text-lg text-ink-soft transition-opacity duration-700 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      aria-live="polite"
    >
      <span aria-hidden>✍️</span>
      <span>{name} is writing</span>
      <span className="inline-flex gap-0.5">
        <span className="inline-block h-1 w-1 animate-pulse rounded-full bg-ink-soft" style={{ animationDelay: "0ms" }} />
        <span className="inline-block h-1 w-1 animate-pulse rounded-full bg-ink-soft" style={{ animationDelay: "200ms" }} />
        <span className="inline-block h-1 w-1 animate-pulse rounded-full bg-ink-soft" style={{ animationDelay: "400ms" }} />
      </span>
    </div>
  );
}
