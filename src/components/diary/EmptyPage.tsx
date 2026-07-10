interface Props {
  variant?: "today" | "past" | "future";
  authorLabel?: string;
}

/**
 * Hand-drawn empty-state illustration: fountain pen resting on a page,
 * a pressed flower stem, and a warm shaft of light. Uses currentColor + ink tokens.
 */
export function EmptyPage({ variant = "past", authorLabel }: Props) {
  const line =
    variant === "future"
      ? "This page hasn't been written yet."
      : variant === "today"
        ? `Waiting for ${authorLabel ?? "their"} page to be preserved…`
        : `${authorLabel ?? "This day"} was left unwritten.`;

  const whisper =
    variant === "future"
      ? "A blank page is tomorrow, waiting to happen."
      : variant === "today"
        ? "The ink is still warm on their side."
        : "Some days rest quietly, unspoken.";

  return (
    <div className="animate-fade-up mt-12 flex flex-col items-center px-6 text-center">
      <svg
        viewBox="0 0 220 160"
        className="h-32 w-56 opacity-80"
        role="img"
        aria-label="A fountain pen resting beside a pressed flower on an open page"
      >
        <defs>
          <radialGradient id="sunbeam" cx="80%" cy="15%" r="65%">
            <stop offset="0%" stopColor="rgba(255, 224, 170, 0.55)" />
            <stop offset="100%" stopColor="rgba(255, 224, 170, 0)" />
          </radialGradient>
          <linearGradient id="ink" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="var(--ink)" stopOpacity="0.85" />
            <stop offset="1" stopColor="var(--ink)" stopOpacity="0.55" />
          </linearGradient>
        </defs>

        {/* Warm sunlight */}
        <rect x="0" y="0" width="220" height="160" fill="url(#sunbeam)" />

        {/* Page baseline */}
        <path
          d="M18 118 Q110 108 202 118"
          stroke="var(--ink)"
          strokeOpacity="0.18"
          strokeWidth="0.8"
          fill="none"
        />
        <path
          d="M28 130 Q110 122 192 130"
          stroke="var(--ink)"
          strokeOpacity="0.10"
          strokeWidth="0.6"
          fill="none"
        />

        {/* Pressed flower stem */}
        <g transform="translate(38, 60) rotate(-14)">
          <path
            d="M0 60 C 4 40, 10 22, 18 8"
            stroke="var(--sage)"
            strokeWidth="1.2"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M8 34 C 2 30, -2 26, -4 22" stroke="var(--sage)" strokeWidth="1" fill="none" strokeLinecap="round" />
          <path d="M12 22 C 18 20, 22 18, 26 14" stroke="var(--sage)" strokeWidth="1" fill="none" strokeLinecap="round" />
          {/* petals */}
          <ellipse cx="18" cy="6" rx="4.5" ry="2.5" fill="var(--rose)" opacity="0.6" transform="rotate(-30 18 6)" />
          <ellipse cx="20" cy="4" rx="4" ry="2.2" fill="var(--rose)" opacity="0.5" transform="rotate(30 20 4)" />
          <ellipse cx="22" cy="8" rx="3.8" ry="2" fill="var(--peach)" opacity="0.6" transform="rotate(70 22 8)" />
          <circle cx="20" cy="6" r="1.4" fill="var(--gold)" opacity="0.9" />
        </g>

        {/* Fountain pen */}
        <g transform="translate(70, 92) rotate(-8)">
          {/* barrel */}
          <rect x="0" y="0" width="110" height="10" rx="5" fill="url(#ink)" />
          <rect x="70" y="1.5" width="6" height="7" fill="var(--gold)" opacity="0.85" />
          {/* section */}
          <path d="M110 0 L 122 5 L 110 10 Z" fill="var(--ink)" opacity="0.9" />
          {/* nib */}
          <path d="M122 5 L 138 4.2 L 140 5 L 138 5.8 Z" fill="var(--gold)" opacity="0.95" />
          <path d="M128 5 L 138 5" stroke="var(--ink)" strokeWidth="0.4" opacity="0.6" />
          {/* cap ring */}
          <rect x="4" y="-0.5" width="2" height="11" fill="var(--gold)" opacity="0.8" />
          {/* soft shadow */}
          <ellipse cx="70" cy="16" rx="60" ry="2.2" fill="var(--ink)" opacity="0.12" />
        </g>

        {/* Ink droplet */}
        <circle cx="212" cy="102" r="1.4" fill="var(--ink)" opacity="0.5" />
        <circle cx="208" cy="106" r="0.9" fill="var(--ink)" opacity="0.35" />
      </svg>

      <p className="mt-6 max-w-xs font-serif text-lg italic leading-relaxed text-ink-soft">
        {line}
      </p>
      <p className="mt-2 font-hand text-xl text-ink-soft/70">{whisper}</p>
    </div>
  );
}
