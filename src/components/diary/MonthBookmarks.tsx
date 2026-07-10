interface Bookmark {
  date: string;
  label: string;
}

interface Props {
  bookmarks: Bookmark[];
  onJump: (date: string) => void;
}

const RIBBON_COLORS = [
  "var(--rose)",
  "var(--sage)",
  "var(--gold)",
  "var(--lavender)",
  "var(--sky)",
  "var(--peach)",
  "var(--rose)",
];

/**
 * Fabric ribbon bookmarks that cascade down the fore-edge of the book.
 * Each ribbon sways gently with a per-index delay to avoid mechanical uniformity.
 */
export function MonthBookmarks({ bookmarks, onJump }: Props) {
  if (bookmarks.length === 0) return null;

  return (
    <ul
      aria-label="Jump to a month"
      className="pointer-events-none absolute right-0 top-16 hidden -mr-2 flex-col gap-2.5 md:flex"
    >
      {bookmarks.map((b, i) => {
        const color = RIBBON_COLORS[i % RIBBON_COLORS.length];
        return (
          <li key={b.date} className="pointer-events-auto">
            <button
              onClick={() => onJump(b.date)}
              title={`Jump to ${b.label}`}
              aria-label={`Jump to ${b.label}`}
              className="ribbon-btn group flex items-center gap-2 focus-visible:outline-none"
            >
              <span className="font-hand text-sm text-ink-soft opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                {b.label}
              </span>
              <span
                className="ribbon-fabric"
                style={
                  {
                    "--ribbon": color,
                    animationDelay: `${(i * 0.6).toFixed(2)}s`,
                  } as React.CSSProperties
                }
              />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
