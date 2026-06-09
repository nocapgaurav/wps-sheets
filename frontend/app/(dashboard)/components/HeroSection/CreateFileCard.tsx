"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";
import {
  DocsAppTile,
  SheetsAppTile,
  SlidesAppTile,
} from "@/launcher/ui/icons/AppIcons";
import { useCreateWorkbook } from "@/sheets/hooks/useWorkbooks";

export type CreateFileKind = "docs" | "sheets" | "slides";

interface CreateFileCardProps {
  kind: CreateFileKind;
  label: string;
}

export function CreateFileCard({ kind, label }: CreateFileCardProps) {
  const router = useRouter();
  const { trigger: createWorkbook, isMutating } = useCreateWorkbook();
  const [creating, setCreating] = useState(false);

  async function handleClick() {
    if (kind !== "sheets") return;
    if (creating || isMutating) return;
    setCreating(true);
    try {
      const wb = await createWorkbook({ name: "Untitled Workbook" });
      router.push(`/sheets/${wb.slug ?? wb.id}`);
    } catch {
      setCreating(false);
    }
  }

  // Sheets-only clone: Docs/Slides have no editor, so those cards are disabled.
  const disabled = kind !== "sheets";

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-disabled={disabled}
      title={disabled ? `${label} is not available in WPS Sheets` : undefined}
      className={`group flex h-[136px] w-[170px] flex-col items-stretch overflow-hidden rounded-md border border-wps-border bg-wps-bg-card text-left shadow-wps-card transition-all ${
        disabled
          ? "cursor-not-allowed opacity-40"
          : "hover:-translate-y-0.5 hover:shadow-lg"
      }`}
    >
      <div className="flex-1 overflow-hidden bg-wps-bg-page">
        <Preview kind={kind} />
      </div>
      <div className="flex h-10 items-center gap-2 border-t border-wps-border px-3">
        <Tile kind={kind} />
        <span className="text-[13px] font-medium text-wps-text-primary">{label}</span>
      </div>
    </button>
  );
}

function Tile({ kind }: { kind: CreateFileKind }) {
  switch (kind) {
    case "docs":
      return <DocsAppTile />;
    case "sheets":
      return <SheetsAppTile />;
    case "slides":
      return <SlidesAppTile />;
  }
}

function Preview({ kind }: { kind: CreateFileKind }) {
  switch (kind) {
    case "docs":
      return (
        <svg viewBox="0 0 170 90" className="h-full w-full">
          <rect x="22" y="14" width="56" height="42" rx="3" fill="#DCE9FF" />
          <path d="M28 22h44M28 28h44M28 34h44M28 40h28M28 46h36" stroke="#7CA9F1" strokeWidth="2" strokeLinecap="round" />
          <rect x="86" y="14" width="58" height="42" rx="3" fill="#F0F5FF" />
          <path d="M92 22h46M92 28h46M92 34h32" stroke="#B6CCEE" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "sheets":
      return (
        <svg viewBox="0 0 170 90" className="h-full w-full">
          <rect x="20" y="14" width="130" height="60" rx="3" fill="#E7F5EE" />
          <g stroke="#9BD7B6" strokeWidth="1">
            {Array.from({ length: 5 }).map((_, i) => (
              <line key={`h${i}`} x1="20" y1={20 + i * 11} x2="150" y2={20 + i * 11} />
            ))}
            {Array.from({ length: 6 }).map((_, i) => (
              <line key={`v${i}`} x1={20 + i * 22} y1="14" x2={20 + i * 22} y2="74" />
            ))}
          </g>
        </svg>
      );
    case "slides":
      return (
        <svg viewBox="0 0 170 90" className="h-full w-full">
          <rect x="22" y="14" width="126" height="62" rx="4" fill="#FFF1E1" />
          <g>
            {[0, 1, 2, 3, 4].map((i) => (
              <rect
                key={i}
                x={36 + i * 20}
                y={64 - (i + 1) * 8}
                width="12"
                height={(i + 1) * 8}
                rx="1.5"
                fill={i % 2 ? "#F8B26A" : "#F9904C"}
              />
            ))}
          </g>
        </svg>
      );
  }
}
