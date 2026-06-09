"use client";

import { SlidesAppTile } from "@/launcher/ui/icons/AppIcons";
import { FileTable } from "@/app/(dashboard)/components/QuickAccessSection/FileTable";
import { RefreshButton } from "@/app/(dashboard)/components/RefreshButton";
import { useSlidesFiles } from "@/launcher/hooks/useSlidesFiles";

export function SlidesFilesPage() {
  const { entries, isLoading, refresh } = useSlidesFiles({ count: 50 });

  return (
    <section className="mx-6 mt-6 pb-12">
      <header className="mb-6 flex items-center gap-3">
        <SlidesAppTile />
        <h2 className="text-[20px] font-bold text-wps-text-primary">Slides</h2>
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
