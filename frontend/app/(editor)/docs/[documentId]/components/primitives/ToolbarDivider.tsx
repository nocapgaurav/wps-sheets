interface ToolbarDividerProps {
  /** Pixel height of the divider line. Defaults to 16px (ribbon). */
  height?: number;
  className?: string;
}

/**
 * Vertical 1px separator between toolbar groups. Default height matches the
 * ribbon (16px); pass `height={18}` for the title bar treatment.
 */
export function ToolbarDivider({ height = 16, className = "" }: ToolbarDividerProps) {
  return (
    <span
      role="separator"
      aria-orientation="vertical"
      className={`mx-0.5 inline-block w-px shrink-0 bg-black/[0.12] ${className}`}
      style={{ height }}
    />
  );
}
