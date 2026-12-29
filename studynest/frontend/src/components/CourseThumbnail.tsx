import { useId } from 'react';

interface CourseThumbnailProps {
  slug: string;
  category: string;
  title: string;
  className?: string;
}

export function CourseThumbnail({
  slug,
  category,
  title,
  className = 'w-full aspect-[16/10]',
}: CourseThumbnailProps) {
  const uid = useId().replace(/:/g, '');
  const gradBg = `bg-${uid}`;
  const gradAccent = `ac-${uid}`;
  const gridId = `grid-${uid}`;

  // Choose curated blue/violet gradient variations per course slug
  const palette = (() => {
    switch (slug) {
      case 'modern-full-stack-web-engineering':
        return { start: '#1D4ED8', end: '#5B21B6', accent: '#93C5FD', sub: '#C4B5FD', variant: 'fullstack' };
      case 'typescript-react-architecture':
        return { start: '#2563EB', end: '#4F46E5', accent: '#BAE6FD', sub: '#C7D2FE', variant: 'react' };
      case 'applied-network-cybersecurity':
        return { start: '#312E81', end: '#6D28D9', accent: '#A5B4FC', sub: '#DDD6FE', variant: 'netsec' };
      case 'zero-trust-security-foundations':
        return { start: '#1E3A8A', end: '#581C87', accent: '#93C5FD', sub: '#E9D5FF', variant: 'zerotrust' };
      case 'practical-machine-learning-systems':
        return { start: '#4338CA', end: '#7C3AED', accent: '#C4B5FD', sub: '#93C5FD', variant: 'ai' };
      case 'cloud-native-infrastructure-devops':
        return { start: '#0369A1', end: '#4F46E5', accent: '#7DD3FC', sub: '#C4B5FD', variant: 'cloud' };
      default: {
        const lower = category.toLowerCase();
        if (lower.includes('cyber')) {
          return { start: '#312E81', end: '#6D28D9', accent: '#A5B4FC', sub: '#DDD6FE', variant: 'netsec' };
        }
        if (lower.includes('artificial') || lower.includes('ai')) {
          return { start: '#4338CA', end: '#7C3AED', accent: '#C4B5FD', sub: '#93C5FD', variant: 'ai' };
        }
        if (lower.includes('cloud')) {
          return { start: '#0369A1', end: '#4F46E5', accent: '#7DD3FC', sub: '#C4B5FD', variant: 'cloud' };
        }
        return { start: '#1D4ED8', end: '#5B21B6', accent: '#93C5FD', sub: '#C4B5FD', variant: 'fullstack' };
      }
    }
  })();

  return (
    <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
      <svg
        viewBox="0 0 400 250"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`${title} course illustration`}
        className="h-full w-full block"
      >
        <defs>
          <linearGradient id={gradBg} x1="0" y1="0" x2="400" y2="250" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.start} />
            <stop offset="100%" stopColor={palette.end} />
          </linearGradient>
          <linearGradient id={gradAccent} x1="80" y1="40" x2="320" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.accent} stopOpacity="0.95" />
            <stop offset="100%" stopColor={palette.sub} stopOpacity="0.85" />
          </linearGradient>
          <pattern id={gridId} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#FFFFFF" strokeOpacity="0.08" strokeWidth="1" />
          </pattern>
        </defs>

        <rect width="400" height="250" fill={`url(#${gradBg})`} />
        <rect width="400" height="250" fill={`url(#${gridId})`} />
        <circle cx="345" cy="40" r="95" fill={palette.sub} fillOpacity="0.14" />
        <circle cx="48" cy="225" r="80" fill={palette.accent} fillOpacity="0.12" />

        {palette.variant === 'fullstack' && (
          <g>
            <rect x="74" y="54" width="252" height="142" rx="12" fill="#0F172A" fillOpacity="0.38" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="1.5" />
            <line x1="74" y1="82" x2="326" y2="82" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.5" />
            <circle cx="94" cy="68" r="3.5" fill={palette.accent} fillOpacity="0.9" />
            <circle cx="107" cy="68" r="3.5" fill="#FFFFFF" fillOpacity="0.45" />
            <circle cx="120" cy="68" r="3.5" fill={palette.sub} fillOpacity="0.8" />
            <rect x="94" y="100" width="96" height="74" rx="7" fill="#FFFFFF" fillOpacity="0.12" stroke="#FFFFFF" strokeOpacity="0.2" />
            <rect x="106" y="114" width="52" height="7" rx="3.5" fill={`url(#${gradAccent})`} />
            <rect x="106" y="130" width="70" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.48" />
            <rect x="106" y="142" width="58" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.32" />
            <rect x="106" y="154" width="38" height="8" rx="4" fill={palette.accent} fillOpacity="0.82" />
            <rect x="206" y="100" width="100" height="32" rx="7" fill="#FFFFFF" fillOpacity="0.14" stroke="#FFFFFF" strokeOpacity="0.2" />
            <rect x="218" y="113" width="46" height="6" rx="3" fill="#FFFFFF" fillOpacity="0.7" />
            <rect x="272" y="110" width="22" height="12" rx="4" fill={palette.sub} fillOpacity="0.75" />
            <rect x="206" y="142" width="100" height="32" rx="7" fill="#FFFFFF" fillOpacity="0.1" stroke="#FFFFFF" strokeOpacity="0.2" />
            <path d="M220 158H246M258 158H292" stroke={palette.accent} strokeWidth="3" strokeLinecap="round" strokeOpacity="0.85" />
          </g>
        )}

        {palette.variant === 'react' && (
          <g>
            <g transform="translate(200, 125)">
              <ellipse rx="78" ry="29" stroke="#FFFFFF" strokeOpacity="0.36" strokeWidth="2" />
              <ellipse rx="78" ry="29" transform="rotate(60)" stroke={`url(#${gradAccent})`} strokeWidth="2" />
              <ellipse rx="78" ry="29" transform="rotate(-60)" stroke="#FFFFFF" strokeOpacity="0.58" strokeWidth="2" />
              <circle r="11" fill="#FFFFFF" fillOpacity="0.92" />
              <circle cx="72" cy="11" r="5" fill={palette.accent} />
              <circle cx="-46" cy="-58" r="5" fill={palette.sub} />
              <circle cx="-38" cy="60" r="4.5" fill="#FFFFFF" fillOpacity="0.85" />
            </g>
            <rect x="52" y="42" width="76" height="24" rx="6" fill="#0F172A" fillOpacity="0.34" stroke="#FFFFFF" strokeOpacity="0.24" />
            <rect x="64" y="51" width="52" height="6" rx="3" fill={palette.accent} fillOpacity="0.85" />
            <rect x="272" y="182" width="76" height="24" rx="6" fill="#0F172A" fillOpacity="0.34" stroke="#FFFFFF" strokeOpacity="0.24" />
            <rect x="284" y="191" width="52" height="6" rx="3" fill={palette.sub} fillOpacity="0.85" />
          </g>
        )}

        {palette.variant === 'netsec' && (
          <g>
            <path d="M90 125H136M264 125H310M200 44V62M200 188V206" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="2" strokeDasharray="4 4" />
            <circle cx="88" cy="125" r="9" fill="#FFFFFF" fillOpacity="0.2" stroke={palette.accent} strokeWidth="2" />
            <circle cx="312" cy="125" r="9" fill="#FFFFFF" fillOpacity="0.2" stroke={palette.sub} strokeWidth="2" />
            <path
              d="M200 54L262 78V122C262 158 235 186 200 198C165 186 138 158 138 122V78L200 54Z"
              fill="#0F172A"
              fillOpacity="0.4"
              stroke={`url(#${gradAccent})`}
              strokeWidth="2.5"
            />
            <path
              d="M200 72L244 89V121C244 148 225 168 200 178C175 168 156 148 156 121V89L200 72Z"
              fill="#FFFFFF"
              fillOpacity="0.1"
              stroke="#FFFFFF"
              strokeOpacity="0.28"
              strokeWidth="1.2"
            />
            <path d="M181 124L194 137L221 108" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {palette.variant === 'zerotrust' && (
          <g>
            <circle cx="200" cy="125" r="78" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1.5" strokeDasharray="6 6" />
            <circle cx="200" cy="125" r="56" stroke={palette.accent} strokeOpacity="0.42" strokeWidth="1.5" />
            <rect x="166" y="114" width="68" height="50" rx="10" fill="#0F172A" fillOpacity="0.46" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="2" />
            <path d="M182 114V98C182 88.06 190.06 80 200 80C209.94 80 218 88.06 218 98V114" stroke={`url(#${gradAccent})`} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="200" cy="136" r="6" fill="#FFFFFF" />
            <path d="M200 142V151" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            <circle cx="122" cy="125" r="6" fill={palette.accent} />
            <circle cx="278" cy="125" r="6" fill={palette.sub} />
            <circle cx="200" cy="47" r="5" fill="#FFFFFF" fillOpacity="0.7" />
          </g>
        )}

        {palette.variant === 'ai' && (
          <g>
            <g stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="1.6">
              <line x1="108" y1="78" x2="200" y2="68" />
              <line x1="108" y1="78" x2="200" y2="125" />
              <line x1="108" y1="125" x2="200" y2="68" />
              <line x1="108" y1="125" x2="200" y2="125" />
              <line x1="108" y1="125" x2="200" y2="182" />
              <line x1="108" y1="172" x2="200" y2="125" />
              <line x1="108" y1="172" x2="200" y2="182" />
              <line x1="200" y1="68" x2="292" y2="98" />
              <line x1="200" y1="125" x2="292" y2="98" />
              <line x1="200" y1="125" x2="292" y2="152" />
              <line x1="200" y1="182" x2="292" y2="152" />
            </g>
            {[
              [108, 78, 10],
              [108, 125, 10],
              [108, 172, 10],
            ].map(([cx, cy, r], i) => (
              <circle key={`in-${i}`} cx={cx} cy={cy} r={r} fill="#0F172A" fillOpacity="0.45" stroke={palette.accent} strokeWidth="2.5" />
            ))}
            {[
              [200, 68, 12],
              [200, 125, 15],
              [200, 182, 12],
            ].map(([cx, cy, r], i) => (
              <circle key={`mid-${i}`} cx={cx} cy={cy} r={r} fill={i === 1 ? '#FFFFFF' : '#0F172A'} fillOpacity={i === 1 ? 0.94 : 0.45} stroke={`url(#${gradAccent})`} strokeWidth="2.5" />
            ))}
            {[
              [292, 98, 11],
              [292, 152, 11],
            ].map(([cx, cy, r], i) => (
              <circle key={`out-${i}`} cx={cx} cy={cy} r={r} fill="#0F172A" fillOpacity="0.45" stroke={palette.sub} strokeWidth="2.5" />
            ))}
          </g>
        )}

        {palette.variant === 'cloud' && (
          <g>
            <path d="M126 168V196M200 168V202M274 168V196" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="2" />
            <rect x="98" y="186" width="56" height="20" rx="6" fill="#0F172A" fillOpacity="0.4" stroke={palette.accent} strokeOpacity="0.8" strokeWidth="1.5" />
            <rect x="172" y="190" width="56" height="20" rx="6" fill="#0F172A" fillOpacity="0.4" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.5" />
            <rect x="246" y="186" width="56" height="20" rx="6" fill="#0F172A" fillOpacity="0.4" stroke={palette.sub} strokeOpacity="0.8" strokeWidth="1.5" />
            <path
              d="M126 158H272C291.88 158 308 141.88 308 122C308 103.5 294.04 88.24 276.08 86.22C269.62 64.18 249.24 48 225 48C197.48 48 174.82 68.78 172.26 95.62C167.86 93.3 162.84 92 157.5 92C140.1 92 126 106.1 126 123.5C126 124.22 126.02 124.94 126.08 125.64C108.56 127.84 95 142.74 95 160.82C95 161.22 95.01 161.62 95.02 162"
              fill="#0F172A"
              fillOpacity="0.34"
              stroke={`url(#${gradAccent})`}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <rect x="150" y="114" width="100" height="10" rx="5" fill="#FFFFFF" fillOpacity="0.72" />
            <rect x="172" y="132" width="56" height="8" rx="4" fill={palette.accent} fillOpacity="0.75" />
          </g>
        )}
      </svg>
    </div>
  );
}
