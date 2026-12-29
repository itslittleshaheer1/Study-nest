import { useId } from 'react';

interface StudyNestLogoProps {
  className?: string;
}

export function StudyNestLogo({ className = 'h-8 w-8' }: StudyNestLogoProps) {
  const gradientId = useId();

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="10" fill={`url(#${gradientId})`} />
      <path
        d="M11 23.5C11 27.09 15.03 30 20 30C24.97 30 29 27.09 29 23.5"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M13.5 18.5C13.5 21.54 16.41 24 20 24C23.59 24 26.5 21.54 26.5 18.5"
        stroke="#FFFFFF"
        strokeOpacity="0.88"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M20 10L26.5 13.75L20 17.5L13.5 13.75L20 10Z" fill="#FFFFFF" />
    </svg>
  );
}
