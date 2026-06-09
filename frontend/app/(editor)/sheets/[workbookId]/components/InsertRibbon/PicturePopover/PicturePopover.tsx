"use client";

/**
 * PicturePopover — WPS Sheets Insert ▸ Picture cascading menu.
 *
 * Layout mirrors the reference 1:1 (150px panel, two-tone icons, two cascading
 * submenus):
 *
 *   Place over Cells          — float image at anchor, draggable / resizable
 *   Place in Cell        ▸    — submenu: Local (file picker) · Cloud Space (disabled)
 *   ─────────────────────
 *   Paste Picture        ▸    — submenu: default-paste preference toggles
 *
 * On insert we POST a row to /api/sheets/images. "Place in Cell" sets a query
 * flag on the URL so the overlay knows to render the image clipped to the
 * anchor cell + show the "Click for Larger View" tooltip.
 *
 * Style note: the menu uses the reference's exact values (#0d0d0d text,
 * rgba(13,13,13,.06) hover, 8px radius) rather than the app's wps-* tokens —
 * CLAUDE.md permits arbitrary values where they're needed to match the
 * reference. ChartFlyout is the local single-level flyout precedent; the
 * cascading submenu here extends that pattern.
 */

import { useRef, useState, type ReactNode } from "react";
import {
  PlaceOverCellsMenuIcon,
  PlaceInCellMenuIcon,
  SubmenuArrowIcon,
  PictureLocalIcon,
  PictureCloudIcon,
  MenuCheckIcon,
} from "@/sheets/ui/icons/InsertRibbonIcons";
import { useCreateImage } from "@/sheets/hooks/useImages";

type PictureMode = "place-over-cells" | "place-in-cell";
type PasteDefault = "over-cells" | "in-cell";
type SubmenuKey = "place-in-cell" | "paste-picture" | null;

const PASTE_DEFAULT_KEY = "wps-sheets-paste-picture-default";

interface PicturePopoverProps {
  onClose: () => void;
  sheetId: number | null;
  cell: { row: number; col: number } | null;
}

// ── Row primitive ─────────────────────────────────────────────────────────────
interface MenuRowProps {
  icon?: ReactNode;
  label: ReactNode;
  hasArrow?: boolean;
  active?: boolean;
  disabled?: boolean;
  trailing?: ReactNode;
  title?: string;
  onClick?: () => void;
  onMouseEnter?: () => void;
  /** For arrow rows that open a submenu — exposes popup state to AT. */
  ariaHasPopup?: boolean;
  ariaExpanded?: boolean;
}

function MenuRow({
  icon,
  label,
  hasArrow,
  active,
  disabled,
  trailing,
  title,
  onClick,
  onMouseEnter,
  ariaHasPopup,
  ariaExpanded,
}: MenuRowProps) {
  return (
    <button
      type="button"
      role="menuitem"
      title={title}
      disabled={disabled}
      aria-haspopup={ariaHasPopup ? "menu" : undefined}
      aria-expanded={ariaHasPopup ? !!ariaExpanded : undefined}
      onClick={disabled ? undefined : onClick}
      onMouseEnter={onMouseEnter}
      className={[
        "flex h-8 w-full items-center rounded-[4px] px-2 text-[13px] leading-[22px] text-[#0d0d0d]",
        disabled ? "cursor-not-allowed opacity-40" : "cursor-default",
        active && !disabled ? "bg-[rgba(13,13,13,0.06)]" : !disabled ? "hover:bg-[rgba(13,13,13,0.06)]" : "",
      ].join(" ")}
    >
      {icon ? <span className="mr-2 flex h-4 w-4 shrink-0 items-center justify-center">{icon}</span> : null}
      <span className="flex flex-1 items-center justify-between gap-2 overflow-hidden">
        <span className="truncate">{label}</span>
        {trailing}
        {hasArrow ? <SubmenuArrowIcon className="h-4 w-4 shrink-0" /> : null}
      </span>
    </button>
  );
}

// ── Floating submenu panel (sibling of the clipped main panel) ─────────────────
function SubmenuPanel({ top, children }: { top: number; children: ReactNode }) {
  return (
    <div
      className="absolute left-[148px] flex min-w-[150px] flex-col gap-1 rounded-[8px] border border-[rgba(13,13,13,0.12)] bg-white p-[2px] pt-[6px] shadow-[0_12px_32px_0_rgba(13,13,13,0.08)]"
      style={{ top }}
      role="menu"
    >
      {children}
    </div>
  );
}

export function PicturePopover({ onClose, sheetId, cell }: PicturePopoverProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const modeRef = useRef<PictureMode>("place-over-cells");
  const [openSub, setOpenSub] = useState<SubmenuKey>(null);
  // The "Paste Picture" default-placement preference must survive the menu
  // closing (this component unmounts on close), so it's persisted to
  // localStorage rather than kept in volatile state. Without this, picking
  // "Over Cells by Default" never sticks — the menu reopens on "In Cell".
  const [pasteDefault, setPasteDefault] = useState<PasteDefault>(() => {
    if (typeof window === "undefined") return "in-cell";
    return window.localStorage.getItem(PASTE_DEFAULT_KEY) === "over-cells"
      ? "over-cells"
      : "in-cell";
  });
  const choosePasteDefault = (value: PasteDefault) => {
    setPasteDefault(value);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(PASTE_DEFAULT_KEY, value);
    }
    onClose();
  };
  const { trigger: createImage } = useCreateImage(sheetId ?? 0);

  const insertFromDataUrl = async (src: string, fileName: string, mode: PictureMode) => {
    if (!sheetId || !cell) return;
    const isPlaceInCell = mode === "place-in-cell";
    // Mark "place in cell" with a query suffix the overlay can sniff. Stored
    // verbatim in src_url; the overlay strips it for display.
    const finalSrc = isPlaceInCell ? `${src}#placeInCell=1` : src;
    await createImage({
      sheet_id: sheetId,
      anchor_row: cell.row,
      anchor_col: cell.col,
      width_px: isPlaceInCell ? 100 : 320,
      height_px: isPlaceInCell ? 22 : 240,
      src_url: finalSrc,
      alt_text: fileName,
    }).catch(console.error);
  };

  const triggerFilePicker = (mode: PictureMode) => {
    modeRef.current = mode;
    inputRef.current?.click();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !sheetId || !cell) {
      onClose();
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      await insertFromDataUrl(String(reader.result || ""), file.name, modeRef.current);
      onClose();
    };
    reader.readAsDataURL(file);
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFile}
        aria-label="Pick an image"
      />
      {/* relative wrapper: NOT overflow-hidden, so submenus (siblings of the
       *  clipped panel) escape the 150px panel without being clipped. */}
      <div className="relative">
        <div
          className="flex w-[150px] flex-col gap-1 overflow-hidden rounded-[8px] border border-[rgba(13,13,13,0.12)] bg-white p-[2px] pt-[6px] shadow-[0_12px_32px_0_rgba(13,13,13,0.08)]"
          role="menu"
        >
          <MenuRow
            icon={<PlaceOverCellsMenuIcon className="h-4 w-4" />}
            label="Place over Cells"
            onMouseEnter={() => setOpenSub(null)}
            onClick={() => triggerFilePicker("place-over-cells")}
          />
          <MenuRow
            icon={<PlaceInCellMenuIcon className="h-4 w-4" />}
            label="Place in Cell"
            hasArrow
            active={openSub === "place-in-cell"}
            ariaHasPopup
            ariaExpanded={openSub === "place-in-cell"}
            onClick={() => setOpenSub(openSub === "place-in-cell" ? null : "place-in-cell")}
            onMouseEnter={() => setOpenSub("place-in-cell")}
          />
          {/* separator */}
          <div className="h-px shrink-0 bg-[rgba(13,13,13,0.12)]" />
          <MenuRow
            label="Paste Picture"
            hasArrow
            active={openSub === "paste-picture"}
            ariaHasPopup
            ariaExpanded={openSub === "paste-picture"}
            onClick={() => setOpenSub(openSub === "paste-picture" ? null : "paste-picture")}
            onMouseEnter={() => setOpenSub("paste-picture")}
          />
        </div>

        {/* ── "Place in Cell" submenu ── */}
        {openSub === "place-in-cell" ? (
          <SubmenuPanel top={42}>
            <MenuRow
              icon={<PictureLocalIcon className="h-4 w-4" />}
              label="Local"
              onClick={() => triggerFilePicker("place-in-cell")}
            />
            <MenuRow
              icon={<PictureCloudIcon className="h-4 w-4" />}
              label="Cloud Space"
              disabled
              title="Cloud Space (not yet available)"
            />
          </SubmenuPanel>
        ) : null}

        {/* ── "Paste Picture" submenu — default-paste preference toggles ── */}
        {openSub === "paste-picture" ? (
          <SubmenuPanel top={83}>
            <MenuRow
              label="Over Cells by Default"
              trailing={
                pasteDefault === "over-cells" ? <MenuCheckIcon className="h-4 w-4 shrink-0" /> : null
              }
              onClick={() => choosePasteDefault("over-cells")}
            />
            <MenuRow
              label="In Cell by Default"
              trailing={
                pasteDefault === "in-cell" ? <MenuCheckIcon className="h-4 w-4 shrink-0" /> : null
              }
              onClick={() => choosePasteDefault("in-cell")}
            />
          </SubmenuPanel>
        ) : null}
      </div>
    </>
  );
}
