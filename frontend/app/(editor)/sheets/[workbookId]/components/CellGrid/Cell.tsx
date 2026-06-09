"use client";

import type { Cell as CellData } from "@/sheets/types/Cell";
import type { CellFormat } from "@/sheets/types/CellFormat";
import type { ConditionalFormatStyle } from "@/sheets/conditionalFormatting/types";
import { ICON_SET_CONFIGS } from "@/sheets/conditionalFormatting/configs";
import { CFIconGlyph } from "../CFIconGlyph";
import { TOKENS } from "../../tokens";

/** Layer a conditional-formatting overlay onto the cell's base format.
 *  Fill/text keys map here; data bars + icon sets render as separate layers. */
function withCFOverlay(
  base: CellFormat | null,
  o: ConditionalFormatStyle,
): CellFormat {
  const merged = { ...(base ?? ({} as CellFormat)) } as CellFormat;
  if (o.bg) merged.fill_color = o.bg;
  if (o.fc) merged.text_color = o.fc;
  if (o.bl != null) merged.bold = o.bl;
  if (o.it != null) merged.italic = o.it;
  if (o.ul != null) merged.underline = o.ul;
  if (o.cl != null) merged.strikethrough = o.cl;
  return merged;
}

function hexFade(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Geometry + paint for an in-cell data bar (positive grows right of the axis,
 *  negative grows left; axis defaults to the left edge for all-positive ranges). */
function dataBarStyle(db: NonNullable<ConditionalFormatStyle["dataBar"]>): React.CSSProperties {
  const axis = db.axisPosition ?? 0;
  const left = db.negative ? Math.max(0, axis - db.width) : axis;
  const color = db.negative ? db.negativeColor ?? "#d13438" : db.color;
  const background = db.gradient
    ? `linear-gradient(to ${db.negative ? "left" : "right"}, ${color}, ${hexFade(color, 0.35)})`
    : color;
  return {
    position: "absolute",
    top: 1,
    bottom: 1,
    left: `${left * 100}%`,
    width: `${db.width * 100}%`,
    background,
    borderRadius: 1,
    zIndex: 0,
    pointerEvents: "none",
  };
}

interface CellProps {
  row: number;
  col: number;
  width: number;
  height: number;
  cellData?: CellData | null;
  isSelected: boolean;
  isEditing: boolean;
  editValue: string;
  onEditValueChange: (v: string) => void;
  onClick: (row: number, col: number) => void;
  onDoubleClick: (row: number, col: number) => void;
  onEditCommit: () => void;
  onMouseDown?: (row: number, col: number, e: React.MouseEvent) => void;
  onMouseEnter?: (row: number, col: number, e: React.MouseEvent) => void;
  onContextMenu?: (row: number, col: number, e: React.MouseEvent) => void;
  isMultiSelection?: boolean;
  /** Effective format applied to the editor input (incl. pending empty-cell
   *  format) so typed text shows the chosen size/font/weight live. */
  editFormat?: CellFormat | null;
  stickyLeft?: number;
  /** Conditional-formatting overlay for this cell, if any rule matched. */
  cfOverlay?: ConditionalFormatStyle;
}

function getTextStyle(format: CellFormat | null | undefined): React.CSSProperties {
  if (!format) return {};
  const s: React.CSSProperties = {};
  if (format.font_size) s.fontSize = `${format.font_size}px`;
  if (format.font_family) s.fontFamily = format.font_family;
  if (format.bold) s.fontWeight = "bold";
  if (format.italic) s.fontStyle = "italic";
  if (format.underline) {
    s.textDecoration = format.strikethrough ? "underline line-through" : "underline";
  } else if (format.strikethrough) {
    s.textDecoration = "line-through";
  }
  if (format.text_color) s.color = format.text_color;
  return s;
}

// Default gridlines are drawn as right + bottom box-shadows (top/left come from
// neighbours), so they sit UNDER user borders and never miter-notch them. User
// borders are real CSS borders (supports thin/medium/thick/dashed/dotted), and
// the gridline shadow is suppressed on any side that has an explicit border so
// thick edges stay continuous (no gaps at cell joins).
function getBorderStyle(format: CellFormat | null | undefined): React.CSSProperties {
  const grid = TOKENS.borderGrid;
  // CSS rendering per Excel line style (width preserved; dash-dot families are
  // approximated as dashed at the right width since CSS borders can't dash-dot).
  const map: Record<string, string> = {
    hair: "1px dotted",
    thin: "1px solid",
    medium: "2px solid",
    thick: "3px solid",
    dashed: "1px dashed",
    dotted: "1px dotted",
    double: "3px double",
    dashdot: "1px dashed",
    dashdotdot: "1px dashed",
    mdashed: "2px dashed",
    mdashdot: "2px dashed",
    mdashdotdot: "2px dashed",
    slantdashdot: "2px dashed",
  };
  const fallback = format?.border_color ?? "#000000";
  // Per-edge colour: prefer the edge override, then the single border_color.
  const side = (b: string | null | undefined, edgeColor: string | null | undefined) =>
    b && b !== "none"
      ? `${map[b] ?? "1px solid"} ${edgeColor ?? fallback}`
      : undefined;

  const r = side(format?.border_right, format?.border_color_right);
  const b = side(format?.border_bottom, format?.border_color_bottom);
  const t = side(format?.border_top, format?.border_color_top);
  const l = side(format?.border_left, format?.border_color_left);

  const shadows: string[] = [];
  if (!r) shadows.push(`inset -1px 0 0 0 ${grid}`);
  if (!b) shadows.push(`inset 0 -1px 0 0 ${grid}`);

  const style: React.CSSProperties = {};
  if (shadows.length) style.boxShadow = shadows.join(", ");
  if (t) style.borderTop = t;
  if (r) style.borderRight = r;
  if (b) style.borderBottom = b;
  if (l) style.borderLeft = l;
  return style;
}

export function Cell({
  row,
  col,
  width,
  height,
  cellData,
  isSelected,
  isEditing,
  editValue,
  onEditValueChange,
  onClick,
  onDoubleClick,
  onEditCommit,
  onMouseDown,
  onMouseEnter,
  onContextMenu,
  isMultiSelection = false,
  editFormat,
  stickyLeft,
  cfOverlay,
}: CellProps) {
  const baseFormat = cellData?.format ?? null;
  const format = cfOverlay ? withCFOverlay(baseFormat, cfOverlay) : baseFormat;
  const dataBar = cfOverlay?.dataBar ?? null;
  const iconSet = cfOverlay?.iconSet ?? null;
  const iconCount = iconSet ? ICON_SET_CONFIGS[iconSet.setId]?.iconCount ?? 3 : 0;
  // Hide the value when a rule requests it (icon-only, or "show data bars only").
  const hideText = !!cfOverlay?.skipText || !!iconSet?.showIconOnly;
  const displayValue = cellData?.computed_value ?? cellData?.value ?? "";
  const hasContent =
    displayValue !== null && displayValue !== undefined && String(displayValue) !== "";

  // Cell background — explicit only when the cell needs to mask spill from
  // neighbours; otherwise transparent so prior cells' overflow can show.
  const explicitFill = format?.fill_color && format.fill_color !== "#FFFFFF"
    ? format.fill_color
    : null;
  let bgColor: string | undefined;
  if (explicitFill) bgColor = explicitFill;
  else if (isEditing) bgColor = "#fff";
  else if (isSelected && !isMultiSelection) bgColor = TOKENS.selectedCell;
  else if (hasContent) bgColor = "#fff";

  const isFrozenCol = stickyLeft !== undefined;
  const align: "left" | "center" | "right" = (format?.h_align ?? "left") as "left" | "center" | "right";
  const wrap = format?.wrap ?? false;

  const cellStyle: React.CSSProperties = {
    width,
    minWidth: width,
    height,
    position: isFrozenCol ? "sticky" : "relative",
    ...(isFrozenCol ? { left: stickyLeft, zIndex: 10 } : {}),
    overflow: wrap ? "hidden" : "visible",
    ...getBorderStyle(format),
    ...(bgColor ? { backgroundColor: bgColor } : {}),
    ...(isSelected && !isEditing && !isMultiSelection
      ? { outline: `2px solid ${TOKENS.sheetsGreen}`, outlineOffset: "-2px", zIndex: 15 }
      : {}),
    cursor: "cell",
    fontSize: "11px",
  };

  // Vertical center via lineHeight when single-line.

  return (
    <div
      className={[
        "shrink-0",
        isEditing ? "select-text z-20" : "select-none",
      ].join(" ")}
      style={cellStyle}
      onMouseDown={(e) => {
        const t = e.target as HTMLElement;
        if (t.closest("input, textarea")) return;
        onMouseDown?.(row, col, e);
      }}
      onMouseEnter={(e) => onMouseEnter?.(row, col, e)}
      onContextMenu={(e) => onContextMenu?.(row, col, e)}
      onClick={() => onClick(row, col)}
      onDoubleClick={() => onDoubleClick(row, col)}
      data-row={row}
      data-col={col}
    >
      {dataBar && !isEditing && <div style={dataBarStyle(dataBar)} />}
      {iconSet && !isEditing && (
        <span
          style={{
            position: "absolute",
            left: 3,
            top: 0,
            height: "100%",
            display: "flex",
            alignItems: "center",
            zIndex: 1,
            pointerEvents: "none",
          }}
        >
          <CFIconGlyph setId={iconSet.setId} index={iconSet.iconIndex} count={iconCount} />
        </span>
      )}
      {isEditing ? (
        <input
          autoFocus
          value={editValue}
          onChange={(e) => onEditValueChange(e.target.value)}
          // Stop mouse/click/dblclick from bubbling to the cell — otherwise
          // the cell's onClick fires `commitEdit` mid-drag and the text
          // selection is lost the instant you release the mouse.
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === "Tab") {
              e.preventDefault();
              onEditCommit();
            } else if (e.key === "Escape") {
              onEditCommit();
            }
          }}
          onBlur={onEditCommit}
          style={{
            // Auto-grow editor to fit content so the full text is visible and
            // mouse-selectable (Excel parity). `field-sizing: content` grows
            // the input width to its value; we anchor it absolutely so it can
            // overflow the cell to the right instead of resizing the cell.
            position: "absolute",
            top: 0,
            left: 0,
            height: "100%",
            minWidth: width,
            maxWidth: 480,
            fieldSizing: "content",
            border: `2px solid ${TOKENS.sheetsGreen}`,
            outline: "none",
            background: "#fff",
            padding: "0 4px",
            zIndex: 30,
            boxSizing: "border-box",
            // Use the effective edit format (incl. pending empty-cell format)
            // so typed text shows the chosen size/font/weight/etc live.
            fontSize: `${(editFormat ?? format)?.font_size ?? 11}px`,
            fontFamily: (editFormat ?? format)?.font_family ?? undefined,
            fontWeight: (editFormat ?? format)?.bold ? "bold" : undefined,
            fontStyle: (editFormat ?? format)?.italic ? "italic" : undefined,
            textDecoration: (editFormat ?? format)?.underline
              ? ((editFormat ?? format)?.strikethrough ? "underline line-through" : "underline")
              : (editFormat ?? format)?.strikethrough ? "line-through" : undefined,
            color: (editFormat ?? format)?.text_color ?? undefined,
            userSelect: "text",
            WebkitUserSelect: "text",
          }}
        />
      ) : hasContent && !hideText ? (
        // Text is anchored at the cell's LEFT edge and allowed to grow to its
        // content width — so overflow ALWAYS spills to the RIGHT, never into
        // the cell on the left (regardless of h-align). When the text fits,
        // `min-width: cell` + `text-align` positions it left/center/right
        // inside its own cell. `wrap` clips to the cell and wraps to lines.
        // An icon-set glyph (when present) reserves ~18px on the left.
        <div
          style={{
            position: "absolute",
            top: 0,
            left: iconSet ? 20 : 4,
            height: "100%",
            minWidth: (iconSet ? width - 24 : width - 8),
            width: wrap ? (iconSet ? width - 24 : width - 8) : "max-content",
            maxWidth: wrap ? (iconSet ? width - 24 : width - 8) : undefined,
            textAlign: align,
            whiteSpace: wrap ? "pre-wrap" : "nowrap",
            lineHeight: `${height}px`,
            display: "block",
            overflow: "visible",
            userSelect: "text",
            WebkitUserSelect: "text",
            pointerEvents: "none",
            ...getTextStyle(format),
          }}
        >
          {String(displayValue)}
        </div>
      ) : null}
    </div>
  );
}
