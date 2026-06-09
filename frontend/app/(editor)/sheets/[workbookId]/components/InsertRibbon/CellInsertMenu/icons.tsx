// Icons for the Insert → Cell dropdown, matching the WPS reference: green
// arrows for the two Insert rows, red ✕ + arrow for the two Delete rows.

interface IconProps {
  className?: string;
}

export function InsertShiftRightIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="4" width="6" height="6" rx="1" stroke="#1AB17C" strokeWidth="1.6" />
      <rect x="3" y="13" width="6" height="6" rx="1" stroke="#1AB17C" strokeWidth="1.6" />
      <path d="M12 12h7M16 9l3 3-3 3" stroke="#1AB17C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function InsertShiftDownIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="3" width="6" height="6" rx="1" stroke="#1AB17C" strokeWidth="1.6" />
      <rect x="13" y="3" width="6" height="6" rx="1" stroke="#1AB17C" strokeWidth="1.6" />
      <path d="M12 12v7M9 16l3 3 3-3" stroke="#1AB17C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DeleteShiftLeftIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 5l5 5M10 5l-5 5" stroke="#E5484D" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M20 16H8M11 13l-3 3 3 3" stroke="#E5484D" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DeleteShiftUpIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 5l5 5M19 5l-5 5" stroke="#E5484D" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M8 20V8M5 11l3-3 3 3" stroke="#E5484D" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
