import type { ReactNode } from "react";

interface HeroTileProps {
  label: string;
  accent: string;
  accentBorder: string;
  icon: ReactNode;
  onClick?: () => void;
  as?: "button" | "label";
  children?: ReactNode;
}

export function HeroTile({
  label,
  accent,
  accentBorder,
  icon,
  onClick,
  as = "button",
  children,
}: HeroTileProps) {
  const inner = (
    <>
      <div
        className="mb-3 flex h-32 w-[104px] items-center justify-center rounded-lg border border-[rgba(13,13,13,0.05)] bg-white"
        style={{ boxShadow: "0 8px 24px 0 rgba(24, 26, 31, 0.1)" }}
      >
        <div
          className="flex h-[110px] w-[86px] items-center justify-center rounded border-[0.5px] border-dashed"
          style={{ borderColor: accentBorder, color: accent }}
        >
          {icon}
        </div>
      </div>
      <span className="text-[14px] font-medium leading-[22px] text-[rgba(13,13,13,0.46)]">
        {label}
      </span>
      {children}
    </>
  );

  const className =
    "flex min-h-[197px] min-w-[142px] max-w-[200px] flex-1 flex-col items-center rounded-[4px] py-4 cursor-pointer";

  if (as === "label") {
    return <label className={className}>{inner}</label>;
  }
  return (
    <button type="button" className={className} onClick={onClick}>
      {inner}
    </button>
  );
}
