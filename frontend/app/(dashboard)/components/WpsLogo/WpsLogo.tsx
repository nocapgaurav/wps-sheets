interface WpsLogoProps {
  className?: string;
}

export function WpsLogo({ className }: WpsLogoProps) {
  return (
    <svg
      className={className}
      width="28"
      height="28"
      viewBox="0 0 28 28"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="WPS"
    >
      <rect x="0" y="0" width="28" height="28" rx="6" fill="#FFFFFF" />
      <path d="M3 7h3.5l2 8 2-8H14l2 8 2-8h3.5l-3.5 14h-3l-2-8-2 8h-3L3 7z" fill="#222" />
      <path d="M6.5 7h3l1.5 6-1.5 5-3-11z" fill="#EE352F" />
    </svg>
  );
}
