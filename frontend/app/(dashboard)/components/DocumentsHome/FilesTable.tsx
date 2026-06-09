"use client";

import { InfoIcon } from "@/launcher/ui/icons/AppIcons";
import { formatFileSize, relativeTime } from "@/launcher/format/relativeTime";
import type { RoamingEntry } from "@/launcher/hooks/useRoaming";

import type { VariantTheme } from "./types";

interface FilesTableProps {
  entries: RoamingEntry[];
  theme: VariantTheme;
  emptyMessage?: string;
}

const GRID_COLS = "grid-cols-[1fr_178px_178px_178px_120px]";
const BORDER_COLOR = "rgba(13, 13, 13, 0.08)";

export function FilesTable({ entries, theme, emptyMessage }: FilesTableProps) {
  const groups = groupByDay(entries);

  return (
    <div className="flex-1 px-12 pr-[26px]">
      <TableHeader />
      {groups.length === 0 ? (
        <div className="px-3 py-12 text-center text-[13px] text-[#a3a3a3]">
          {emptyMessage ?? "No files yet."}
        </div>
      ) : (
        groups.map(([label, rows]) => (
          <FileGroup key={label} label={label} rows={rows} theme={theme} />
        ))
      )}
    </div>
  );
}

function TableHeader() {
  return (
    <div
      className={`grid items-center border-b ${GRID_COLS}`}
      style={{ borderColor: BORDER_COLOR }}
    >
      <HeaderCell text="Name" />
      <HeaderCell text="File Location" />
      <HeaderCell text="Last Modified" />
      <HeaderCell text="Size" />
      <div className="flex min-w-[120px] items-center justify-start px-2.5">
        <InfoIcon className="h-5 w-5 text-[rgba(13,13,13,0.66)]" />
      </div>
    </div>
  );
}

function HeaderCell({ text }: { text: string }) {
  return (
    <div className="px-2.5 py-2.5 text-[14px] font-bold leading-5 text-[rgba(13,13,13,0.9)]">
      {text}
    </div>
  );
}

interface FileGroupProps {
  label: string;
  rows: RoamingEntry[];
  theme: VariantTheme;
}

function FileGroup({ label, rows, theme }: FileGroupProps) {
  return (
    <div>
      <div className="px-2.5 pb-2 pt-3 text-[14px] font-extrabold text-[rgba(13,13,13,0.66)]">
        {label}
      </div>
      {rows.map((entry) => (
        <FileRow key={entry.roaming.roamingid} entry={entry} theme={theme} />
      ))}
    </div>
  );
}

interface FileRowProps {
  entry: RoamingEntry;
  theme: VariantTheme;
}

function FileRow({ entry, theme }: FileRowProps) {
  const { roaming } = entry;
  const { base, ext } = splitName(roaming.name);
  const { FileTile } = theme;

  return (
    <div
      className={`grid items-center border-b bg-white ${GRID_COLS}`}
      style={{ borderColor: BORDER_COLOR, minHeight: 55 }}
    >
      <div className="flex items-center px-2.5 py-2.5">
        <div className="mr-2 flex h-[30px] w-[30px] items-center justify-center">
          <FileTile />
        </div>
        <div className="flex items-center text-[14px] leading-5 text-[rgba(13,13,13,0.9)]">
          <span className="truncate">{base}</span>
          {ext ? <span>.{ext}</span> : null}
        </div>
      </div>
      <CellValue text={roaming.file_src ?? "MyCloudDocuments"} />
      <CellValue text={relativeTime(Math.floor(roaming.mtime / 1000))} />
      <CellValue text={formatFileSize(roaming.size)} />
      <div className="min-w-[120px]" />
    </div>
  );
}

function CellValue({ text }: { text: string }) {
  return (
    <div className="truncate px-2.5 py-2.5 text-[14px] leading-5 text-[rgba(13,13,13,0.66)]">
      {text}
    </div>
  );
}

function splitName(name: string): { base: string; ext: string } {
  const i = name.lastIndexOf(".");
  if (i <= 0) return { base: name, ext: "" };
  return { base: name.slice(0, i), ext: name.slice(i + 1) };
}

function groupByDay(entries: RoamingEntry[]): [string, RoamingEntry[]][] {
  const nowMs = Date.now();
  const today: RoamingEntry[] = [];
  const yesterday: RoamingEntry[] = [];
  const earlier: RoamingEntry[] = [];

  const startOfTodayMs = (() => {
    const d = new Date(nowMs);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  })();
  const startOfYesterdayMs = startOfTodayMs - 86_400_000;

  for (const e of entries) {
    const ms = e.roaming.mtime;
    if (ms >= startOfTodayMs) today.push(e);
    else if (ms >= startOfYesterdayMs) yesterday.push(e);
    else earlier.push(e);
  }

  const out: [string, RoamingEntry[]][] = [];
  if (today.length) out.push(["Today", today]);
  if (yesterday.length) out.push(["Yesterday", yesterday]);
  if (earlier.length) out.push(["7 days ago", earlier]);
  return out;
}
