import { DocsAppTile, SheetsAppTile } from "@/launcher/ui/icons/AppIcons";

import type { DocumentsVariant, VariantTheme } from "./types";

export const VARIANT_THEMES: Record<DocumentsVariant, VariantTheme> = {
  docs: {
    accent: "#0A6CFF",
    accentBorder: "rgba(10, 108, 255, 0.2)",
    title: "Docs",
    FileTile: DocsAppTile,
  },
  sheets: {
    accent: "#00A147",
    accentBorder: "rgba(0, 161, 71, 0.25)",
    title: "Sheets",
    FileTile: SheetsAppTile,
  },
};
