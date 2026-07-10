export function FountainPen({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 80" className={className} aria-hidden>
      <defs>
        <linearGradient id="pen-body" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2a2520" />
          <stop offset="50%" stopColor="#4a3f35" />
          <stop offset="100%" stopColor="#2a2520" />
        </linearGradient>
        <linearGradient id="pen-cap" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1a1612" />
          <stop offset="60%" stopColor="#3a3128" />
          <stop offset="100%" stopColor="#1a1612" />
        </linearGradient>
        <linearGradient id="pen-nib" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#caa66a" />
          <stop offset="100%" stopColor="#8a6a3a" />
        </linearGradient>
      </defs>
      {/* shadow on paper */}
      <ellipse cx="110" cy="62" rx="100" ry="4" fill="rgba(62,58,54,0.18)" />
      {/* barrel — lying on slight angle */}
      <g transform="rotate(-6 110 50)">
        <rect x="40" y="46" width="120" height="10" rx="5" fill="url(#pen-body)" />
        <rect x="150" y="44" width="40" height="14" rx="6" fill="url(#pen-cap)" />
        <rect x="184" y="46" width="6" height="10" rx="2" fill="#1a1612" />
        {/* gold ring */}
        <rect x="148" y="44" width="3" height="14" fill="#c9a84c" />
        {/* nib */}
        <path d="M40 46 L24 50 L40 56 Z" fill="url(#pen-nib)" />
        <line x1="28" y1="50" x2="38" y2="51" stroke="#3E3A36" strokeWidth="0.4" />
        {/* tiny ink dot */}
        <circle cx="22" cy="51" r="1.2" fill="#3E3A36" opacity="0.7" />
      </g>
    </svg>
  );
}
