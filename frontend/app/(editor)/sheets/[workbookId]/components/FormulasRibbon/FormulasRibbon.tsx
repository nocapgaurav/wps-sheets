"use client";

// FOUNDATION: Adapted from rl_components/excel/components/ribbons/formulas/FormulasRibbon.tsx
// Function lists REUSED from rl_components/excel/components/ribbons/formulas/formulaFunctions.ts
// Icons + atoms swapped to this project's system (RibbonButton, RibbonDropdown, AppIcons).

import { useState, useRef, useEffect } from "react";
import { hasFunction } from "@/sheets/formula";
import {
  RecentlyUsedIcon,
  FinancialIcon,
  LogicalIcon,
  TextFunctionIcon,
  DateTimeIcon,
  LookupIcon,
  MathIcon,
  StatisticsIcon,
  EngineeringIcon,
  InfoFunctionIcon,
  DatabaseFunctionIcon,
  NameManagerIcon,
  CrossTableIcon,
  LocateRefIcon,
  RecalculateIcon,
  ChevronDownIcon,
} from "@/sheets/ui/icons/AppIcons";
import { RibbonDropdown } from "../RibbonDropdown";
import { RibbonPill, RibbonPillDivider } from "../RibbonPill";

// ── Static function category config ──────────────────────────────────────────
// REUSED: function lists from rl_components/excel/components/ribbons/formulas/formulaFunctions.ts

const FINANCIAL_FUNCTIONS = [
  "ACCRINT", "DB", "DDB", "EFFECT", "FV", "INTRATE", "IPMT", "IRR",
  "MIRR", "NOMINAL", "NPER", "NPV", "PMT", "PPMT", "PV",
  "RATE", "RRI", "SLN", "SYD", "XIRR", "XNPV", "YIELD",
];

const LOGICAL_FUNCTIONS = [
  "AND", "FALSE", "IF", "IFERROR", "IFNA", "IFS", "LAMBDA",
  "LET", "NOT", "OR", "SWITCH", "TRUE", "XOR",
];

const TEXT_FUNCTIONS = [
  "CHAR", "CLEAN", "CODE", "CONCAT", "DOLLAR", "EXACT", "FIND",
  "FIXED", "LEFT", "LEN", "LOWER", "MID", "PROPER", "REPLACE",
  "REPT", "RIGHT", "SEARCH", "SUBSTITUTE", "TEXT", "TEXTJOIN",
  "TEXTSPLIT", "TRIM", "UPPER", "VALUE",
];

const DATE_TIME_FUNCTIONS = [
  "DATE", "DATEVALUE", "DAY", "DAYS", "EDATE", "EOMONTH", "HOUR",
  "MINUTE", "MONTH", "NETWORKDAYS", "NOW", "SECOND", "TIME",
  "TODAY", "WEEKDAY", "WEEKNUM", "WORKDAY", "YEAR", "YEARFRAC",
];

const LOOKUP_FUNCTIONS = [
  "ADDRESS", "CHOOSE", "COLUMN", "COLUMNS", "FILTER", "FORMULATEXT",
  "HLOOKUP", "INDEX", "INDIRECT", "LOOKUP", "MATCH", "OFFSET",
  "ROW", "ROWS", "SORT", "SORTBY", "TRANSPOSE", "UNIQUE",
  "VLOOKUP", "XLOOKUP", "XMATCH",
];

const MATH_FUNCTIONS = [
  "ABS", "CEILING.MATH", "COMBIN", "EXP", "FACT", "FLOOR.MATH",
  "INT", "LN", "LOG", "LOG10", "MOD", "PI", "POWER",
  "PRODUCT", "QUOTIENT", "RAND", "RANDBETWEEN", "ROUND", "ROUNDDOWN",
  "ROUNDUP", "SEQUENCE", "SIGN", "SIN", "SQRT", "SUM",
  "SUMIF", "SUMIFS", "SUMPRODUCT", "TAN", "TRUNC",
];

const STATISTICAL_FUNCTIONS = [
  "AVERAGE", "AVERAGEIF", "AVERAGEIFS", "COUNT", "COUNTA", "COUNTBLANK",
  "COUNTIF", "COUNTIFS", "LARGE", "MAX", "MAXIFS", "MEDIAN",
  "MIN", "MINIFS", "MODE.SNGL", "PERCENTILE.INC", "RANK.EQ",
  "SMALL", "STDEV.P", "STDEV.S", "VAR.P", "VAR.S",
];

const ENGINEERING_FUNCTIONS = [
  "BIN2DEC", "BIN2HEX", "DEC2BIN", "DEC2HEX", "DELTA", "ERF",
  "GESTEP", "HEX2BIN", "HEX2DEC", "IMABS", "IMAGINARY", "IMREAL",
  "IMSUM", "IMSUB", "IMPRODUCT",
];

const INFORMATION_FUNCTIONS = [
  "ERROR.TYPE", "ISBLANK", "ISERR", "ISERROR", "ISEVEN", "ISFORMULA",
  "ISLOGICAL", "ISNA", "ISNONTEXT", "ISNUMBER", "ISODD", "ISREF",
  "ISTEXT", "N", "NA", "SHEET", "SHEETS", "TYPE",
];

const DATABASE_FUNCTIONS = [
  "DAVERAGE", "DCOUNT", "DCOUNTA", "DGET", "DMAX", "DMIN",
  "DPRODUCT", "DSTDEV", "DSTDEVP", "DSUM", "DVAR", "DVARP",
];

const RECENTLY_USED = ["SUM", "AVERAGE", "IF", "COUNT", "MAX", "MIN", "VLOOKUP", "INDEX"];

const CALCULATION_OPTIONS = [
  "Automatic",
  "Automatic Except for Data Tables",
  "Manual",
] as const;

type CalculationOption = typeof CALCULATION_OPTIONS[number];

// ── Shared sub-component ──────────────────────────────────────────────────────

/** A function-category dropdown: label + scrollable list of formula names.
 *  Menu uses `position: fixed` + portal-style high z-index so it escapes the
 *  ribbon's `overflow-x-auto` clipping (which would otherwise hide it behind
 *  the formula bar below). Same approach the sibling `RibbonDropdown` uses. */
function FunctionCategoryDropdown({
  label,
  icon,
  functions,
  onSelect,
}: {
  label: string;
  icon: React.ReactNode;
  functions: string[];
  onSelect?: (fn: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Position the menu just below the trigger using viewport coords. Recomputed
  // every time `open` flips so the menu lands correctly even if the ribbon was
  // scrolled horizontally between opens.
  useEffect(() => {
    if (!open) {
      setMenuPos(null);
      return;
    }
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    setMenuPos({ top: rect.bottom + 2, left: rect.left });
  }, [open]);

  // Click-outside dismisses. Check BOTH the trigger wrapper and the floating
  // menu so clicks on a menu item don't immediately close before onClick fires.
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      const inWrap = wrapRef.current?.contains(target);
      const inMenu = menuRef.current?.contains(target);
      if (!inWrap && !inMenu) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        className={[
          "flex items-center gap-1.5 rounded px-2 py-1 text-[13px] font-medium transition-colors whitespace-nowrap",
          open
            ? "bg-gray-100 text-wps-text-primary"
            : "text-wps-text-primary hover:bg-gray-100",
        ].join(" ")}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        title={label}
      >
        <span className="flex h-4 w-4 items-center justify-center shrink-0">
          {icon}
        </span>
        <span>{label}</span>
        <ChevronDownIcon className="h-3 w-3 text-wps-text-secondary" />
      </button>

      {open && menuPos && (
        <div
          ref={menuRef}
          className="w-44 max-h-56 overflow-y-auto rounded-md border border-wps-border bg-white py-1 shadow-wps-card scrollbar-thin"
          style={{ position: "fixed", top: menuPos.top, left: menuPos.left, zIndex: 1000 }}
        >
          {functions.map((fn) => {
            // Engine-aware availability: any function the registry doesn't
            // know about is rendered greyed-out + non-clickable so users
            // can't pick a name that would just produce `#NAME?`.
            const available = hasFunction(fn);
            return (
              <button
                key={fn}
                disabled={!available}
                title={available ? fn : `${fn} — not implemented in this build`}
                className={[
                  "w-full px-3 py-0.5 text-left text-xs font-mono",
                  available
                    ? "hover:bg-gray-50 cursor-pointer"
                    : "text-gray-300 cursor-not-allowed",
                ].join(" ")}
                onClick={() => {
                  if (!available) return;
                  onSelect?.(fn);
                  setOpen(false);
                }}
              >
                {fn}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

interface FormulasRibbonProps {
  /** Click on a function name in any category dropdown → caller inserts
   *  `=<NAME>(` into the active cell and enters edit mode. */
  onInsertFunction?: (name: string) => void;
}

export function FormulasRibbon({ onInsertFunction }: FormulasRibbonProps = {}) {
  const [calcOption, setCalcOption] = useState<CalculationOption>("Automatic");

  return (
    <div className="flex h-[40px] items-center justify-[safe_center] overflow-x-auto bg-wps-bg-ribbon px-2 scrollbar-hide">
      {/* Function Library — flat single row matching WPS reference */}
      <div className="flex items-center">
        <FunctionCategoryDropdown
          label="Recently Used"
          icon={<RecentlyUsedIcon className="h-3.5 w-3.5" />}
          functions={RECENTLY_USED}
          onSelect={onInsertFunction}
        />
        <FunctionCategoryDropdown
          label="Financial"
          icon={<FinancialIcon className="h-3.5 w-3.5" />}
          functions={FINANCIAL_FUNCTIONS}
          onSelect={onInsertFunction}
        />
        <FunctionCategoryDropdown
          label="Logical"
          icon={<LogicalIcon className="h-3.5 w-3.5" />}
          functions={LOGICAL_FUNCTIONS}
          onSelect={onInsertFunction}
        />
        <FunctionCategoryDropdown
          label="Text"
          icon={<TextFunctionIcon className="h-3.5 w-3.5" />}
          functions={TEXT_FUNCTIONS}
          onSelect={onInsertFunction}
        />
        <FunctionCategoryDropdown
          label="Date &amp; Time"
          icon={<DateTimeIcon className="h-3.5 w-3.5" />}
          functions={DATE_TIME_FUNCTIONS}
          onSelect={onInsertFunction}
        />
        <FunctionCategoryDropdown
          label="Lookup &amp; Reference"
          icon={<LookupIcon className="h-3.5 w-3.5" />}
          functions={LOOKUP_FUNCTIONS}
          onSelect={onInsertFunction}
        />
        <FunctionCategoryDropdown
          label="Math &amp; Trig"
          icon={<MathIcon className="h-3.5 w-3.5" />}
          functions={MATH_FUNCTIONS}
          onSelect={onInsertFunction}
        />
        <FunctionCategoryDropdown
          label="Statistical"
          icon={<StatisticsIcon className="h-3.5 w-3.5" />}
          functions={STATISTICAL_FUNCTIONS}
          onSelect={onInsertFunction}
        />
        <FunctionCategoryDropdown
          label="Engineering"
          icon={<EngineeringIcon className="h-3.5 w-3.5" />}
          functions={ENGINEERING_FUNCTIONS}
          onSelect={onInsertFunction}
        />
        <FunctionCategoryDropdown
          label="Information"
          icon={<InfoFunctionIcon className="h-3.5 w-3.5" />}
          functions={INFORMATION_FUNCTIONS}
          onSelect={onInsertFunction}
        />
        <FunctionCategoryDropdown
          label="Database"
          icon={<DatabaseFunctionIcon className="h-3.5 w-3.5" />}
          functions={DATABASE_FUNCTIONS}
          onSelect={onInsertFunction}
        />
      </div>

      <RibbonPillDivider />

      <RibbonPill
        icon={<NameManagerIcon className="h-4 w-4" />}
        label="Name Manager"
        iconColor="#5f6368"
        onClick={() => { /* TODO */ }}
      />
      <RibbonPill
        icon={<CrossTableIcon className="h-4 w-4" />}
        label="Cross-Table Reference"
        iconColor="#5f6368"
        onClick={() => { /* TODO */ }}
      />

      <RibbonPillDivider />

      <RibbonPill
        icon={<LocateRefIcon className="h-4 w-4" />}
        label="Locate Referenced Cell"
        iconColor="#5f6368"
        onClick={() => { /* TODO */ }}
      />

      <RibbonPillDivider />

      <RibbonPill
        icon={<RecalculateIcon className="h-4 w-4" />}
        label="Recalculate"
        iconColor="#5f6368"
        onClick={() => { /* TODO */ }}
      />
      <div className="ml-1">
        <RibbonDropdown label={`Calc: ${calcOption === "Automatic" ? "Auto" : calcOption === "Manual" ? "Manual" : "Auto*"}`}>
          {CALCULATION_OPTIONS.map((opt) => (
            <button
              key={opt}
              className={[
                "w-full px-3 py-1 text-left text-xs hover:bg-gray-50",
                calcOption === opt ? "font-semibold text-wps-sheets-green" : "",
              ].join(" ")}
              onClick={() => setCalcOption(opt)}
            >
              {opt}
            </button>
          ))}
        </RibbonDropdown>
      </div>
    </div>
  );
}
