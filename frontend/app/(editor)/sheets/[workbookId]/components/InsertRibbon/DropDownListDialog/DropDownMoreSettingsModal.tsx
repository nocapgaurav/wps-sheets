"use client";

/**
 * DropDownMoreSettingsModal — opens from InsertDropDownModal's "More
 * Settings" button. Matches the WPS Sheets advanced data-validation modal.
 *
 *   437×420 centered modal, light-grey card, 12px radius
 *   Header: back-arrow button (→ returns to InsertDropDownModal) + close X
 *   Tabs:  Settings · Error Alert  (blue underline #1e5fc7 on active)
 *
 *   Settings tab:
 *     Option Settings header + Manual Input / Reference Area radio row
 *     Comma-separated text input
 *     "Ignore blank" checkbox
 *
 *   Error Alert tab:
 *     Same Option Settings header on top (the page-level identity stays)
 *     "When users enter invalid data:" select — Reject Input / Warning / Info
 *     "Title" text input with `n / 32` counter
 *     "Content" textarea with `n / 225` counter
 *
 *   Footer: Cancel (white) + Confirm (blue #1f69e0).
 *
 * Backend doesn't yet store per-cell data-validation rules, so Confirm
 * writes the first option to the active cell — same approximation as the
 * other drop-down flows.
 */

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { mutationFetcher } from "@/sheets/fetcher";
import { useSWRConfig } from "swr";

interface DropDownMoreSettingsModalProps {
  open: boolean;
  onBack: () => void;
  onClose: () => void;
  sheetId: number | null;
  cell: { row: number; col: number } | null;
  initialOptions?: string;
}

const TITLE_MAX = 32;
const CONTENT_MAX = 225;

type Tab = "settings" | "error";
type Mode = "manual" | "ref";
type AlertStyle = "reject" | "warning" | "info";

export function DropDownMoreSettingsModal({
  open,
  onBack,
  onClose,
  sheetId,
  cell,
  initialOptions,
}: DropDownMoreSettingsModalProps) {
  const { mutate: swrMutate } = useSWRConfig();

  const [tab, setTab] = useState<Tab>("settings");
  const [mode, setMode] = useState<Mode>("manual");
  const [optionsText, setOptionsText] = useState<string>(
    initialOptions ?? "Not Started, In Progress, Completed",
  );
  const [ignoreBlank, setIgnoreBlank] = useState(true);

  const [alertStyle, setAlertStyle] = useState<AlertStyle>("reject");
  const [alertOpen, setAlertOpen] = useState(false);
  const [errTitle, setErrTitle] = useState("Error Message");
  const [errContent, setErrContent] = useState(
    "Please enter a value from the Drop-Down List",
  );

  const titleRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  async function handleConfirm() {
    if (mode === "ref") {
      // Reference Area mode isn't wired to capture/persist a range yet — block
      // confirm rather than silently saving a mislabeled "manual" rule that
      // wouldn't match the modal's selection. Keep the modal open.
      console.warn("Reference Area data validation is not yet supported.");
      return;
    }
    const parsed = optionsText.split(",").map((s) => s.trim()).filter(Boolean);
    if (!sheetId || !cell || parsed.length === 0) {
      onClose();
      return;
    }
    // Persist the full rule (options + error-alert config) via the upsert
    // endpoint. The cell stays empty — user picks from the green caret list.
    try {
      await mutationFetcher(`/api/sheets/sheets/${sheetId}/data-validations`, {
        arg: {
          method: "POST",
          body: {
            sheet_id: sheetId,
            row: cell.row,
            col: cell.col,
            options: parsed,
            rule_type: "list",
            source: "manual",
            ignore_blank: ignoreBlank,
            alert_style: alertStyle,
            alert_title: errTitle,
            alert_message: errContent,
          },
        },
      });
    } catch (err) {
      // Keep the modal open so the failure is visible, not silently lost.
      console.error("Failed to save data-validation settings:", err);
      return;
    }
    void swrMutate(`/api/sheets/sheets/${sheetId}/data-validations`);
    onClose();
  }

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
        style={{
          width: 437,
          background: "#f5f5f5",
          border: "1px solid rgba(13,13,13,0.12)",
          borderRadius: 12,
          boxShadow: "0 12px 32px rgba(13,13,13,0.08)",
          padding: "10px 16px 16px",
          color: "#0d0d0d",
          fontSize: 13,
          lineHeight: "22px",
          userSelect: "none",
        }}
      >
        {/* Header: back-arrow + close (no inline title — matches WPS DOM) */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            margin: "0 -16px",
            padding: "0 12px 10px 16px",
          }}
        >
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            title="Back"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 24,
              height: 24,
              border: "none",
              background: "transparent",
              borderRadius: 4,
              cursor: "pointer",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(13,13,13,0.06)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M10.625 1.78L4.13 7.99c-.005.005-.005.011 0 .016l6.495 6.21"
                stroke="#333"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 24,
              height: 24,
              border: "none",
              background: "transparent",
              borderRadius: 4,
              cursor: "pointer",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(13,13,13,0.06)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M3.5 3.5L12.5 12.5M3.5 12.5L12.5 3.5"
                stroke="#757575"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* Tab bar */}
        <div
          style={{
            position: "relative",
            display: "flex",
            paddingTop: 8,
            paddingBottom: 6,
            marginBottom: 12,
          }}
        >
          <TabLabel label="Settings" active={tab === "settings"} onClick={() => setTab("settings")} />
          <TabLabel label="Error Alert" active={tab === "error"} onClick={() => setTab("error")} />
        </div>

        {/* Body */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {tab === "settings" ? (
            <SettingsTab
              mode={mode}
              setMode={setMode}
              optionsText={optionsText}
              setOptionsText={setOptionsText}
              ignoreBlank={ignoreBlank}
              setIgnoreBlank={setIgnoreBlank}
            />
          ) : (
            <ErrorAlertTab
              mode={mode}
              setMode={setMode}
              alertStyle={alertStyle}
              alertOpen={alertOpen}
              setAlertOpen={setAlertOpen}
              setAlertStyle={setAlertStyle}
              errTitle={errTitle}
              setErrTitle={setErrTitle}
              errContent={errContent}
              setErrContent={setErrContent}
              titleRef={titleRef}
            />
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 8,
            marginTop: 16,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "4px 15px",
              background: "#ffffff",
              border: "1px solid rgba(13,13,13,0.12)",
              borderRadius: 6,
              cursor: "pointer",
              fontSize: 13,
              lineHeight: "22px",
              color: "#0d0d0d",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            style={{
              padding: "4px 15px",
              background: "#1f69e0",
              border: "none",
              borderRadius: 6,
              cursor: "pointer",
              fontSize: 13,
              lineHeight: "22px",
              color: "#ffffff",
            }}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}

function TabLabel({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <div
      onClick={onClick}
      style={{
        position: "relative",
        marginRight: 20,
        minWidth: 28,
        textAlign: "center",
        fontSize: 16,
        fontWeight: active ? 600 : 400,
        lineHeight: "24px",
        color: active ? "#1e5fc7" : "#0d0d0d",
        cursor: "pointer",
        paddingBottom: 4,
      }}
    >
      {label}
      {active && (
        <span
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: -4,
            height: 2,
            background: "#1e5fc7",
            borderRadius: 1,
          }}
        />
      )}
    </div>
  );
}

function SettingsTab({
  mode,
  setMode,
  optionsText,
  setOptionsText,
  ignoreBlank,
  setIgnoreBlank,
}: {
  mode: Mode;
  setMode: (m: Mode) => void;
  optionsText: string;
  setOptionsText: (v: string) => void;
  ignoreBlank: boolean;
  setIgnoreBlank: (v: boolean) => void;
}) {
  return (
    <>
      {/* Option Settings row */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontSize: 13 }}>Option Settings</div>
        <div style={{ display: "flex", gap: 24 }}>
          <RadioRow checked={mode === "manual"} onChange={() => setMode("manual")} label="Manual Input" />
          <RadioRow checked={mode === "ref"} onChange={() => setMode("ref")} label="Reference Area" />
        </div>
      </div>

      {/* Comma-separated input */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          background: "#fff",
          border: "1px solid rgba(13,13,13,0.12)",
          borderRadius: 6,
          padding: "0 8px",
          minHeight: 28,
        }}
      >
        <input
          type="text"
          value={optionsText}
          onChange={(e) => setOptionsText(e.target.value)}
          placeholder="Manually enter content as options, separated by commas"
          style={{
            flex: 1,
            border: "none",
            outline: "none",
            background: "transparent",
            fontSize: 13,
            lineHeight: "22px",
            padding: "2px 0",
            color: "#0d0d0d",
          }}
        />
      </div>

      {/* Ignore blank */}
      <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13 }}>
        <input
          type="checkbox"
          checked={ignoreBlank}
          onChange={(e) => setIgnoreBlank(e.target.checked)}
          style={{ width: 14, height: 14, accentColor: "#1f69e0", cursor: "pointer" }}
        />
        <span>Ignore blank</span>
      </label>
    </>
  );
}

function ErrorAlertTab({
  mode,
  setMode,
  alertStyle,
  alertOpen,
  setAlertOpen,
  setAlertStyle,
  errTitle,
  setErrTitle,
  errContent,
  setErrContent,
  titleRef,
}: {
  mode: Mode;
  setMode: (m: Mode) => void;
  alertStyle: AlertStyle;
  alertOpen: boolean;
  setAlertOpen: (v: boolean) => void;
  setAlertStyle: (s: AlertStyle) => void;
  errTitle: string;
  setErrTitle: (v: string) => void;
  errContent: string;
  setErrContent: (v: string) => void;
  titleRef: React.MutableRefObject<HTMLInputElement | null>;
}) {
  const styleLabel =
    alertStyle === "reject" ? "Reject Input" : alertStyle === "warning" ? "Warning" : "Information";

  return (
    <>
      {/* Option Settings header stays visible per WPS DOM */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontSize: 13 }}>Option Settings</div>
        <div style={{ display: "flex", gap: 24 }}>
          <RadioRow checked={mode === "manual"} onChange={() => setMode("manual")} label="Manual Input" />
          <RadioRow checked={mode === "ref"} onChange={() => setMode("ref")} label="Reference Area" />
        </div>
      </div>

      {/* When users enter invalid data: dropdown */}
      <div>
        <div style={{ marginBottom: 4, fontSize: 13 }}>When users enter invalid data:</div>
        <div style={{ position: "relative" }}>
          <button
            type="button"
            onClick={() => setAlertOpen(!alertOpen)}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              padding: "4px 12px",
              background: "#fff",
              border: "1px solid rgba(13,13,13,0.12)",
              borderRadius: 6,
              fontSize: 13,
              lineHeight: "22px",
              cursor: "pointer",
              color: "#0d0d0d",
            }}
          >
            <span>{styleLabel}</span>
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <path
                d="M12 6.5L8 10 4 6.5"
                stroke="#757575"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </button>
          {alertOpen && (
            <div
              style={{
                position: "absolute",
                top: 32,
                left: 0,
                right: 0,
                background: "#fff",
                border: "1px solid rgba(13,13,13,0.12)",
                borderRadius: 6,
                boxShadow: "0 6px 16px rgba(0,0,0,0.08)",
                zIndex: 1,
              }}
            >
              {(["reject", "warning", "info"] as AlertStyle[]).map((s) => (
                <div
                  key={s}
                  onClick={() => { setAlertStyle(s); setAlertOpen(false); }}
                  style={{
                    padding: "6px 12px",
                    fontSize: 13,
                    cursor: "pointer",
                    background: s === alertStyle ? "rgba(13,13,13,0.04)" : "transparent",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(13,13,13,0.04)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = s === alertStyle ? "rgba(13,13,13,0.04)" : "transparent")}
                >
                  {s === "reject" ? "Reject Input" : s === "warning" ? "Warning" : "Information"}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Title + Content */}
      <div>
        <div style={{ marginBottom: 4, fontSize: 13 }}>Title</div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            background: "#fff",
            border: `1px solid ${document.activeElement === titleRef.current ? "#1e5fc7" : "rgba(13,13,13,0.12)"}`,
            borderRadius: 6,
            padding: "0 4px 0 8px",
            minHeight: 28,
          }}
        >
          <input
            ref={titleRef}
            type="text"
            value={errTitle}
            onChange={(e) => setErrTitle(e.target.value.slice(0, TITLE_MAX))}
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              background: "transparent",
              fontSize: 13,
              lineHeight: "22px",
              padding: "2px 0",
              color: "#0d0d0d",
            }}
          />
          <span style={{ marginLeft: 8, fontSize: 12, color: "#6b6b6b" }}>
            {errTitle.length} / {TITLE_MAX}
          </span>
        </div>
      </div>

      <div>
        <div style={{ marginBottom: 4, fontSize: 13 }}>Content</div>
        <div
          style={{
            padding: "4px 4px 4px 8px",
            background: "#fff",
            border: "1px solid rgba(13,13,13,0.12)",
            borderRadius: 6,
          }}
        >
          <textarea
            value={errContent}
            onChange={(e) => setErrContent(e.target.value.slice(0, CONTENT_MAX))}
            rows={3}
            style={{
              width: "100%",
              border: "none",
              outline: "none",
              background: "transparent",
              fontSize: 13,
              lineHeight: "22px",
              color: "#0d0d0d",
              resize: "none",
              fontFamily: "inherit",
            }}
          />
          <div style={{ textAlign: "right", fontSize: 12, color: "#6b6b6b" }}>
            {errContent.length} / {CONTENT_MAX}
          </div>
        </div>
      </div>
    </>
  );
}

function RadioRow({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <label
      onClick={onChange}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        cursor: "pointer",
        fontSize: 13,
        color: "#0d0d0d",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 14,
          height: 14,
          background: "#fff",
          border: checked ? "1px solid #1f69e0" : "1px solid rgba(13,13,13,0.24)",
          borderRadius: 999,
        }}
      >
        {checked && (
          <span style={{ width: 8, height: 8, borderRadius: 999, background: "#1f69e0" }} />
        )}
      </span>
      <span style={{ paddingLeft: 4 }}>{label}</span>
    </label>
  );
}
