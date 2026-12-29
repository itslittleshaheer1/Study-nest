import { useId } from 'react';

export function HeroArtwork() {
  const uid = useId().replace(/:/g, '');
  const bgId = `hero-bg-${uid}`;
  const accentId = `hero-accent-${uid}`;
  const gridId = `hero-grid-${uid}`;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <svg
        viewBox="0 0 600 460"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Illustration of structured learning paths across engineering, security, AI, and cloud"
        className="h-full w-full block"
      >
        <defs>
          <linearGradient id={bgId} x1="0" y1="0" x2="600" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="52%" stopColor="#3730A3" />
            <stop offset="100%" stopColor="#5B21B6" />
          </linearGradient>
          <linearGradient id={accentId} x1="80" y1="60" x2="520" y2="390" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#C4B5FD" />
          </linearGradient>
          <pattern id={gridId} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="1" />
          </pattern>
        </defs>

        <rect width="600" height="460" fill={`url(#${bgId})`} />
        <rect width="600" height="460" fill={`url(#${gridId})`} />
        <circle cx="520" cy="70" r="150" fill="#8B5CF6" fillOpacity="0.22" />
        <circle cx="65" cy="400" r="140" fill="#3B82F6" fillOpacity="0.22" />

        {/* Structured Curriculum Map Card */}
        <g>
          <rect x="48" y="48" width="504" height="364" rx="20" fill="#0F172A" fillOpacity="0.34" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.5" />

          {/* Header Bar */}
          <rect x="76" y="76" width="126" height="12" rx="6" fill="#FFFFFF" fillOpacity="0.88" />
          <rect x="76" y="98" width="210" height="8" rx="4" fill="#CBD5E1" fillOpacity="0.48" />
          <rect x="434" y="78" width="90" height="28" rx="8" fill="#FFFFFF" fillOpacity="0.14" stroke="#FFFFFF" strokeOpacity="0.2" />
          <rect x="452" y="89" width="54" height="6" rx="3" fill="#93C5FD" />

          {/* Connecting Pathway Lines */}
          <path d="M196 196H236M364 196H404M300 246V278M140 246V294H200M460 246V294H400" stroke={`url(#${accentId})`} strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />

          {/* Track Card 1: Web Engineering */}
          <rect x="76" y="144" width="126" height="104" rx="14" fill="#FFFFFF" fillOpacity="0.1" stroke="#FFFFFF" strokeOpacity="0.22" />
          <rect x="92" y="162" width="32" height="32" rx="9" fill="#2563EB" fillOpacity="0.85" />
          <path d="M102 178L106 182L114 174" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="92" y="206" width="84" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.85" />
          <rect x="92" y="222" width="58" height="6" rx="3" fill="#93C5FD" fillOpacity="0.72" />

          {/* Track Card 2: Cybersecurity */}
          <rect x="237" y="144" width="126" height="104" rx="14" fill="#FFFFFF" fillOpacity="0.14" stroke="#C4B5FD" strokeOpacity="0.45" strokeWidth="1.5" />
          <rect x="253" y="162" width="32" height="32" rx="9" fill="#7C3AED" fillOpacity="0.88" />
          <path d="M269 170L277 173.5V179C277 183 273.5 186 269 187.5C264.5 186 261 183 261 179V173.5L269 170Z" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
          <rect x="253" y="206" width="82" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.92" />
          <rect x="253" y="222" width="64" height="6" rx="3" fill="#DDD6FE" fillOpacity="0.8" />

          {/* Track Card 3: Cloud */}
          <rect x="398" y="144" width="126" height="104" rx="14" fill="#FFFFFF" fillOpacity="0.1" stroke="#FFFFFF" strokeOpacity="0.22" />
          <rect x="414" y="162" width="32" height="32" rx="9" fill="#0284C7" fillOpacity="0.85" />
          <path d="M423 182H437C439.2 182 441 180.2 441 178C441 176 439.4 174.3 437.4 174.1C436.5 171.7 434.2 170 431.5 170C428.2 170 425.5 172.6 425.3 175.8C422.9 176.2 421 178.2 421 180.6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <rect x="414" y="206" width="76" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.85" />
          <rect x="414" y="222" width="54" height="6" rx="3" fill="#7DD3FC" fillOpacity="0.72" />

          {/* Bottom Progress Card */}
          <rect x="76" y="278" width="448" height="102" rx="14" fill="#FFFFFF" fillOpacity="0.1" stroke="#FFFFFF" strokeOpacity="0.2" />
          <rect x="98" y="302" width="150" height="9" rx="4.5" fill="#FFFFFF" fillOpacity="0.86" />
          <rect x="98" y="320" width="236" height="6" rx="3" fill="#CBD5E1" fillOpacity="0.45" />
          <rect x="430" y="302" width="72" height="22" rx="6" fill="#3B82F6" fillOpacity="0.28" />
          <rect x="446" y="310" width="40" height="6" rx="3" fill="#DBEAFE" />

          {/* Progress Bars */}
          <rect x="98" y="346" width="404" height="10" rx="5" fill="#FFFFFF" fillOpacity="0.14" />
          <rect x="98" y="346" width="318" height="10" rx="5" fill={`url(#${accentId})`} />
        </g>
      </svg>
    </div>
  );
}
