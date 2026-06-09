"use client";

import { useCallback, useRef, useState } from "react";
import { DocumentCanvas, type PagesContainerHandle } from "../DocumentCanvas";
import { EfficiencyRibbon } from "../EfficiencyRibbon";
import { HomeRibbon } from "../HomeRibbon";
import { InsertRibbon } from "../InsertRibbon";
import { LayoutRibbon } from "../LayoutRibbon";
import { MenuTabs, type MenuTabId } from "@/app/(editor)/docs/[documentId]/components/MenuTabs";
import { OutlineSidebar } from "../OutlineSidebar";
import { ReviewRibbon } from "../ReviewRibbon";
import { StatusBar } from "@/app/(editor)/docs/[documentId]/components/StatusBar";
import { TitleBar } from "../TitleBar";
import { ViewRibbon } from "../ViewRibbon";
import { createNewDocumentPath } from "@/docs/utils/newDocumentPath";

export interface DocumentEditorScreenProps {
  documentId: string | null;
  documentName?: string;
}

function renderRibbon(tab: MenuTabId, onCollapse: () => void) {
  switch (tab) {
    case "insert":
      return <InsertRibbon onCollapse={onCollapse} />;
    case "layout":
      return <LayoutRibbon onCollapse={onCollapse} />;
    case "review":
      return <ReviewRibbon onCollapse={onCollapse} />;
    case "view":
      return <ViewRibbon onCollapse={onCollapse} />;
    case "efficiency":
      return <EfficiencyRibbon onCollapse={onCollapse} />;
    case "home":
    default:
      return <HomeRibbon onCollapse={onCollapse} />;
  }
}

export function DocumentEditorScreen({
  documentId,
  documentName = "Document(2)",
}: DocumentEditorScreenProps) {
  const [activeTab, setActiveTab] = useState<MenuTabId>("home");
  const [ribbonCollapsed, setRibbonCollapsed] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [favorite, setFavorite] = useState(false);
  const [pageInfo, setPageInfo] = useState({ current: 1, total: 1 });

  const canvasRef = useRef<PagesContainerHandle>(null);

  const adjustZoom = (delta: number) =>
    setZoom((current) => Math.max(10, Math.min(400, current + delta)));

  const handleNewDocument = useCallback(() => {
    window.open(createNewDocumentPath(), "_blank", "noopener,noreferrer");
  }, []);

  return (
    <>
      <TitleBar
        documentName={documentName}
        isFavorite={favorite}
        onToggleFavorite={() => setFavorite((v) => !v)}
        avatarInitials="AK"
        onNewDocument={handleNewDocument}
        center={
          <MenuTabs
            active={activeTab}
            onChange={setActiveTab}
            collapsed={ribbonCollapsed}
            onToggleCollapsed={() => setRibbonCollapsed((v) => !v)}
          />
        }
      />

      {!ribbonCollapsed ? renderRibbon(activeTab, () => setRibbonCollapsed(true)) : null}

      <div className="flex flex-1 overflow-hidden">
        {outlineOpen ? <OutlineSidebar onClose={() => setOutlineOpen(false)} /> : null}
        <DocumentCanvas
          ref={canvasRef}
          documentId={documentId}
          zoom={zoom / 100}
          onPageInfoChange={(current, total) => setPageInfo({ current, total })}
        />
      </div>

      <StatusBar
        zoom={zoom}
        onZoomIn={() => adjustZoom(10)}
        onZoomOut={() => adjustZoom(-10)}
        onResetZoom={() => setZoom(100)}
        onFitToWidth={() => setZoom(100)}
        currentPage={pageInfo.current}
        totalPages={pageInfo.total}
      />
    </>
  );
}
