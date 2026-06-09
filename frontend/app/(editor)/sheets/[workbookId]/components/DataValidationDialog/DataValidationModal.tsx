"use client";

/**
 * DataValidationModal — the WPS Sheets "Data Validation" dialog opened from the
 * Data ribbon. Matches the reference screenshot:
 *
 *   Header: "Data Validation" + close X
 *   Tabs:   Settings · Error Alert
 *   Settings:
 *     - Condition dropdown (Series — the only backend-supported rule type)
 *     - Comma-separated items input
 *     - Multi-Choice / Option Color checkboxes
 *     - Ignore blank checkbox
 *     - "Apply changes to cells with the same settings" (disabled — parity)
 *   Error Alert:
 *     - When users enter invalid data: Reject Input / Warning / Information
 *     - Title (≤32) + Content (≤225)
 *   Footer: Clear Validation (left) · Cancel · OK
 *
 * Fully wired: prefills from the active cell's saved rule, upserts on OK,
 * deletes on Clear Validation. The saved rule drives the in-cell dropdown
 * picker (DataValidationOverlay) and commit-time enforcement.
 */

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";

import {
  useCellDataValidation,
  useUpsertDataValidation,
  useClearCellDataValidation,
} from "@/sheets/hooks/useDataValidation";
import type {
  DataValidationAlertStyle,
  DataValidationAllowType,
  DataValidationCreate,
  DataValidationOperator,
} from "@/sheets/types/DataValidation";
import type { UndoEntry } from "@/sheets/hooks/useUndoRedo";
import {
  CONDITION_OPTIONS,
  CONTENT_MAX,
  conditionLabel,
  OPERATOR_OPTIONS,
  TITLE_MAX,
  autoColors,
  operatorLabel,
  ruleToCreatePayload,
} from "./dvConstants";

interface DataValidationModalProps {
  open: boolean;
  onClose: () => void;
  sheetId: number | null;
  cell: { row: number; col: number } | null;
  /** Push a reversible entry onto the editor's undo stack (Cmd+Z support). */
  pushUndo?: (entry: UndoEntry) => void;
}

type Tab = "settings" | "error";

export function DataValidationModal({ open, onClose, sheetId, cell, pushUndo }: DataValidationModalProps) {
  const { rule, refresh } = useCellDataValidation(
    open ? sheetId : null,
    open ? cell?.row ?? null : null,
    open ? cell?.col ?? null : null,
  );
  const { trigger: upsert, isMutating: saving } = useUpsertDataValidation(sheetId ?? 0);
  const { trigger: clearCell, isMutating: clearing } = useClearCellDataValidation(sheetId ?? 0);

  const [tab, setTab] = useState<Tab>("settings");
  const [allowType, setAllowType] = useState<DataValidationAllowType>("list");
  const [operator, setOperator] = useState<DataValidationOperator>("between");
  const [value1, setValue1] = useState("");
  const [value2, setValue2] = useState("");
  const [opOpen, setOpOpen] = useState(false);
  const [itemsText, setItemsText] = useState("");
  const [multiChoice, setMultiChoice] = useState(false);
  const [optionColor, setOptionColor] = useState(false);
  const [ignoreBlank, setIgnoreBlank] = useState(true);
  const [savedColors, setSavedColors] = useState<string[]>([]);

  const [alertStyle, setAlertStyle] = useState<DataValidationAlertStyle>("reject");
  const [alertOpen, setAlertOpen] = useState(false);
  const [errTitle, setErrTitle] = useState("Error Message");
  const [errContent, setErrContent] = useState("Please enter a value from the Drop-Down List");
  const [condOpen, setCondOpen] = useState(false);

  // Prefill from the active cell's saved rule whenever the dialog opens (or the
  // rule arrives async). Reset to defaults when there's no rule.
  useEffect(() => {
    if (!open) return;
    setTab("settings");
    if (rule) {
      setAllowType(rule.allow_type ?? "list");
      setOperator(rule.operator ?? "between");
      setValue1(rule.formula1 ?? "");
      setValue2(rule.formula2 ?? "");
      setItemsText(rule.options.join(", "));
      setMultiChoice(rule.multi_choice);
      setOptionColor(rule.option_color);
      setIgnoreBlank(rule.ignore_blank);
      setSavedColors(rule.option_colors ?? []);
      setAlertStyle(rule.alert_style);
      setErrTitle(rule.alert_title);
      setErrContent(rule.alert_message);
    } else {
      setAllowType("list");
      setOperator("between");
      setValue1("");
      setValue2("");
      setItemsText("");
      setMultiChoice(false);
      setOptionColor(false);
      setIgnoreBlank(true);
      setSavedColors([]);
      setAlertStyle("reject");
      setErrTitle("Error Message");
      setErrContent("Please enter a value from the Drop-Down List");
    }
  }, [open, rule]);

  // ESC closes
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const parsedOptions = useMemo(
    () => itemsText.split(",").map((s) => s.trim()).filter(Boolean),
    [itemsText],
  );

  const needsTwoValues = operator === "between" || operator === "not_between";
  // Conditions that show the operator + value inputs (not list/any/custom).
  const isComparison =
    allowType === "whole" ||
    allowType === "decimal" ||
    allowType === "date" ||
    allowType === "time" ||
    allowType === "text_length";

  // OK is allowed when the chosen condition has the operands it needs.
  const canSave =
    allowType === "any" ||
    allowType === "list" ||
    (allowType === "custom" && value1.trim() !== "") ||
    (isComparison && value1.trim() !== "" && (!needsTwoValues || value2.trim() !== ""));

  if (!open || typeof document === "undefined") return null;

  const hasRule = rule != null;
  const busy = saving || clearing;

  async function handleOk() {
    if (!sheetId || !cell) {
      onClose();
      return;
    }
    // Snapshot the prior rule + cell position BEFORE any await — the undo step
    // either re-upserts the prior rule (if one existed) or clears the cell.
    const priorRule = rule;
    const pos = { row: cell.row, col: cell.col };
    const undoToPrior = priorRule
      ? () => {
          void upsert(ruleToCreatePayload(priorRule));
        }
      : () => {
          void clearCell(pos);
        };

    // "Any value", or an empty Series ⇒ remove any existing rule.
    const removeRule = allowType === "any" || (allowType === "list" && parsedOptions.length === 0);
    if (removeRule) {
      if (hasRule) {
        await clearCell(pos);
        pushUndo?.({
          do: () => {
            void clearCell(pos);
          },
          undo: undoToPrior,
        });
      }
      onClose();
      return;
    }
    // Preserve saved colors per option where possible; auto-fill the rest.
    const auto = autoColors(parsedOptions.length);
    const colors =
      allowType === "list" && optionColor
        ? parsedOptions.map((_, i) => savedColors[i] ?? auto[i])
        : [];
    const afterPayload: DataValidationCreate = {
      sheet_id: sheetId,
      row: cell.row,
      col: cell.col,
      rule_type: "list",
      allow_type: allowType,
      operator,
      formula1: value1.trim(),
      formula2: needsTwoValues ? value2.trim() : "",
      source: "manual",
      options: allowType === "list" ? parsedOptions : [],
      option_colors: colors,
      multi_choice: allowType === "list" ? multiChoice : false,
      option_color: allowType === "list" ? optionColor : false,
      ignore_blank: ignoreBlank,
      alert_style: alertStyle,
      alert_title: errTitle.trim() || "Error Message",
      alert_message: errContent,
    };
    try {
      await upsert(afterPayload);
      void refresh();
      pushUndo?.({
        do: () => {
          void upsert(afterPayload);
        },
        undo: undoToPrior,
      });
    } catch (err) {
      console.error("Failed to save data validation:", err);
      return; // keep dialog open so the failure is visible
    }
    onClose();
  }

  async function handleClear() {
    if (!sheetId || !cell) {
      onClose();
      return;
    }
    const priorRule = rule;
    const pos = { row: cell.row, col: cell.col };
    try {
      if (hasRule) {
        await clearCell(pos);
        if (priorRule) {
          pushUndo?.({
            do: () => {
              void clearCell(pos);
            },
            undo: () => {
              void upsert(ruleToCreatePayload(priorRule));
            },
          });
        }
      }
      void refresh();
    } catch (err) {
      console.error("Failed to clear data validation:", err);
      return;
    }
    onClose();
  }

  const styleLabel =
    alertStyle === "reject" ? "Reject Input" : alertStyle === "warning" ? "Warning" : "Information";

  const content = (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0,0,0,0.20)",
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Data Validation"
        style={{
          width: 524,
          background: "#f5f5f5",
          border: "1px solid rgba(13,13,13,0.12)",
          borderRadius: 12,
          boxShadow: "rgba(13,13,13,0.08) 0px 12px 32px 0px",
          padding: "10px 16px 16px",
          color: "#0d0d0d",
          fontSize: 14,
          lineHeight: "22px",
          userSelect: "none",
        }}
      >
        {/* Header — negative side margins make it full-bleed to the card edges,
            matching the captured WPS layout (no divider line in the reference). */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            margin: "0 -16px",
            padding: "0 12px 10px 16px",
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 600, lineHeight: "24px" }}>Data Validation</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={iconBtn}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(13,13,13,0.06)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3.5 3.5L12.5 12.5M3.5 12.5L12.5 3.5" stroke="#757575" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", paddingTop: 8, paddingBottom: 10 }}>
          <TabLabel label="Settings" active={tab === "settings"} onClick={() => setTab("settings")} />
          <TabLabel label="Error Alert" active={tab === "error"} onClick={() => setTab("error")} />
        </div>

        {tab === "settings" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {/* Condition */}
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ width: 64, flexShrink: 0 }}>Condition</span>
              <div style={{ position: "relative", flex: 1 }}>
                <button type="button" onClick={() => setCondOpen((v) => !v)} style={selectBtn}>
                  <span>{conditionLabel(allowType)}</span>
                  <Chevron />
                </button>
                {condOpen && (
                  <div style={menuStyle}>
                    {CONDITION_OPTIONS.map((o) => (
                      <MenuOpt
                        key={o.value}
                        label={o.label}
                        active={o.value === allowType}
                        onClick={() => {
                          setAllowType(o.value);
                          setCondOpen(false);
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Series (list): comma-separated items + Multi-Choice / Option Color. */}
            {allowType === "list" && (
              <>
                <div style={{ paddingLeft: 76 }}>
                  <div style={inputWrap}>
                    <input
                      type="text"
                      value={itemsText}
                      onChange={(e) => setItemsText(e.target.value)}
                      placeholder="Separate items by commas"
                      style={inputInner}
                    />
                    <span style={{ display: "inline-flex" }} title="Select a cell range">
                      <RangePickerIcon />
                    </span>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", marginTop: 2 }}>
                  <Check label="Multi-Choice" checked={multiChoice} onChange={setMultiChoice} />
                  <span style={{ width: 1, height: 16, margin: "0 16px", background: "transparent" }} />
                  <Check label="Option Color" checked={optionColor} onChange={setOptionColor} />
                </div>
              </>
            )}

            {/* Whole/Decimal/Date/Time/Text Length: Data operator + value(s). */}
            {isComparison && (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ width: 64, flexShrink: 0 }}>Data</span>
                  <div style={{ position: "relative", flex: 1 }}>
                    <button type="button" onClick={() => setOpOpen((v) => !v)} style={selectBtn}>
                      <span>{operatorLabel(operator)}</span>
                      <Chevron />
                    </button>
                    {opOpen && (
                      <div style={{ ...menuStyle, maxHeight: 220, overflowY: "auto" }}>
                        {OPERATOR_OPTIONS.map((o) => (
                          <MenuOpt
                            key={o.value}
                            label={o.label}
                            active={o.value === operator}
                            onClick={() => {
                              setOperator(o.value);
                              setOpOpen(false);
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ paddingLeft: 76, display: "flex", flexDirection: "column", gap: 10 }}>
                  <ValueField
                    label={needsTwoValues ? "Minimum" : "Value"}
                    value={value1}
                    onChange={setValue1}
                  />
                  {needsTwoValues && (
                    <ValueField label="Maximum" value={value2} onChange={setValue2} />
                  )}
                </div>
              </>
            )}

            {/* Custom: a single validation formula. */}
            {allowType === "custom" && (
              <div style={{ paddingLeft: 76 }}>
                <div style={inputWrap}>
                  <input
                    type="text"
                    value={value1}
                    onChange={(e) => setValue1(e.target.value)}
                    placeholder="=LEN(A1)<=50"
                    style={inputInner}
                  />
                </div>
              </div>
            )}

            {/* Ignore blank */}
            <Check label="Ignore blank" checked={ignoreBlank} onChange={setIgnoreBlank} />

            {/* Apply to all (disabled — parity) */}
            <Check label="Apply changes to cells with the same settings" checked={false} onChange={() => {}} disabled />
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <div style={{ marginBottom: 4 }}>When users enter invalid data:</div>
              <div style={{ position: "relative" }}>
                <button type="button" onClick={() => setAlertOpen((v) => !v)} style={selectBtn}>
                  <span>{styleLabel}</span>
                  <Chevron />
                </button>
                {alertOpen && (
                  <div style={menuStyle}>
                    {(["reject", "warning", "info"] as DataValidationAlertStyle[]).map((s) => (
                      <MenuOpt
                        key={s}
                        label={s === "reject" ? "Reject Input" : s === "warning" ? "Warning" : "Information"}
                        active={s === alertStyle}
                        onClick={() => {
                          setAlertStyle(s);
                          setAlertOpen(false);
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <div style={{ marginBottom: 4 }}>Title</div>
              <div style={inputWrap}>
                <input
                  type="text"
                  value={errTitle}
                  onChange={(e) => setErrTitle(e.target.value.slice(0, TITLE_MAX))}
                  style={inputInner}
                />
                <span style={{ fontSize: 12, color: "#6b6b6b" }}>{errTitle.length} / {TITLE_MAX}</span>
              </div>
            </div>

            <div>
              <div style={{ marginBottom: 4 }}>Content</div>
              <div style={{ ...inputWrap, alignItems: "flex-start", padding: "4px 8px" }}>
                <textarea
                  value={errContent}
                  onChange={(e) => setErrContent(e.target.value.slice(0, CONTENT_MAX))}
                  rows={3}
                  style={{ ...inputInner, resize: "none", fontFamily: "inherit" }}
                />
              </div>
              <div style={{ textAlign: "right", fontSize: 12, color: "#6b6b6b" }}>
                {errContent.length} / {CONTENT_MAX}
              </div>
            </div>
          </div>
        )}

        {/* Footer — Clear Validation (left) · Cancel · OK (right). */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16 }}>
          <button
            type="button"
            onClick={handleClear}
            disabled={busy}
            style={{ ...cancelBtn, opacity: busy ? 0.6 : 1 }}
          >
            Clear Validation
          </button>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" onClick={onClose} style={cancelBtn}>Cancel</button>
            <button
              type="button"
              onClick={handleOk}
              disabled={busy || !canSave}
              style={{ ...okBtn, opacity: busy || !canSave ? 0.6 : 1, cursor: busy || !canSave ? "not-allowed" : "pointer" }}
            >
              OK
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}

// ── Sub-components ──────────────────────────────────────────────────────────

function TabLabel({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{
        position: "relative",
        marginRight: 20,
        textAlign: "center",
        cursor: "pointer",
        fontSize: 16,
        fontWeight: active ? 600 : 400,
        lineHeight: "24px",
        color: active ? "#1e5fc7" : "#0d0d0d",
        paddingBottom: 4,
      }}
    >
      {label}
      {active && (
        <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 2, background: "#1e5fc7", borderRadius: 8 }} />
      )}
    </div>
  );
}

function Check({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        cursor: disabled ? "default" : "pointer",
        fontSize: 13,
        color: disabled ? "rgba(13,13,13,0.4)" : "#0d0d0d",
      }}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        style={{ width: 14, height: 14, accentColor: "#1f69e0", cursor: disabled ? "default" : "pointer" }}
      />
      <span>{label}</span>
    </label>
  );
}

function MenuOpt({
  label,
  active,
  disabled,
  onClick,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={disabled ? undefined : onClick}
      style={{
        padding: "6px 12px",
        fontSize: 13,
        cursor: disabled ? "default" : "pointer",
        color: disabled ? "rgba(13,13,13,0.4)" : "#0d0d0d",
        background: active ? "rgba(31,105,224,0.08)" : "transparent",
      }}
      onMouseEnter={(e) => {
        if (!disabled) e.currentTarget.style.background = "rgba(13,13,13,0.05)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = active ? "rgba(31,105,224,0.08)" : "transparent";
      }}
    >
      {label}
    </div>
  );
}

function ValueField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <span style={{ width: 60, flexShrink: 0, fontSize: 13 }}>{label}</span>
      <div style={{ ...inputWrap, flex: 1 }}>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Value or cell (e.g. A1)"
          style={inputInner}
        />
        <span style={{ display: "inline-flex" }} title="Select a cell range">
          <RangePickerIcon />
        </span>
      </div>
    </div>
  );
}

function Chevron() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
      <path d="M12 6.5L8 10 4 6.5" stroke="#757575" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// WPS "select a cell range" icon — green selection cursor over a table grid.
// Reproduced 1:1 from the captured reference DOM.
function RangePickerIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g stroke="#20804E" fill="none" strokeLinejoin="round">
        <path d="M9.7749 14.9747L7.50546 7.51794C7.50313 7.51028 7.51028 7.50313 7.51794 7.50546L14.9747 9.7749C14.9835 9.77758 14.9843 9.78975 14.9759 9.79357L11.413 11.413L9.79357 14.9759C9.78975 14.9843 9.77758 14.9835 9.7749 14.9747Z" />
      </g>
      <g stroke="#333333" fill="none" strokeLinejoin="round">
        <path d="M14.5 8V2C14.5 1.72386 14.2761 1.5 14 1.5H2C1.72386 1.5 1.5 1.72386 1.5 2V13C1.5 13.2761 1.72386 13.5 2 13.5H7" />
        <path d="M1.5 9.5H6" />
        <path d="M1.5 5.5H14.5" />
      </g>
    </svg>
  );
}

// ── Inline style tokens ─────────────────────────────────────────────────────

const iconBtn: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: 24,
  height: 24,
  border: "none",
  background: "transparent",
  borderRadius: 4,
  cursor: "pointer",
};

const selectBtn: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  width: "100%",
  padding: "4px 10px",
  minHeight: 28,
  background: "#fff",
  border: "1px solid rgba(13,13,13,0.18)",
  borderRadius: 6,
  fontSize: 13,
  cursor: "pointer",
  color: "#0d0d0d",
};

const menuStyle: React.CSSProperties = {
  position: "absolute",
  top: 32,
  left: 0,
  right: 0,
  background: "#fff",
  border: "1px solid rgba(13,13,13,0.12)",
  borderRadius: 6,
  boxShadow: "0 6px 16px rgba(0,0,0,0.10)",
  zIndex: 2,
  overflow: "hidden",
};

const inputWrap: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  background: "#fff",
  border: "1px solid rgba(13,13,13,0.18)",
  borderRadius: 6,
  padding: "0 8px",
  minHeight: 28,
};

const inputInner: React.CSSProperties = {
  flex: 1,
  border: "none",
  outline: "none",
  background: "transparent",
  fontSize: 13,
  lineHeight: "22px",
  padding: "2px 0",
  color: "#0d0d0d",
};

const cancelBtn: React.CSSProperties = {
  padding: "2px 11px",
  minHeight: 28,
  background: "#fff",
  border: "1px solid rgba(13,13,13,0.12)",
  borderRadius: 6,
  cursor: "pointer",
  fontSize: 13,
  lineHeight: "22px",
  color: "#0d0d0d",
};

const okBtn: React.CSSProperties = {
  padding: "2px 11px",
  minHeight: 28,
  background: "#1f69e0",
  border: "1px solid #1f69e0",
  borderRadius: 6,
  cursor: "pointer",
  fontSize: 13,
  lineHeight: "22px",
  color: "#fff",
};

export default DataValidationModal;
