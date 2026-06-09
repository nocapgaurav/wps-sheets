"use client";

import { useState } from "react";

import type { RoamingEntry } from "@/launcher/hooks/useRoaming";

import { FilesTable } from "./FilesTable";
import { HeroSection } from "./HeroSection";
import { TabsBar, type TabKey } from "./TabsBar";
import type { DocumentsVariant } from "./types";
import { VARIANT_THEMES } from "./variants";

interface DocumentsHomeProps {
  variant: DocumentsVariant;
  entries: RoamingEntry[];
  isLoading: boolean;
  onRefresh: () => void;
  onCreateBlank?: () => void;
  onUpload?: (file: File) => void;
}

export function DocumentsHome({
  variant,
  entries,
  isLoading,
  onRefresh,
  onCreateBlank,
  onUpload,
}: DocumentsHomeProps) {
  const theme = VARIANT_THEMES[variant];
  const [tab, setTab] = useState<TabKey>("recent");

  const visible = tab === "recent" ? entries : [];

  return (
    <div className="mx-8 my-4 flex min-h-[calc(100vh-72px)] flex-col overflow-hidden rounded-lg bg-white shadow-[0_1px_4px_0_rgba(13,13,13,0.1)]">
      <HeroSection
        theme={theme}
        onCreateBlank={onCreateBlank}
        onUpload={onUpload}
      />
      <TabsBar
        active={tab}
        onChange={setTab}
        onRefresh={onRefresh}
        theme={theme}
      />
      {isLoading ? (
        <div className="flex-1 px-12 py-12 text-center text-[13px] text-[#a3a3a3]">
          Loading…
        </div>
      ) : (
        <FilesTable
          entries={visible}
          theme={theme}
          emptyMessage={
            tab === "starred" ? "No starred files yet." : "No recent files yet."
          }
        />
      )}
    </div>
  );
}
