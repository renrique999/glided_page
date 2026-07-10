import { useEffect, useState } from "react";
import { promptForDate } from "@/lib/prompts";

interface Props {
  dateKey: string;
}

/** A quiet daily question whispered above the page. Dismissible per-day. */
export function DailyPrompt({ dateKey }: Props) {
  const [dismissed, setDismissed] = useState(false);
  const storageKey = `between-us:prompt-dismissed:${dateKey}`;

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(storageKey) === "1");
    } catch { /* ignore */ }
  }, [storageKey]);

  if (dismissed) return null;
  const prompt = promptForDate(dateKey);

  return (
    <div className="animate-fade-up mx-auto mb-6 max-w-2xl px-6 text-center">
      <p className="text-[10px] uppercase tracking-[0.3em] text-ink-soft/70">a question for today</p>
      <p className="mt-1 font-hand text-2xl text-ink-soft">{prompt}</p>
      <button
        onClick={() => {
          try { window.localStorage.setItem(storageKey, "1"); } catch { /* ignore */ }
          setDismissed(true);
        }}
        className="mt-1 text-[10px] uppercase tracking-[0.25em] text-ink-soft/50 transition hover:text-ink-soft"
      >
        set aside
      </button>
    </div>
  );
}
