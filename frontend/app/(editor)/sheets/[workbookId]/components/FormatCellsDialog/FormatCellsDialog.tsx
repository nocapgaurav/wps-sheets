"use client";

import { useState } from "react";
import { useFormatCells } from "@/sheets/hooks/useCells";
import type { CellFormat, CellFormatCreate, NumberFormatKey, BorderStyle } from "@/sheets/types/CellFormat";
import Modal from "../Modal";

// ── Types ─────────────────────────────────────────────────────────────────

type FormatTab = "number" | "cell" | "text";

export interface FormatCellsDialogProps {
  open: boolean;
  onClose: () => void;
  sheetId: number;
  range: string;
  currentFormat: CellFormat | null;
}

// ── Constants ─────────────────────────────────────────────────────────────

const NUMBER_CATEGORIES: { key: NumberFormatKey; label: string }[] = [
  { key: "general", label: "General" },
  { key: "number", label: "Number" },
  { key: "currency", label: "Currency" },
  { key: "accounting", label: "Accounting" },
  { key: "date", label: "Date" },
  { key: "time", label: "Time" },
  { key: "percentage", label: "Percentage" },
  { key: "fraction", label: "Fraction" },
  { key: "scientific", label: "Scientific" },
  { key: "text", label: "Text" },
  { key: "custom", label: "Custom" },
];

const FONT_FAMILIES = [
  "宋体", "Arial", "Cambria", "Comic Sans MS", "Courier New",
  "Georgia", "Helvetica", "Impact", "Lucida Console", "Segoe UI",
  "Tahoma", "Times New Roman", "Trebuchet MS", "Verdana",
];

const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 48, 72];

const BORDER_STYLES: BorderStyle[] = ["none", "thin", "medium", "thick", "dashed", "dotted"];

const COLORS = [
  "#000000", "#434343", "#666666", "#999999", "#b7b7b7", "#cccccc", "#d9d9d9", "#ffffff",
  "#ff0000", "#ff9900", "#ffff00", "#00ff00", "#00ffff", "#4a86e8", "#0000ff", "#9900ff",
  "#ff00ff", "#ff4444", "#ffbb33", "#aaff00", "#00dd77", "#33bbff", "#6655cc", "#cc44bb",
];

// ── Sub-components ────────────────────────────────────────────────────────

interface ColorPickerProps {
  label: string;
  value: string | null;
  onChange: (color: string | null) => void;
}

function ColorPicker({ label, value, onChange }: ColorPickerProps) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm font-semibold text-[#323130]">{label}</span>
      <div className="flex flex-wrap gap-1">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            title={c}
            className={`h-6 w-6 rounded-sm border border-[#ccc] ${value === c ? "ring-2 ring-[#107c41] ring-offset-1" : ""}`}
            style={{ backgroundColor: c }}
            onClick={() => onChange(value === c ? null : c)}
          />
        ))}
      </div>
      {value && (
        <button
          type="button"
          className="mt-1 text-left text-xs text-[#107c41] hover:underline"
          onClick={() => onChange(null)}
        >
          Clear
        </button>
      )}
    </div>
  );
}

// ── Number Tab ────────────────────────────────────────────────────────────

interface NumberTabProps {
  category: NumberFormatKey;
  onCategoryChange: (cat: NumberFormatKey) => void;
  decimals: number;
  onDecimalsChange: (d: number) => void;
  currencySymbol: string;
  onCurrencySymbolChange: (s: string) => void;
  customPattern: string;
  onCustomPatternChange: (p: string) => void;
}

function NumberTab({
  category, onCategoryChange, decimals, onDecimalsChange,
  currencySymbol, onCurrencySymbolChange, customPattern, onCustomPatternChange,
}: NumberTabProps) {
  return (
    <div className="flex gap-4">
      {/* Category list */}
      <div className="w-44 overflow-y-auto rounded border border-[#8a8886]" style={{ maxHeight: 260 }}>
        {NUMBER_CATEGORIES.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            className={`w-full cursor-pointer border-0 px-3 py-2 text-left text-sm ${
              category === key ? "bg-[#edebe9] font-semibold text-[#323130]" : "bg-white text-[#323130] hover:bg-[#f3f2f1]"
            }`}
            onClick={() => onCategoryChange(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Options panel */}
      <div className="flex flex-1 flex-col gap-4">
        {(category === "number" || category === "currency" || category === "accounting" || category === "percentage") && (
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-[#323130]">Decimal places</label>
            <div className="flex items-center gap-2">
              <input
                type="range" min={0} max={10} value={decimals}
                onChange={(e) => onDecimalsChange(Number(e.target.value))}
                className="flex-1"
              />
              <span className="w-6 text-sm text-[#323130]">{decimals}</span>
            </div>
          </div>
        )}
        {(category === "currency" || category === "accounting") && (
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-[#323130]">Currency symbol</label>
            <select
              value={currencySymbol}
              onChange={(e) => onCurrencySymbolChange(e.target.value)}
              className="h-8 rounded-sm border border-[#8a8886] px-2 text-sm text-[#323130] focus:outline-none"
            >
              {["$", "€", "£", "¥", "₹", "₩", "Fr", "kr"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        )}
        {category === "custom" && (
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-[#323130]">Type</label>
            <input
              type="text"
              value={customPattern}
              onChange={(e) => onCustomPatternChange(e.target.value)}
              className="h-8 rounded-sm border border-[#8a8886] px-2 text-sm text-[#323130] focus:outline-none"
              placeholder='e.g. #,##0.00'
            />
          </div>
        )}
        {category === "general" && (
          <p className="text-sm text-[#605e5c]">General format cells have no specific number format.</p>
        )}
      </div>
    </div>
  );
}

// ── Cell Tab ──────────────────────────────────────────────────────────────

interface CellTabProps {
  fillColor: string | null;
  onFillColorChange: (c: string | null) => void;
  borderStyle: BorderStyle;
  onBorderStyleChange: (s: BorderStyle) => void;
  borderColor: string | null;
  onBorderColorChange: (c: string | null) => void;
}

function CellTab({
  fillColor, onFillColorChange, borderStyle, onBorderStyleChange,
  borderColor, onBorderColorChange,
}: CellTabProps) {
  return (
    <div className="flex flex-col gap-5">
      <ColorPicker label="Fill color" value={fillColor} onChange={onFillColorChange} />
      <div className="flex flex-col gap-1">
        <label className="text-sm font-semibold text-[#323130]">Border style</label>
        <div className="flex flex-wrap gap-2">
          {BORDER_STYLES.map((s) => (
            <button
              key={s}
              type="button"
              className={`rounded border px-3 py-1 text-xs capitalize ${
                borderStyle === s
                  ? "border-[#107c41] bg-[#107c41] text-white"
                  : "border-[#8a8886] bg-white text-[#323130] hover:bg-[#f3f2f1]"
              }`}
              onClick={() => onBorderStyleChange(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <ColorPicker label="Border color" value={borderColor} onChange={onBorderColorChange} />
    </div>
  );
}

// ── Text Tab ──────────────────────────────────────────────────────────────

interface TextTabProps {
  fontFamily: string;
  onFontFamilyChange: (f: string) => void;
  fontSize: number;
  onFontSizeChange: (n: number) => void;
  bold: boolean; onBoldToggle: () => void;
  italic: boolean; onItalicToggle: () => void;
  underline: boolean; onUnderlineToggle: () => void;
  strikethrough: boolean; onStrikethroughToggle: () => void;
  hAlign: "left" | "center" | "right" | null;
  onHAlignChange: (a: "left" | "center" | "right") => void;
  vAlign: "top" | "middle" | "bottom" | null;
  onVAlignChange: (a: "top" | "middle" | "bottom") => void;
  wrap: boolean; onWrapToggle: () => void;
}

function TextTab({
  fontFamily, onFontFamilyChange, fontSize, onFontSizeChange,
  bold, onBoldToggle, italic, onItalicToggle, underline, onUnderlineToggle,
  strikethrough, onStrikethroughToggle,
  hAlign, onHAlignChange, vAlign, onVAlignChange, wrap, onWrapToggle,
}: TextTabProps) {
  const toggleBtn = (active: boolean) =>
    `h-8 w-8 rounded-sm border text-sm ${
      active ? "border-[#107c41] bg-[#107c41] text-white" : "border-[#8a8886] bg-white text-[#323130] hover:bg-[#f3f2f1]"
    }`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="mb-1 block text-sm font-semibold text-[#323130]">Font family</label>
          <select
            value={fontFamily}
            onChange={(e) => onFontFamilyChange(e.target.value)}
            className="h-8 w-full rounded-sm border border-[#8a8886] px-2 text-sm text-[#323130] focus:outline-none"
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>
            ))}
          </select>
        </div>
        <div className="w-24">
          <label className="mb-1 block text-sm font-semibold text-[#323130]">Size</label>
          <select
            value={fontSize}
            onChange={(e) => onFontSizeChange(Number(e.target.value))}
            className="h-8 w-full rounded-sm border border-[#8a8886] px-2 text-sm text-[#323130] focus:outline-none"
          >
            {FONT_SIZES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-[#323130]">Style</span>
        <div className="flex gap-2">
          <button type="button" className={toggleBtn(bold)} onClick={onBoldToggle} title="Bold"><strong>B</strong></button>
          <button type="button" className={toggleBtn(italic)} onClick={onItalicToggle} title="Italic"><em>I</em></button>
          <button type="button" className={toggleBtn(underline)} onClick={onUnderlineToggle} title="Underline"><u>U</u></button>
          <button type="button" className={toggleBtn(strikethrough)} onClick={onStrikethroughToggle} title="Strikethrough"><s>S</s></button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-[#323130]">Alignment</span>
        <div className="grid grid-cols-3 gap-1">
          {(["left", "center", "right"] as const).map((a) => (
            <button
              key={a}
              type="button"
              className={`rounded-sm border px-2 py-1 text-xs capitalize ${
                hAlign === a ? "border-[#107c41] bg-[#107c41] text-white" : "border-[#8a8886] bg-white text-[#323130] hover:bg-[#f3f2f1]"
              }`}
              onClick={() => onHAlignChange(a)}
            >
              {a}
            </button>
          ))}
          {(["top", "middle", "bottom"] as const).map((a) => (
            <button
              key={a}
              type="button"
              className={`rounded-sm border px-2 py-1 text-xs capitalize ${
                vAlign === a ? "border-[#107c41] bg-[#107c41] text-white" : "border-[#8a8886] bg-white text-[#323130] hover:bg-[#f3f2f1]"
              }`}
              onClick={() => onVAlignChange(a)}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm text-[#323130]">
        <input
          type="checkbox"
          checked={wrap}
          onChange={onWrapToggle}
          className="h-4 w-4 accent-[#107c41]"
        />
        Wrap text
      </label>
    </div>
  );
}

// ── Main Dialog ───────────────────────────────────────────────────────────

export default function FormatCellsDialog({ open, onClose, sheetId, range, currentFormat }: FormatCellsDialogProps) {
  const [activeTab, setActiveTab] = useState<FormatTab>("number");

  // Number tab state
  const [category, setCategory] = useState<NumberFormatKey>(currentFormat?.number_format ?? "general");
  const [decimals, setDecimals] = useState(2);
  const [currencySymbol, setCurrencySymbol] = useState("$");
  const [customPattern, setCustomPattern] = useState(currentFormat?.number_format_pattern ?? "");

  // Cell tab state
  const [fillColor, setFillColor] = useState<string | null>(currentFormat?.fill_color ?? null);
  const [borderStyle, setBorderStyle] = useState<BorderStyle>(currentFormat?.border_top ?? "thin");
  const [borderColor, setBorderColor] = useState<string | null>(currentFormat?.border_color ?? null);

  // Text tab state
  const [fontFamily, setFontFamily] = useState(currentFormat?.font_family ?? "宋体");
  const [fontSize, setFontSize] = useState(currentFormat?.font_size ?? 11);
  const [bold, setBold] = useState(currentFormat?.bold ?? false);
  const [italic, setItalic] = useState(currentFormat?.italic ?? false);
  const [underline, setUnderline] = useState(currentFormat?.underline ?? false);
  const [strikethrough, setStrikethrough] = useState(currentFormat?.strikethrough ?? false);
  const [hAlign, setHAlign] = useState<"left" | "center" | "right" | null>(currentFormat?.h_align ?? null);
  const [vAlign, setVAlign] = useState<"top" | "middle" | "bottom" | null>(currentFormat?.v_align ?? null);
  const [wrap, setWrap] = useState(currentFormat?.wrap ?? false);

  const { trigger, isMutating } = useFormatCells(sheetId);

  const handleApply = async () => {
    const format: CellFormatCreate = {
      number_format: category,
      number_format_pattern: category === "custom" ? customPattern : null,
      fill_color: fillColor,
      border_top: borderStyle,
      border_right: borderStyle,
      border_bottom: borderStyle,
      border_left: borderStyle,
      border_color: borderColor,
      font_family: fontFamily,
      font_size: fontSize,
      bold,
      italic,
      underline,
      strikethrough,
      h_align: hAlign,
      v_align: vAlign,
      wrap,
    };
    await trigger({ range, format });
    onClose();
  };

  const TABS: { key: FormatTab; label: string }[] = [
    { key: "number", label: "Number" },
    { key: "cell", label: "Cell" },
    { key: "text", label: "Text" },
  ];

  const footer = (
    <>
      <button
        type="button"
        onClick={onClose}
        className="h-8 cursor-pointer rounded-sm border border-[#8a8886] bg-white px-4 text-sm font-semibold text-[#323130] hover:bg-[#f3f2f1]"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={handleApply}
        disabled={isMutating}
        className="h-8 cursor-pointer rounded-sm border border-[#107c41] bg-[#107c41] px-4 text-sm font-semibold text-white hover:bg-[#0e6b38] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isMutating ? "Applying…" : "Apply"}
      </button>
    </>
  );

  return (
    <Modal open={open} onClose={onClose} title="Format Cells" width={640} footer={footer}>
      {/* Tabs */}
      <div className="mb-4 flex gap-0 border-b border-[#edebe9]">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`relative px-4 py-2 text-sm font-medium ${
              activeTab === key ? "text-[#107c41]" : "text-[#605e5c] hover:text-[#323130]"
            }`}
          >
            {label}
            {activeTab === key && (
              <span className="absolute bottom-0 left-0 h-0.5 w-full bg-[#107c41]" />
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "number" && (
        <NumberTab
          category={category} onCategoryChange={setCategory}
          decimals={decimals} onDecimalsChange={setDecimals}
          currencySymbol={currencySymbol} onCurrencySymbolChange={setCurrencySymbol}
          customPattern={customPattern} onCustomPatternChange={setCustomPattern}
        />
      )}
      {activeTab === "cell" && (
        <CellTab
          fillColor={fillColor} onFillColorChange={setFillColor}
          borderStyle={borderStyle} onBorderStyleChange={setBorderStyle}
          borderColor={borderColor} onBorderColorChange={setBorderColor}
        />
      )}
      {activeTab === "text" && (
        <TextTab
          fontFamily={fontFamily} onFontFamilyChange={setFontFamily}
          fontSize={fontSize} onFontSizeChange={setFontSize}
          bold={bold} onBoldToggle={() => setBold((b) => !b)}
          italic={italic} onItalicToggle={() => setItalic((v) => !v)}
          underline={underline} onUnderlineToggle={() => setUnderline((v) => !v)}
          strikethrough={strikethrough} onStrikethroughToggle={() => setStrikethrough((v) => !v)}
          hAlign={hAlign} onHAlignChange={setHAlign}
          vAlign={vAlign} onVAlignChange={setVAlign}
          wrap={wrap} onWrapToggle={() => setWrap((v) => !v)}
        />
      )}
    </Modal>
  );
}
