import { useEffect } from "react";
import type { LocalDraft } from "@/lib/drafts";

interface Props {
  draft: LocalDraft;
  onContinue: () => void;
  onDiscard: () => void;
}

/**
 * Paper-styled recovery dialog shown when an unsynced local draft is found
 * on reopen. Matches the diary aesthetic — no generic modal.
 */
export function DraftRecoveryDialog({ draft, onContinue, onDiscard }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDiscard();
      if (e.key === "Enter") onContinue();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onContinue, onDiscard]);

  const words = draft.body.trim().split(/\s+/).filter(Boolean).length;
  const when = new Date(draft.savedAt).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="draft-recovery-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/20 px-4 backdrop-blur-sm"
    >
      <div
        className="paper-surface relative w-full max-w-md rounded-sm px-8 py-9 text-center shadow-2xl"
        style={{ animation: "page-open 420ms ease-out both" }}
      >
        <p className="font-hand text-2xl text-ink-soft">a page was left open</p>
        <h2
          id="draft-recovery-title"
          className="mt-2 font-display text-2xl text-ink"
        >
          We found an unfinished page.
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          {words > 0
            ? `${words} ${words === 1 ? "word" : "words"} from ${when} — kept safe on this device.`
            : `Some notes from ${when} — kept safe on this device.`}
        </p>
        <div className="mt-6 flex flex-col-reverse items-center gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={onDiscard}
            className="inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm text-ink-soft transition hover:text-ink"
          >
            Discard draft
          </button>
          <button
            onClick={onContinue}
            autoFocus
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-6 text-sm text-paper transition hover:opacity-90"
          >
            Continue writing
          </button>
        </div>
      </div>
    </div>
  );
}
