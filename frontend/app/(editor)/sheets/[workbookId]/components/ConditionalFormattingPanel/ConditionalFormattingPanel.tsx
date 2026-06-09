"use client";

// WPS "New Formatting Rule" right-side panel. Renders as an in-flow flex
// sibling (w-[324px] shrink-0) so the grid contracts beside it. Highlight Cells
// Rules and Top/Bottom/Average Rules are implemented end-to-end; the remaining
// rule types are stubbed pending their own phases.

import { useEffect, useMemo, useState } from "react";
import type {
  ConditionalFormattingRule,
  ConditionalFormattingRuleCreate,
} from "@/sheets/conditionalFormatting/types";
import { PanelSelect } from "./PanelSelect";
import { FormatWithRow } from "./FormatWithRow";
import { ColorScalesPicker } from "./ColorScalesPicker";
import { DataBarsPicker } from "./DataBarsPicker";
import { IconSetsPicker } from "./IconSetsPicker";
import { IconThresholdEditor } from "./IconThresholdEditor";
import {
  CONDITION_OPTIONS,
  DATE_PERIOD_OPTIONS,
  DEFAULT_OPERATOR,
  FORMAT_PRESETS,
  OPERATORS_BY_CONDITION,
  RULE_TYPE_OPTIONS,
  TOP_BOTTOM_DIRECTIONS,
  buildColorScaleRule,
  buildDataBarRule,
  buildFormulaRule,
  buildHighlightRule,
  buildIconSetRule,
  buildTopBottomRule,
  defaultIconThresholds,
  iconCountOf,
  isAverageDirection,
  ruleToPanelState,
  valueArity,
  type ConditionType,
  type CustomFormat,
  type DataBarSelection,
  type FormatPreset,
  type IconThreshold,
  type RuleCategory,
  type TBDirection,
} from "./panelOptions";

export interface ConditionalFormattingPanelProps {
  open: boolean;
  selectionRange: string;
  initialCategory?: RuleCategory;
  initialCondition?: ConditionType;
  initialDatePeriod?: string;
  /** Pre-selected cell-value / specific-text operator (e.g. "lessThan").
   *  Overrides DEFAULT_OPERATOR[initialCondition] when present — without
   *  this, every Highlight-Cells submenu item would default to greaterThan. */
  initialOperator?: string;
  /** Pre-selected Top/Bottom mode from the ribbon submenu. */
  initialTopBottomMode?:
    | "top10"
    | "top10Percent"
    | "bottom10"
    | "bottom10Percent"
    | "aboveAverage"
    | "belowAverage";
  /** When set, the panel edits this existing rule (pre-filled; OK updates it). */
  editingRule?: ConditionalFormattingRule | null;
  onClose: () => void;
  onApply: (payload: ConditionalFormattingRuleCreate, editingId?: number) => void;
  onManage?: () => void;
}

const LABEL = "mb-2 block text-[14px] font-semibold text-[#1f2329]";
const INPUT =
  "h-10 w-full rounded-md border border-[#dadce0] bg-white px-3 text-[14px] text-[#1f2329] outline-none focus:border-[#2563eb] focus:ring-1 focus:ring-[#2563eb]";

export function ConditionalFormattingPanel({
  open,
  selectionRange,
  initialCategory = "highlight",
  initialCondition = "cell-value",
  initialDatePeriod = "today",
  initialOperator,
  initialTopBottomMode,
  editingRule = null,
  onClose,
  onApply,
  onManage,
}: ConditionalFormattingPanelProps) {
  const [category, setCategory] = useState<RuleCategory>(initialCategory);
  const [condition, setCondition] = useState<ConditionType>(initialCondition);
  const [operator, setOperator] = useState<string>(DEFAULT_OPERATOR[initialCondition] ?? "greaterThan");
  const [value1, setValue1] = useState("");
  const [value2, setValue2] = useState("");
  const [datePeriod, setDatePeriod] = useState(initialDatePeriod);
  const [preset, setPreset] = useState<FormatPreset>(FORMAT_PRESETS[0]);
  const [custom, setCustom] = useState<CustomFormat>({ bold: false, italic: false, underline: false, strikethrough: false });
  const [applyTo, setApplyTo] = useState(selectionRange);
  // "Applies to" range-picker: when active, selecting cells on the grid updates
  // applyTo live (the WPS range-collapse picker) without resetting the form.
  const [pickMode, setPickMode] = useState(false);
  // Top/Bottom/Average state
  const [tbDirection, setTbDirection] = useState<TBDirection>("top");
  const [tbCount, setTbCount] = useState("10");
  const [tbPercent, setTbPercent] = useState(false);
  // Color Scales state
  const [colorScaleId, setColorScaleId] = useState<string | null>(null);
  // Data Bar state
  const [dataBarSel, setDataBarSel] = useState<DataBarSelection | null>(null);
  const [dataBarBarsOnly, setDataBarBarsOnly] = useState(false);
  // Icon Sets state
  const [iconSetId, setIconSetId] = useState<string | null>(null);
  const [iconReversed, setIconReversed] = useState(false);
  const [iconShowOnly, setIconShowOnly] = useState(false);
  const [iconThresholds, setIconThresholds] = useState<IconThreshold[]>([]);
  // Custom Formula state
  const [formulaValue, setFormulaValue] = useState("");
  // Stop-If-True — once a rule with this flag wins on a cell, lower-priority
  // rules are skipped for that cell. Edge case for power users, but the
  // schema supports it so we expose the toggle.
  const [stopIfTrue, setStopIfTrue] = useState(false);

  // Re-seed every time the panel (re)opens — from an existing rule when editing,
  // otherwise from the menu item / current selection.
  useEffect(() => {
    if (!open) return;
    if (editingRule) {
      const s = ruleToPanelState(editingRule);
      setCategory(s.category);
      setCondition(s.condition);
      setOperator(s.operator);
      setValue1(s.value1);
      setValue2(s.value2);
      setDatePeriod(s.datePeriod);
      setPreset(s.preset);
      setCustom(s.custom);
      setApplyTo(editingRule.ranges);
      setTbDirection(s.tbDirection);
      setTbCount(s.tbCount);
      setTbPercent(s.tbPercent);
      setColorScaleId(s.colorScaleId);
      setDataBarSel(s.dataBarSel ?? { fill: "gradient", colorId: "blue" });
      setDataBarBarsOnly(editingRule.values?.[2] === "barsOnly");
      setIconSetId(s.iconSetId);
      setIconReversed(s.iconReversed);
      setIconShowOnly(s.iconShowOnly);
      setIconThresholds(s.iconThresholds);
      setFormulaValue(s.formulaValue);
      setStopIfTrue(!!editingRule.stop_if_true);
      return;
    }
    setCategory(initialCategory);
    setCondition(initialCondition);
    setOperator(initialOperator ?? DEFAULT_OPERATOR[initialCondition] ?? "greaterThan");
    setValue1("");
    setValue2("");
    setDatePeriod(initialDatePeriod);
    setPreset(FORMAT_PRESETS[0]);
    setCustom({ bold: false, italic: false, underline: false, strikethrough: false });
    setApplyTo(selectionRange);
    // Translate the ribbon's TopBottomMode into the panel's (direction, count,
    // percent) tuple. "top10Percent" → top + 10 + percent=true, etc.
    if (initialTopBottomMode) {
      const isBottom = initialTopBottomMode.startsWith("bottom");
      const isAbove = initialTopBottomMode === "aboveAverage";
      const isBelow = initialTopBottomMode === "belowAverage";
      const isPct = initialTopBottomMode.endsWith("Percent");
      setTbDirection(isAbove ? "aboveAvg" : isBelow ? "belowAvg" : isBottom ? "bottom" : "top");
      setTbCount("10");
      setTbPercent(isPct);
    } else {
      setTbDirection("top");
      setTbCount("10");
      setTbPercent(false);
    }
    setColorScaleId("GYR");
    setDataBarSel({ fill: "gradient", colorId: "blue" });
    setDataBarBarsOnly(false);
    setIconSetId("3-arrows-colored");
    setIconReversed(false);
    setIconShowOnly(false);
    setIconThresholds(defaultIconThresholds("3-arrows-colored"));
    setFormulaValue("");
    setStopIfTrue(false);
    // NOTE: selectionRange is intentionally NOT a dependency — it seeds applyTo
    // on open, but re-selecting cells on the grid (to re-pick "Applies to") must
    // NOT reset the whole rule form. Live re-picking is handled by the
    // pickMode effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    open,
    initialCategory,
    initialCondition,
    initialDatePeriod,
    initialOperator,
    initialTopBottomMode,
    editingRule,
  ]);

  // While the range-picker is active, mirror the live grid selection into the
  // "Applies to" field. Turn it off when the panel closes.
  useEffect(() => {
    if (pickMode && selectionRange) setApplyTo(selectionRange);
  }, [pickMode, selectionRange]);
  useEffect(() => {
    if (!open) setPickMode(false);
  }, [open]);

  const operators = OPERATORS_BY_CONDITION[condition];
  const arity = valueArity(condition, operator);
  const customActive = custom.bold || custom.italic || custom.underline || custom.strikethrough;
  const tbCountNum = parseInt(tbCount, 10);
  const tbNeedsCount = !isAverageDirection(tbDirection);

  const isValid = useMemo(() => {
    if (!applyTo.trim()) return false;
    if (category === "highlight") {
      if (arity === 2) return value1.trim() !== "" && value2.trim() !== "";
      if (arity === 1) return value1.trim() !== "";
      return true;
    }
    if (category === "topBottom") {
      if (!tbNeedsCount) return true;
      return !Number.isNaN(tbCountNum) && tbCountNum >= 1 && tbCountNum <= 1000;
    }
    if (category === "colorScale") return colorScaleId !== null;
    if (category === "dataBar") return dataBarSel !== null;
    if (category === "iconSet") return iconSetId !== null;
    if (category === "formula") return formulaValue.trim().length > 0;
    return false;
  }, [applyTo, category, arity, value1, value2, tbNeedsCount, tbCountNum, colorScaleId, dataBarSel, iconSetId, formulaValue]);

  if (!open) return null;

  const customOrNull = customActive ? custom : null;

  const editId = editingRule?.id;

  // Builders all hardcode `stop_if_true: false`; the panel layer overrides
  // it with the user's toggle here, so every rule type respects it without
  // touching the builder signatures.
  const withStop = (
    payload: ConditionalFormattingRuleCreate,
  ): ConditionalFormattingRuleCreate => ({ ...payload, stop_if_true: stopIfTrue });

  const handleOk = () => {
    if (!isValid) return;
    if (category === "colorScale" && colorScaleId) {
      onApply(withStop(buildColorScaleRule(colorScaleId, applyTo.trim())), editId);
      return;
    }
    if (category === "dataBar" && dataBarSel) {
      onApply(withStop(buildDataBarRule(dataBarSel, applyTo.trim(), dataBarBarsOnly)), editId);
      return;
    }
    if (category === "iconSet" && iconSetId) {
      onApply(
        withStop(
          buildIconSetRule(
            { setId: iconSetId, reversed: iconReversed, showIconOnly: iconShowOnly, thresholds: iconThresholds },
            applyTo.trim(),
          ),
        ),
        editId,
      );
      return;
    }
    if (category === "formula") {
      onApply(withStop(buildFormulaRule(formulaValue.trim(), preset, customOrNull, applyTo.trim())), editId);
      return;
    }
    if (category === "topBottom") {
      onApply(
        withStop(
          buildTopBottomRule({
            direction: tbDirection,
            count: tbCountNum,
            percent: tbPercent,
            preset,
            custom: customOrNull,
            applyTo: applyTo.trim(),
          }),
        ),
        editId,
      );
      return;
    }
    onApply(
      withStop(
        buildHighlightRule({
          condition,
          operator,
          value1,
          value2,
          datePeriod,
          preset,
          custom: customOrNull,
          applyTo: applyTo.trim(),
        }),
      ),
      editId,
    );
  };

  const handleReset = () => {
    setValue1("");
    setValue2("");
    setPreset(FORMAT_PRESETS[0]);
    setCustom({ bold: false, italic: false, underline: false, strikethrough: false });
  };

  return (
    <div className="flex h-full w-[324px] shrink-0 flex-col border-l border-[#e5e6eb] bg-white">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 pb-2 pt-4">
        <h2 className="flex-1 text-[16px] font-semibold text-[#1f2329]">{editingRule ? "Edit Formatting Rule" : "New Formatting Rule"}</h2>
        <span aria-hidden className="flex h-5 w-5 items-center justify-center rounded-full border border-[#c9cdd4] text-[11px] text-[#646a73]">?</span>
        <button type="button" onClick={onClose} aria-label="Close" className="flex h-7 w-7 items-center justify-center rounded hover:bg-[#f2f3f5]">
          <svg viewBox="0 0 16 16" className="h-4 w-4 text-[#646a73]" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" /></svg>
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 pb-4 pt-2">
        {/* Applies to */}
        <div className="mb-5">
          <label className={LABEL}>Applies to</label>
          <div className="relative">
            <input
              className={`${INPUT} pr-9`}
              value={applyTo}
              onChange={(e) => {
                setPickMode(false);
                setApplyTo(e.target.value);
              }}
            />
            <button
              type="button"
              aria-label="Pick range from the sheet"
              aria-pressed={pickMode}
              title={pickMode ? "Stop picking — select cells on the sheet" : "Pick range from the sheet"}
              onClick={() => setPickMode((m) => !m)}
              className={`absolute right-1.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded ${
                pickMode ? "bg-[#e6f4ea] text-[#1AAE6D]" : "text-[#646a73] hover:bg-gray-100"
              }`}
            >
              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.2"><rect x="2" y="2" width="12" height="12" rx="1" /><path d="M9 9l4 4M13 10v3h-3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
        </div>

        {/* Rule / Rule Type — WPS labels it "Rule" for categories with a
            sub-dropdown (Highlight, Top/Bottom), "Rule Type" otherwise. */}
        <div className="mb-3">
          <label className={LABEL}>
            {category === "highlight" || category === "topBottom" || category === "formula" ? "Rule" : "Rule Type"}
          </label>
          <PanelSelect<RuleCategory> value={category} options={RULE_TYPE_OPTIONS} onChange={setCategory} ariaLabel="Rule Type" />
        </div>

        {/* Highlight Cells Rules */}
        {category === "highlight" && (
          <>
            <div className="mb-3">
              <PanelSelect<ConditionType>
                value={condition}
                options={CONDITION_OPTIONS}
                ariaLabel="Condition"
                onChange={(c) => {
                  setCondition(c);
                  setOperator(DEFAULT_OPERATOR[c] ?? "");
                  setValue1("");
                  setValue2("");
                }}
              />
            </div>

            {operators.length > 0 && (
              <div className="mb-3">
                <PanelSelect value={operator} options={operators} onChange={setOperator} ariaLabel="Operator" />
              </div>
            )}

            {condition === "date-occurring" && (
              <div className="mb-3">
                <PanelSelect value={datePeriod} options={DATE_PERIOD_OPTIONS} onChange={setDatePeriod} ariaLabel="Date period" />
              </div>
            )}

            {arity > 0 && (
              <div className="mb-5 flex items-center gap-2">
                <input
                  className={INPUT}
                  value={value1}
                  onChange={(e) => setValue1(e.target.value)}
                  placeholder={condition === "specific-text" ? "Input text…" : "Input value…"}
                />
                {arity === 2 && (
                  <>
                    <span className="text-[13px] text-[#646a73]">and</span>
                    <input className={INPUT} value={value2} onChange={(e) => setValue2(e.target.value)} placeholder="Input value…" />
                  </>
                )}
              </div>
            )}
          </>
        )}

        {/* Top/Bottom/Average Rules */}
        {category === "topBottom" && (
          <>
            <div className="mb-3">
              <PanelSelect<TBDirection>
                value={tbDirection}
                options={TOP_BOTTOM_DIRECTIONS}
                ariaLabel="Direction"
                onChange={setTbDirection}
              />
            </div>
            {tbNeedsCount && (
              <div className="mb-5 flex items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={1000}
                  className={`${INPUT} flex-1`}
                  value={tbCount}
                  onChange={(e) => setTbCount(e.target.value)}
                />
                <label className="flex shrink-0 items-center gap-2 text-[14px] text-[#1f2329]">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#2563eb]"
                    checked={tbPercent}
                    onChange={(e) => setTbPercent(e.target.checked)}
                  />
                  Percent
                </label>
              </div>
            )}
          </>
        )}

        {/* Color Scales */}
        {category === "colorScale" && (
          <div className="mb-1">
            <ColorScalesPicker selected={colorScaleId} onSelect={setColorScaleId} />
          </div>
        )}

        {/* Data Bar */}
        {category === "dataBar" && (
          <div className="mb-1">
            <DataBarsPicker selected={dataBarSel} onSelect={setDataBarSel} />
            <label className="mt-3 flex items-center gap-2 text-[14px] text-[#1f2329]">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#2563eb]"
                checked={dataBarBarsOnly}
                onChange={(e) => setDataBarBarsOnly(e.target.checked)}
              />
              Show data bars only
            </label>
          </div>
        )}

        {/* Icon Sets */}
        {category === "iconSet" && iconSetId && (
          <div className="mb-1">
            <IconSetsPicker
              selected={iconSetId}
              onSelect={(id) => {
                setIconSetId(id);
                setIconThresholds(defaultIconThresholds(id));
              }}
            />
            <label className="mt-3 flex items-center gap-2 text-[14px] text-[#1f2329]">
              <input type="checkbox" className="h-4 w-4 accent-[#2563eb]" checked={iconReversed} onChange={(e) => setIconReversed(e.target.checked)} />
              Reverse icon order
            </label>
            <label className="mt-2 flex items-center gap-2 text-[14px] text-[#1f2329]">
              <input type="checkbox" className="h-4 w-4 accent-[#2563eb]" checked={iconShowOnly} onChange={(e) => setIconShowOnly(e.target.checked)} />
              Show icon only
            </label>
            <IconThresholdEditor
              setId={iconSetId}
              iconCount={iconCountOf(iconSetId)}
              reversed={iconReversed}
              thresholds={iconThresholds}
              onChange={setIconThresholds}
            />
          </div>
        )}

        {/* Custom Formula */}
        {category === "formula" && (
          <div className="mb-5">
            <input
              className={INPUT}
              value={formulaValue}
              onChange={(e) => setFormulaValue(e.target.value)}
              placeholder="Value or Formula"
              spellCheck={false}
            />
          </div>
        )}

        {/* Format with — shared by Highlight + Top/Bottom + Custom Formula */}
        {(category === "highlight" || category === "topBottom" || category === "formula") && (
          <div className="mb-1">
            <label className={LABEL}>Format with</label>
            <FormatWithRow preset={preset} onPresetChange={setPreset} custom={custom} onCustomChange={setCustom} />
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 pb-4">
        {/* Stop-If-True toggle — when ON, lower-priority rules are skipped
            for cells where this rule matched. Edge case for power users
            but the backend supports it, so we expose it here. */}
        <label className="mb-3 flex items-center gap-2 text-[13px] text-[#1f2329] cursor-pointer">
          <input
            type="checkbox"
            checked={stopIfTrue}
            onChange={(e) => setStopIfTrue(e.target.checked)}
            className="h-3.5 w-3.5 cursor-pointer accent-[#20804E]"
          />
          <span>Stop if true</span>
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleOk}
            disabled={!isValid}
            className="h-9 rounded-md bg-[#2563eb] px-5 text-[14px] font-medium text-white hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-40"
          >
            OK
          </button>
          <button type="button" onClick={handleReset} className="h-9 rounded-md border border-[#dadce0] bg-white px-5 text-[14px] font-medium text-[#1f2329] hover:bg-[#f2f3f5]">
            Reset
          </button>
        </div>
        <div className="my-4 h-px bg-[#e5e6eb]" />
        <button type="button" onClick={onManage} className="flex items-center gap-2 text-[14px] font-medium text-[#2563eb] hover:underline">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor"><path d="M8 5.5A2.5 2.5 0 105.5 8 2.5 2.5 0 008 5.5zm6 2.5a6 6 0 00-.1-1l1.3-1-1.5-2.6-1.6.6a6 6 0 00-1.7-1L10 1H7l-.3 1.5a6 6 0 00-1.7 1l-1.6-.6L1.9 5.5l1.3 1a6 6 0 000 2l-1.3 1 1.5 2.6 1.6-.6a6 6 0 001.7 1L7 15h3l.3-1.5a6 6 0 001.7-1l1.6.6 1.5-2.6-1.3-1a6 6 0 00.1-1z" /></svg>
          Manage Conditional Formatting
        </button>
      </div>
    </div>
  );
}
