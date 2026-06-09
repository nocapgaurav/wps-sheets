"use client";

import { DriveIcon } from "@/launcher/ui/icons/AppIcons";
import { FileTable } from "@/app/(dashboard)/components/QuickAccessSection/FileTable";
import { RefreshButton } from "@/app/(dashboard)/components/RefreshButton";
import { useRoaming } from "@/launcher/hooks/useRoaming";

/** Drive shows every file across all apps — same data source as Quick Access. */
export function DrivePage() {
  const { entries, isLoading, refresh } = useRoaming({ count: 100 });

  return (
    <section className="mx-6 mt-6 pb-12">
      <header className="mb-6 flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-wps-link/10 text-wps-link">
          <DriveIcon className="h-5 w-5" />
        </span>
        <h2 className="text-[20px] font-bold text-wps-text-primary">Drive</h2>
        <RefreshButton onRefresh={refresh} />
      </header>

      {isLoading ? (
        <div className="mt-12 text-center text-[13px] text-wps-text-muted">
          Loading…
        </div>
      ) : (
        <FileTable entries={entries} />
      )}
    </section>
  );
}
