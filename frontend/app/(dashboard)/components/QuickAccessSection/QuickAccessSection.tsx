"use client";

import { useMemo, useState } from "react";

import { useRoaming, type RoamingEntry } from "@/launcher/hooks/useRoaming";
import { useWorkbooks } from "@/sheets/hooks/useWorkbooks";
import type { Workbook } from "@/sheets/types/Workbook";
import { RefreshButton } from "@/app/(dashboard)/components/RefreshButton";

import { FileTable, type FileColumn } from "./FileTable";
import { QuickAccessTabs, type QuickAccessTab } from "./QuickAccessTabs";

// Map a starred Workbook → the RoamingEntry shape FileTable renders. The
// Starred tab is backed directly by starred workbooks (not the roaming feed),
// so a freshly-starred file shows up regardless of recent-activity.
function workbookToEntry(wb: Workbook): RoamingEntry {
  const mtimeMs = wb.updated_at ? new Date(wb.updated_at).getTime() : 0;
  return {
    file: {
      creator: { corpid: 0, id: wb.owner_user_id ?? 0, name: "" },
      fileid: wb.id,
      ftype: "file",
      fver: 0,
      groupid: 0,
      modifier: { corpid: 0, id: wb.owner_user_id ?? 0, name: "" },
      mtime: Math.floor(mtimeMs / 1000),
      parent_id: 0,
      sha1: "",
      tagid: 0,
      userid: wb.owner_user_id ?? 0,
    },
    roaming: {
      app_type: "et",
      b64fname: "",
      ctime: Math.floor(mtimeMs / 1000),
      file_src: "MyCloudDocuments",
      fileid: String(wb.id),
      group_type: "",
      groupid: 0,
      mtime: mtimeMs,
      name: `${wb.name}.xlsx`,
      operation: "",
      roamingid: `wb-${wb.id}`,
      size: 0,
      status: "",
    },
  };
}

const COLUMNS_FOR: Record<QuickAccessTab, FileColumn[]> = {
  Recent: ["name", "location", "modified", "size"],
  Starred: ["name", "location", "modified"],
  Shared: ["name", "modified", "size"],
  Received: ["name", "creator", "modified"],
};

export function QuickAccessSection() {
  const [tab, setTab] = useState<QuickAccessTab>("Recent");
  const { entries, isLoading, refresh } = useRoaming({ count: 20 });
  // Starred files come straight from the backend's starred filter, so starring
  // a workbook in the editor surfaces it here on return (the prior name-match
  // against the roaming feed never intersected and always showed empty).
  const { workbooks: starredWorkbooks, refresh: refreshStarred } = useWorkbooks({
    starred: true,
  });
  // ALL workbooks — so user-created sheets appear in Recent (the roaming feed
  // only carries seeded launcher `files`, never freshly-created workbooks) and
  // each entry opens its real workbook by id (see FileTable handleClick).
  const { workbooks: allWorkbooks, refresh: refreshAll } = useWorkbooks({});

  const visibleEntries = useMemo(() => {
    if (tab === "Recent") {
      // Real sheets workbooks (stable ids) + non-sheets roaming files
      // (docs/slides), newest first. Sheets roaming files are dropped in
      // favour of the actual workbook entries so clicking opens the real,
      // editable workbook instead of name-matching/creating a throwaway.
      const wbEntries = (allWorkbooks ?? []).map(workbookToEntry);
      const nonSheets = entries.filter((e) => e.roaming.app_type !== "et");
      return [...wbEntries, ...nonSheets].sort(
        (a, b) => b.roaming.mtime - a.roaming.mtime,
      );
    }
    if (tab === "Starred") return (starredWorkbooks ?? []).map(workbookToEntry);
    // Shared / Received — no backing data yet (no ShareGrant seeded), show empty
    return [];
  }, [tab, entries, allWorkbooks, starredWorkbooks]);

  return (
    <section className="mx-6 mt-6 pb-12">
      <div className="mb-4 flex items-center gap-2">
        <h3 className="text-[16px] font-semibold text-wps-text-primary">
          Quick access
        </h3>
        <RefreshButton
          onRefresh={() => {
            void refresh();
            void refreshStarred();
            void refreshAll();
          }}
        />
      </div>

      <QuickAccessTabs active={tab} onChange={setTab} />

      {isLoading && tab === "Recent" ? (
        <div className="mt-12 text-center text-[13px] text-wps-text-muted">
          Loading…
        </div>
      ) : (
        <FileTable entries={visibleEntries} columns={COLUMNS_FOR[tab]} />
      )}
    </section>
  );
}
