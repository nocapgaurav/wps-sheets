"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  DocsAppTile,
  InfoIcon,
  SheetsAppTile,
  SlidesAppTile,
} from "@/launcher/ui/icons/AppIcons";
import { formatFileSize, relativeTime } from "@/launcher/format/relativeTime";
import {
  useCreateWorkbook,
  useWorkbooks,
} from "@/sheets/hooks/useWorkbooks";
import type { RoamingEntry } from "@/launcher/hooks/useRoaming";
import type { Workbook } from "@/sheets/types/Workbook";

import { FilesEmptyState } from "@/app/(dashboard)/components/FilesEmptyState";
import { useSearch } from "@/app/(dashboard)/components/SearchContext";

export type FileColumn = "name" | "location" | "creator" | "modified" | "size";

const DEFAULT_COLUMNS: FileColumn[] = ["name", "location", "modified", "size"];

const COLUMN_LABEL: Record<FileColumn, string> = {
  name: "Name",
  location: "File Location",
  creator: "Creator",
  modified: "Last Modified",
  size: "Size",
};

const COLUMN_WIDTH: Record<FileColumn, string> = {
  name: "minmax(0,1fr)",
  location: "220px",
  creator: "180px",
  modified: "180px",
  size: "120px",
};

interface FileTableProps {
  entries: RoamingEntry[];
  emptyMessage?: string;
  columns?: FileColumn[];
}

// Match a launcher file (e.g. "Workbook(3).xlsx") to a real Workbook row.
// Strategy: case-insensitive substring or exact-stem match on .name.
function findMatchingWorkbook(
  fileName: string,
  workbooks: Workbook[] | undefined,
): Workbook | null {
  if (!workbooks?.length) return null;
  const stem = fileName.replace(/\.(xlsx|xls|csv)$/i, "").trim().toLowerCase();
  // Exact match first
  for (const w of workbooks) {
    if (w.name.toLowerCase() === stem) return w;
  }
  // Substring match second
  for (const w of workbooks) {
    if (w.name.toLowerCase().includes(stem) || stem.includes(w.name.toLowerCase())) {
      return w;
    }
  }
  return null;
}

export function FileTable({
  entries,
  emptyMessage,
  columns = DEFAULT_COLUMNS,
}: FileTableProps) {
  const { workbooks } = useWorkbooks();
  const { trigger: createWorkbook } = useCreateWorkbook();

  // Search: the TopBar writes into the dashboard SearchContext; filter here.
  const { query } = useSearch();
  const q = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!q) return entries;
    return entries.filter((e) =>
      stripExtension(e.roaming.name).toLowerCase().includes(q),
    );
  }, [entries, q]);

  const grouped = groupByDay(filtered);
  const gridTemplate = [...columns.map((c) => COLUMN_WIDTH[c]), "24px"].join(" ");

  return (
    <div className="mt-5">
      {/* Header */}
      <div
        className="grid items-center gap-4 border-b border-wps-border px-1 pb-2 text-[12px] text-wps-text-secondary"
        style={{ gridTemplateColumns: gridTemplate }}
      >
        {columns.map((c) => (
          <span key={c}>{COLUMN_LABEL[c]}</span>
        ))}
        <span
          aria-disabled="true"
          title="Not available"
          className="cursor-not-allowed justify-self-end opacity-40"
        >
          <InfoIcon className="h-4 w-4 text-wps-text-muted" />
        </span>
      </div>

      {grouped.map(([label, rows]) => (
        <div key={label}>
          <div className="px-1 pb-1 pt-3 text-[12px] font-medium text-wps-text-secondary">
            {label}
          </div>
          {rows.map((e) => (
            <FileRow
              key={e.roaming.roamingid}
              entry={e}
              columns={columns}
              gridTemplate={gridTemplate}
              workbooks={workbooks}
              onCreateWorkbook={createWorkbook}
            />
          ))}
        </div>
      ))}

      {filtered.length === 0 ? (
        q ? (
          <div className="px-1 py-12 text-center text-[13px] text-wps-text-muted">
            No files match “{q}”.
          </div>
        ) : (
          <FilesEmptyState message={emptyMessage} />
        )
      ) : null}
    </div>
  );
}

interface FileRowProps {
  entry: RoamingEntry;
  columns: FileColumn[];
  gridTemplate: string;
  workbooks: Workbook[] | undefined;
  onCreateWorkbook: (arg: { name: string }) => Promise<Workbook>;
}

function FileRow({
  entry,
  columns,
  gridTemplate,
  workbooks,
  onCreateWorkbook,
}: FileRowProps) {
  const router = useRouter();
  const r = entry.roaming;
  const ext = r.name.split(".").pop()?.toLowerCase();
  const isSheetsFile =
    r.app_type === "et" ||
    ext === "xlsx" ||
    ext === "xls" ||
    ext === "csv";

  async function handleClick() {
    if (!isSheetsFile) return;
    // A workbook-backed entry carries its real id as `wb-<id>` — open THAT
    // workbook directly so edits persist across reopens (no name-match or
    // throwaway-create). Falls back to the slug when known.
    if (r.roamingid.startsWith("wb-")) {
      const wbId = Number(r.roamingid.slice(3));
      if (Number.isFinite(wbId)) {
        const exact = workbooks?.find((w) => w.id === wbId);
        router.push(`/sheets/${exact?.slug ?? wbId}`);
        return;
      }
    }
    // Legacy launcher `files` (no workbook backing): match by name, else create.
    const match = findMatchingWorkbook(r.name, workbooks);
    if (match) {
      router.push(`/sheets/${match.slug ?? match.id}`);
      return;
    }
    try {
      const wb = await onCreateWorkbook({
        name: stripExtension(r.name) || "Untitled Workbook",
      });
      router.push(`/sheets/${wb.slug ?? wb.id}`);
    } catch {
      // Fall back to the first seeded workbook so the click never dead-ends
      router.push("/sheets/1");
    }
  }

  return (
    <div
      className={[
        "grid items-center gap-4 border-b border-wps-border px-1 py-3 text-[13px] text-wps-text-primary hover:bg-wps-bg-page",
        isSheetsFile ? "cursor-pointer" : "",
      ].join(" ")}
      style={{ gridTemplateColumns: gridTemplate }}
      onClick={handleClick}
    >
      {columns.map((c) => (
        <Cell key={c} column={c} entry={entry} />
      ))}
      <span />
    </div>
  );
}

function Cell({ column, entry }: { column: FileColumn; entry: RoamingEntry }) {
  const r = entry.roaming;
  const ext = r.name.split(".").pop()?.toLowerCase();
  switch (column) {
    case "name":
      return (
        <div className="flex items-center gap-3">
          <FileIcon ext={ext} />
          <span className="truncate">{stripExtension(r.name)}</span>
        </div>
      );
    case "location":
      return <span className="truncate text-wps-text-secondary">{r.file_src}</span>;
    case "creator":
      return (
        <span className="truncate text-wps-text-secondary">
          {entry.file.creator?.name ?? "—"}
        </span>
      );
    case "modified":
      return (
        <span className="text-wps-text-secondary">
          {relativeTime(Math.floor(r.mtime / 1000))}
        </span>
      );
    case "size":
      return <span className="text-wps-text-secondary">{formatFileSize(r.size)}</span>;
    default: {
      // Exhaustiveness guard — adding a FileColumn becomes a compile error
      // instead of silently rendering a blank cell.
      const _exhaustive: never = column;
      return _exhaustive;
    }
  }
}

function FileIcon({ ext }: { ext?: string }) {
  if (ext === "xlsx" || ext === "xls" || ext === "csv") return <SheetsAppTile />;
  if (ext === "docx" || ext === "doc") return <DocsAppTile />;
  if (ext === "pptx" || ext === "ppt") return <SlidesAppTile />;
  return <SheetsAppTile />;
}

function stripExtension(name: string): string {
  const i = name.lastIndexOf(".");
  return i > 0 ? name.slice(0, i) : name;
}

function groupByDay(entries: RoamingEntry[]): [string, RoamingEntry[]][] {
  const nowMs = Date.now();
  const today: RoamingEntry[] = [];
  const yesterday: RoamingEntry[] = [];
  const earlier: RoamingEntry[] = [];

  // Bucket by ELAPSED time (rolling 24h windows), NOT calendar midnight, so the
  // group header agrees with each row's `relativeTime` label. With midnight
  // buckets, a file edited "1 hour ago" at 12:30 AM landed under "Yesterday"
  // (calendar) while its row read "1 hour ago" — a confusing mismatch. These
  // cutoffs mirror relativeTime's exactly: <24h → hours/minutes ("Today"),
  // 24-48h → "Yesterday", ≥48h → "N days ago"/date ("Earlier").
  const dayMs = 86_400_000;

  for (const e of entries) {
    const elapsed = nowMs - e.roaming.mtime;
    if (elapsed < dayMs) today.push(e);
    else if (elapsed < 2 * dayMs) yesterday.push(e);
    else earlier.push(e);
  }

  const out: [string, RoamingEntry[]][] = [];
  if (today.length) out.push(["Today", today]);
  if (yesterday.length) out.push(["Yesterday", yesterday]);
  if (earlier.length) out.push(["Earlier", earlier]);
  return out;
}
