import { waxHex } from "@/lib/capsules";

interface Props {
  color: string;
  size?: number;
  broken?: boolean;
  breaking?: boolean;
  initials?: string;
}

/**
 * Hand-poured wax seal. In "breaking" state, it cracks apart along a jagged
 * fault line. In "broken" state, the two halves rest slightly parted.
 */
export function WaxSeal({ color, size = 96, broken = false, breaking = false, initials = "B" }: Props) {
  const hex = waxHex(color);
  const s = size;
  const state = breaking ? "breaking" : broken ? "broken" : "sealed";

  return (
    <div
      className="relative select-none"
      style={{ width: s, height: s }}
      aria-hidden="true"
      data-state={state}
    >
      <svg viewBox="0 0 100 100" width={s} height={s} className="wax-seal-svg">
        <defs>
          <radialGradient id={`wax-g-${color}`} cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="25%" stopColor={hex} stopOpacity="1" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.55" />
          </radialGradient>
          <filter id="wax-blob" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="0.4" />
          </filter>
          <clipPath id="wax-left">
            <polygon points="0,0 52,0 46,20 55,38 44,58 52,78 47,100 0,100" />
          </clipPath>
          <clipPath id="wax-right">
            <polygon points="52,0 100,0 100,100 47,100 52,78 44,58 55,38 46,20" />
          </clipPath>
        </defs>

        {/* Drip splatter under the disc */}
        <g opacity="0.55">
          <ellipse cx="20" cy="82" rx="8" ry="3" fill={hex} opacity="0.45" />
          <ellipse cx="82" cy="18" rx="6" ry="2.5" fill={hex} opacity="0.4" />
          <ellipse cx="14" cy="30" rx="4" ry="2" fill={hex} opacity="0.35" />
        </g>

        {/* Left half */}
        <g clipPath="url(#wax-left)" className="wax-half wax-half-left">
          <circle cx="50" cy="50" r="38" fill={`url(#wax-g-${color})`} filter="url(#wax-blob)" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="0.6" />
        </g>
        {/* Right half */}
        <g clipPath="url(#wax-right)" className="wax-half wax-half-right">
          <circle cx="50" cy="50" r="38" fill={`url(#wax-g-${color})`} filter="url(#wax-blob)" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="0.6" />
        </g>

        {/* Monogram */}
        <text
          x="50" y="58"
          textAnchor="middle"
          fontFamily="'Cormorant Garamond', 'Playfair Display', serif"
          fontSize="30"
          fontStyle="italic"
          fill="rgba(255,240,220,0.85)"
          className="wax-monogram"
        >
          {initials}
        </text>

        {/* Highlight sheen */}
        <ellipse cx="38" cy="34" rx="10" ry="4" fill="#fff" opacity="0.28" className="wax-sheen" />
      </svg>
    </div>
  );
}
