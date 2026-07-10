import { useEffect, useState } from "react";

export interface NoticeContent {
  id: string;
  title: string;
  body?: string;
}

interface Props {
  notice: NoticeContent | null;
  onDismiss: () => void;
}

/**
 * Elegant diary-style notification — slides in like a folded note pinned to the page.
 * Replaces generic toasts. Auto-dismisses after ~6s.
 */
export function DiaryNotice({ notice, onDismiss }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!notice) return;
    setVisible(true);
    const t = setTimeout(() => {
      setVisible(false);
      setTimeout(onDismiss, 400);
    }, 6000);
    return () => clearTimeout(t);
  }, [notice, onDismiss]);

  if (!notice) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed left-1/2 top-6 z-50 w-[min(360px,calc(100vw-2rem))] -translate-x-1/2 transition-all duration-500 ${
        visible ? "translate-y-0 opacity-100" : "-translate-y-6 opacity-0"
      }`}
    >
      <div
        className="pointer-events-auto relative overflow-hidden rounded-md px-5 py-4"
        style={{
          background:
            "linear-gradient(180deg, #FFFDF7 0%, #F8F1E0 100%)",
          boxShadow:
            "0 14px 30px -10px rgba(62,58,54,0.35), 0 2px 0 rgba(255,255,255,0.7) inset",
          border: "1px solid rgba(62,58,54,0.10)",
        }}
      >
        {/* a little washi-tape detail */}
        <span
          aria-hidden
          className="absolute -top-2 left-1/2 h-4 w-20 -translate-x-1/2 rounded-[2px]"
          style={{
            background: "color-mix(in oklab, var(--rose) 70%, white)",
            opacity: 0.7,
            boxShadow: "0 2px 4px rgba(0,0,0,0.06)",
          }}
        />
        <div className="flex items-start gap-3">
          <span className="mt-0.5 font-display text-xl text-ink-soft" aria-hidden>
            📖
          </span>
          <div className="flex-1">
            <p className="font-display text-lg leading-tight text-ink">{notice.title}</p>
            {notice.body && (
              <p className="mt-1 font-serif text-sm italic text-ink-soft">{notice.body}</p>
            )}
          </div>
          <button
            onClick={() => {
              setVisible(false);
              setTimeout(onDismiss, 400);
            }}
            aria-label="Dismiss"
            className="text-ink-soft transition hover:text-ink"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
}
