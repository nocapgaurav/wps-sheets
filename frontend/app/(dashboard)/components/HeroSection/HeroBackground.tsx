/** Decorative multi-color gradient blob that anchors the hero on the right. */
export function HeroBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-0 z-0 w-[55%] overflow-hidden"
    >
      <svg
        viewBox="0 0 800 500"
        className="absolute right-[-80px] top-[-40px] h-[640px] w-[1000px]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="blob-a" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#7AC2F7" stopOpacity="0.55" />
            <stop offset="1" stopColor="#A78BFA" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id="blob-b" x1="0" x2="1" y1="1" y2="0">
            <stop offset="0" stopColor="#F8B4A2" stopOpacity="0.55" />
            <stop offset="1" stopColor="#F39EB6" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id="blob-c" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#FBE5A2" stopOpacity="0.55" />
            <stop offset="1" stopColor="#F8B4A2" stopOpacity="0.35" />
          </linearGradient>
          <filter id="blur"><feGaussianBlur stdDeviation="30" /></filter>
        </defs>
        <g filter="url(#blur)">
          <ellipse cx="500" cy="240" rx="320" ry="220" fill="url(#blob-a)" />
          <ellipse cx="640" cy="260" rx="260" ry="200" fill="url(#blob-b)" />
          <ellipse cx="430" cy="320" rx="180" ry="140" fill="url(#blob-c)" />
        </g>
      </svg>
    </div>
  );
}
