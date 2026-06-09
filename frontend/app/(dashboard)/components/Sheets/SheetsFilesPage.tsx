"use client";

import { DocumentsHome } from "@/app/(dashboard)/components/DocumentsHome";
import { useSheetsFiles } from "@/launcher/hooks/useSheetsFiles";

export function SheetsFilesPage() {
  const { entries, isLoading, refresh } = useSheetsFiles({ count: 50 });

  return (
    <DocumentsHome
      variant="sheets"
      entries={entries}
      isLoading={isLoading}
      onRefresh={() => refresh()}
    />
  );
}
