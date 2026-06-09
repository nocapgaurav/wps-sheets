"use client";

import { useCallback } from "react";
import { DocumentsHome } from "@/app/(dashboard)/components/DocumentsHome";
import { useDocsFiles } from "@/launcher/hooks/useDocsFiles";
import { createNewDocumentPath } from "@/docs/utils/newDocumentPath";

export function DocsFilesPage() {
  const { entries, isLoading, refresh } = useDocsFiles({ count: 50 });

  const handleCreateBlank = useCallback(() => {
    window.open(createNewDocumentPath(), "_blank", "noopener,noreferrer");
  }, []);

  return (
    <DocumentsHome
      variant="docs"
      entries={entries}
      isLoading={isLoading}
      onRefresh={() => refresh()}
      onCreateBlank={handleCreateBlank}
    />
  );
}
