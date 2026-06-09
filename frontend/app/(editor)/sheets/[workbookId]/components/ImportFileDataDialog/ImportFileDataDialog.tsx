"use client";

/**
 * Import File Data dialog — pixel target: WPS reference screencap
 * 10:38:18 PM.
 *
 *   ┌── Import File Data ────────────────────────────────×┐
 *   │  From Local Files   From Online Documents          │
 *   │  ──                                                 │
 *   │  ┌─────────────────────────────────────────────┐    │
 *   │  │ Paste (⌘V) or drag and drop a file here,    │    │
 *   │  │ or click here to select files.              │    │
 *   │  │   Supported formats: XLSX, XLS, ET, CSV     │    │
 *   │  └─────────────────────────────────────────────┘    │
 *   └─────────────────────────────────────────────────────┘
 *
 * CSV is parsed natively (lib/sheets/utils/csvParser.ts). XLSX/XLS/ET
 * surface a friendly "save as CSV" message — the xlsx library isn't
 * installed in this project yet.
 */

import { useEffect, useRef, useState } from "react";
import { parseCsv, detectFormat } from "@/sheets/utils/csvParser";

interface ImportFileDataDialogProps {
  open: boolean;
  onClose: () => void;
  /** Called with the parsed grid (rows × cols). Caller writes the cells. */
  onImport: (grid: string[][]) => void;
}

type Tab = "local" | "online";

export function ImportFileDataDialog({ open, onClose, onImport }: ImportFileDataDialogProps) {
  const [tab, setTab] = useState<Tab>("local");
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  // Reset on close/open
  useEffect(() => {
    if (open) {
      setTab("local");
      setError(null);
      setDragging(false);
    }
  }, [open]);

  // Paste-to-import — listen for Cmd/Ctrl-V while the dialog is open and
  // focused. Reads the clipboard text and routes through the CSV parser
  // (TSV from a spreadsheet copy also works because parseCsv handles
  // both comma and tab if the caller pre-converts, but for now we accept
  // straight CSV text).
  useEffect(() => {
    if (!open) return;
    const onPaste = async (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData("text/plain") ?? "";
      if (!text) return;
      e.preventDefault();
      try {
        // Spreadsheet copy produces TSV (tab-separated) — detect and route.
        const delimiter = text.includes("\t") ? "\t" : ",";
        const grid = parseCsv(text, delimiter);
        if (grid.length === 0) {
          setError("Clipboard is empty.");
          return;
        }
        onImport(grid);
        onClose();
      } catch (err) {
        setError(`Could not parse clipboard: ${(err as Error).message}`);
      }
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [open, onImport, onClose]);

  const handleFile = async (file: File) => {
    setError(null);
    const fmt = detectFormat(file.name);
    if (fmt === "xlsx" || fmt === "xls" || fmt === "et") {
      setError(
        `${fmt.toUpperCase()} import isn't supported in this build yet. ` +
          `Open the file in Excel/WPS and save as CSV, then drag it here.`,
      );
      return;
    }
    if (fmt !== "csv") {
      setError(`Unsupported file: ${file.name}. Use XLSX, XLS, ET, or CSV.`);
      return;
    }
    try {
      const text = await file.text();
      const grid = parseCsv(text);
      if (grid.length === 0) {
        setError("File is empty.");
        return;
      }
      onImport(grid);
      onClose();
    } catch (err) {
      setError(`Could not read file: ${(err as Error).message}`);
    }
  };

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.3)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100000,
        fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif",
      }}
      onMouseDown={onClose}
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          width: 460,
          background: "#fff",
          borderRadius: 8,
          boxShadow: "0 12px 48px rgba(0,0,0,0.2)",
          padding: "16px 18px",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 12,
          }}
        >
          <h2 style={{ fontSize: 15, fontWeight: 600, color: "#1f2329", margin: 0 }}>
            Import File Data
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              width: 24,
              height: 24,
              border: "none",
              background: "transparent",
              color: "#646a73",
              fontSize: 18,
              cursor: "pointer",
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 24, marginBottom: 14 }}>
          <TabBtn active={tab === "local"} onClick={() => setTab("local")}>
            From Local Files
          </TabBtn>
          <TabBtn active={tab === "online"} onClick={() => setTab("online")}>
            From Online Documents
          </TabBtn>
        </div>

        {/* Body */}
        {tab === "local" ? (
          <div
            ref={dropZoneRef}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
            style={{
              border: `1px dashed ${dragging ? "#1768d0" : "#dadce0"}`,
              background: dragging ? "#f3f8ff" : "#fafafa",
              borderRadius: 6,
              padding: "32px 16px",
              textAlign: "center",
              cursor: "pointer",
              transition: "background .15s, border-color .15s",
            }}
          >
            <div style={{ fontSize: 13, color: "#1f2329", marginBottom: 6 }}>
              Paste (⌘V) or drag and drop a file here, or click here to select files.
            </div>
            <div style={{ fontSize: 11, color: "#9aa0a6" }}>
              Supported formats: XLSX, XLS, ET, CSV
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls,.et"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                // Reset so picking the same file twice fires onChange again.
                e.target.value = "";
              }}
            />
          </div>
        ) : (
          <div
            style={{
              border: "1px dashed #dadce0",
              background: "#fafafa",
              borderRadius: 6,
              padding: "32px 16px",
              textAlign: "center",
              fontSize: 13,
              color: "#646a73",
            }}
          >
            Online Documents import — coming soon. Use Local Files for now.
          </div>
        )}

        {error && (
          <div
            style={{
              marginTop: 10,
              padding: "8px 10px",
              background: "#fff4e5",
              border: "1px solid #ffb74d",
              borderRadius: 4,
              fontSize: 12,
              color: "#7a4f01",
            }}
          >
            {error}
          </div>
        )}
      </div>
    </div>
  );
}

function TabBtn({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        background: "transparent",
        border: "none",
        padding: "4px 0",
        fontSize: 14,
        fontWeight: active ? 600 : 400,
        color: active ? "#1768d0" : "#1f2329",
        borderBottom: active ? "2px solid #1768d0" : "2px solid transparent",
        marginBottom: -1,
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}
