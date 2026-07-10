import type { Weather } from "@/lib/diary-storage";

export const WEATHERS: { key: Weather; label: string }[] = [
  { key: "sunny",   label: "Sunny" },
  { key: "golden",  label: "Golden hour" },
  { key: "cloudy",  label: "Cloudy" },
  { key: "rain",    label: "Rain" },
  { key: "storm",   label: "Storm" },
  { key: "snow",    label: "Snow" },
  { key: "night",   label: "Night sky" },
];

export function WeatherIcon({ weather, size = 32 }: { weather: Weather; size?: number }) {
  const s = size;
  switch (weather) {
    case "sunny":
      return (
        <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden>
          <circle cx="20" cy="20" r="9" fill="var(--gold)" opacity="0.85" />
          <circle cx="20" cy="20" r="13" fill="var(--gold)" opacity="0.25" />
        </svg>
      );
    case "golden":
      return (
        <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden>
          <defs>
            <radialGradient id="g-golden" cx="50%" cy="60%" r="60%">
              <stop offset="0%" stopColor="var(--peach)" />
              <stop offset="100%" stopColor="var(--gold)" stopOpacity="0.2" />
            </radialGradient>
          </defs>
          <rect x="2" y="22" width="36" height="14" fill="url(#g-golden)" opacity="0.7" />
          <circle cx="20" cy="22" r="6" fill="var(--gold)" opacity="0.9" />
        </svg>
      );
    case "cloudy":
      return (
        <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden>
          <ellipse cx="16" cy="22" rx="10" ry="6" fill="var(--ink-soft)" opacity="0.25" />
          <ellipse cx="24" cy="20" rx="11" ry="7" fill="var(--ink-soft)" opacity="0.35" />
        </svg>
      );
    case "rain":
      return (
        <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden>
          <ellipse cx="20" cy="16" rx="12" ry="6" fill="var(--sky)" opacity="0.55" />
          {[10, 18, 26].map((x, i) => (
            <line key={i} x1={x} y1="24" x2={x - 2} y2="34" stroke="var(--sky)" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
          ))}
        </svg>
      );
    case "storm":
      return (
        <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden>
          <ellipse cx="20" cy="16" rx="13" ry="6" fill="var(--ink-soft)" opacity="0.45" />
          <path d="M20 22 L16 30 L20 30 L18 36 L24 28 L20 28 Z" fill="var(--gold)" />
        </svg>
      );
    case "snow":
      return (
        <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden>
          {[[10, 24], [20, 30], [30, 26], [16, 34], [26, 34]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.6" fill="var(--ink-soft)" opacity="0.6" />
          ))}
          <ellipse cx="20" cy="14" rx="12" ry="5" fill="var(--sky)" opacity="0.4" />
        </svg>
      );
    case "night":
      return (
        <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden>
          <path d="M26 8 a12 12 0 1 0 6 22 a10 10 0 0 1 -6 -22 z" fill="var(--lavender)" opacity="0.85" />
          <circle cx="12" cy="14" r="0.8" fill="var(--gold)" />
          <circle cx="34" cy="22" r="0.6" fill="var(--gold)" />
          <circle cx="18" cy="30" r="0.5" fill="var(--gold)" />
        </svg>
      );
  }
}
