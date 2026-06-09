import type { ReactNode } from "react";

interface ToolbarGroupProps {
  children: ReactNode;
  className?: string;
}

/**
 * Horizontal cluster of toolbar buttons + a trailing 1px divider. Wrap the
 * logical groups of a ribbon (Font, Paragraph, Styles…) in this primitive so
 * the spacing is uniform.
 */
export function ToolbarGroup({ children, className = "" }: ToolbarGroupProps) {
  return (
    <div className={`flex h-7 shrink-0 items-center gap-0.5 ${className}`}>
      {children}
    </div>
  );
}
