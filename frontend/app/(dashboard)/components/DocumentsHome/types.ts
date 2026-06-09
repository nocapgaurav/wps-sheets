import type { ComponentType } from "react";

export type DocumentsVariant = "docs" | "sheets";

export interface IconProps {
  className?: string;
}

export interface VariantTheme {
  /** Brand color used for active tab, card icons & borders. */
  accent: string;
  /** Tint applied to the dashed border on the hero tiles. */
  accentBorder: string;
  /** Heading shown next to the refresh control. */
  title: string;
  /** File-type tile rendered on every row. */
  FileTile: ComponentType<IconProps>;
}
