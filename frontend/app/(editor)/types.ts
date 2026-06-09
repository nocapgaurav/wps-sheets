/**
 * Shared view-mode type used by the editor StatusBar.
 * Each app silo has its own copy — this file satisfies the shared/components/StatusBar
 * which is currently not used by any app silo directly (each silo keeps its own copy).
 */
export type ViewMode = "normal" | "page-layout" | "page-break";
