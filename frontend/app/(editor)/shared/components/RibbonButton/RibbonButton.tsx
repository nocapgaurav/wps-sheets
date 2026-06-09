"use client";

interface RibbonButtonProps {
  label?: string;
  icon: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  title?: string;
  compact?: boolean;
}

export function RibbonButton({
  label,
  icon,
  onClick,
  active = false,
  disabled = false,
  title,
  compact = false,
}: RibbonButtonProps) {
  return (
    <button
      className={[
        "flex flex-col items-center justify-center rounded px-1 py-0.5 transition-colors",
        compact ? "h-6 w-6 flex-row gap-0.5" : "h-[56px] min-w-[36px] gap-0.5",
        active
          ? "bg-blue-50 text-wps-sheets-green"
          : "text-wps-text-secondary hover:bg-gray-100 hover:text-wps-text-primary",
        disabled ? "pointer-events-none opacity-40" : "cursor-pointer",
      ].join(" ")}
      onClick={onClick}
      disabled={disabled}
      title={title ?? label}
      aria-pressed={active}
    >
      <span className="flex h-4 w-4 items-center justify-center shrink-0">
        {icon}
      </span>
      {label && !compact && (
        <span className="text-[10px] leading-tight whitespace-nowrap">{label}</span>
      )}
    </button>
  );
}
