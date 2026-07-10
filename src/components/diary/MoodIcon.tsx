import type { Mood } from "@/lib/diary-storage";

const palette: Record<Mood, { fill: string; stroke: string }> = {
  peaceful: { fill: "var(--sage)", stroke: "var(--ink-soft)" },
  happy:    { fill: "var(--gold)", stroke: "var(--ink-soft)" },
  excited:  { fill: "var(--peach)", stroke: "var(--ink-soft)" },
  sad:      { fill: "var(--sky)", stroke: "var(--ink-soft)" },
  hopeful:  { fill: "var(--lavender)", stroke: "var(--ink-soft)" },
  loved:    { fill: "var(--rose)", stroke: "var(--ink-soft)" },
  tired:    { fill: "var(--ink-soft)", stroke: "var(--ink-soft)" },
  anxious:  { fill: "var(--lavender)", stroke: "var(--ink-soft)" },
};

export function MoodIcon({ mood, size = 36 }: { mood: Mood; size?: number }) {
  const { fill } = palette[mood];
  // Watercolor blob with soft alpha
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      style={{ filter: "url(#wc-blur)" }}
    >
      <defs>
        <filter id="wc-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="0.4" />
        </filter>
        <radialGradient id={`g-${mood}`} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor={fill} stopOpacity="0.85" />
          <stop offset="70%" stopColor={fill} stopOpacity="0.45" />
          <stop offset="100%" stopColor={fill} stopOpacity="0.1" />
        </radialGradient>
      </defs>
      <path
        d="M20 4 C28 5 35 11 35 20 C36 28 28 36 20 35 C12 36 5 29 5 20 C4 12 12 3 20 4 Z"
        fill={`url(#g-${mood})`}
      />
      {/* tiny ink dots like pigment grains */}
      <circle cx="14" cy="16" r="0.7" fill="var(--ink)" opacity="0.25" />
      <circle cx="26" cy="22" r="0.5" fill="var(--ink)" opacity="0.2" />
      <circle cx="20" cy="28" r="0.4" fill="var(--ink)" opacity="0.2" />
    </svg>
  );
}

export const MOODS: { key: Mood; label: string }[] = [
  { key: "peaceful", label: "Peaceful" },
  { key: "happy",    label: "Happy" },
  { key: "excited",  label: "Excited" },
  { key: "hopeful",  label: "Hopeful" },
  { key: "loved",    label: "Loved" },
  { key: "sad",      label: "Sad" },
  { key: "tired",    label: "Tired" },
  { key: "anxious",  label: "Anxious" },
];
