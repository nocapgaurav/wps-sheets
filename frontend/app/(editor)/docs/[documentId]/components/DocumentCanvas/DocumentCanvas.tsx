"use client";

import { forwardRef } from "react";
import type { Editor } from "@tiptap/react";
import {
  DEFAULT_MARGINS,
  DEFAULT_PAGE_SIZE,
  type PageMargins,
  type PageSize,
} from "@/docs/utils/pageSizes";
import {
  PagesContainer,
  type PageData,
  type PagesContainerHandle,
} from "./PagesContainer";

export interface DocumentCanvasProps {
  /** Document identifier — used to namespace page IDs. */
  documentId?: string | number | null;
  /** Initial pages from persistence; defaults to a single blank page. */
  initialPages?: PageData[];
  /** Active page size (defaults to A4 @ 96 dpi). */
  pageSize?: PageSize;
  /** @deprecated Prefer `pageSize`. Kept for backwards-compat with the static canvas. */
  pageWidth?: number;
  /** @deprecated Prefer `pageSize`. Kept for backwards-compat with the static canvas. */
  pageHeight?: number;
  /** Active margins around the content area. */
  margins?: PageMargins;
  /** Active page background. */
  pageColor?: string;
  /** Display zoom (1 = 100%). */
  zoom?: number;
  /** Toggle the "WPS Docs" watermark on page 1. */
  showBrandStamp?: boolean;
  /** Toggle dashed corner-margin guides on page 1. */
  showCornerGuides?: boolean;
  readOnly?: boolean;
  onPagesChange?: (pages: PageData[]) => void;
  onActiveEditorChange?: (editor: Editor | null) => void;
  onPageInfoChange?: (current: number, total: number) => void;
}

/**
 * Centered scrollable area that hosts the document pages. Each page is a
 * standalone Tiptap surface managed by `PagesContainer`. The visual chrome
 * from the reference — corner margin guides + "WPS Docs" brand stamp inside
 * the top margin — renders on the first page.
 */
export const DocumentCanvas = forwardRef<PagesContainerHandle, DocumentCanvasProps>(
  function DocumentCanvas(
    {
      documentId = null,
      initialPages,
      pageSize,
      pageWidth,
      pageHeight,
      margins = DEFAULT_MARGINS,
      pageColor = "#ffffff",
      zoom = 1,
      showBrandStamp = true,
      showCornerGuides = true,
      readOnly = false,
      onPagesChange,
      onActiveEditorChange,
      onPageInfoChange,
    },
    ref,
  ) {
    const effectivePageSize: PageSize =
      pageSize ??
      (pageWidth && pageHeight
        ? { ...DEFAULT_PAGE_SIZE, id: "custom", name: "Custom", width: pageWidth, height: pageHeight }
        : DEFAULT_PAGE_SIZE);

    return (
      <div className="flex-1 overflow-auto bg-[#f0f0f0]">
        <div
          className="mx-auto my-6 origin-top transition-transform"
          style={{
            transform: `scale(${zoom})`,
            width: effectivePageSize.width,
          }}
        >
          <PagesContainer
            ref={ref}
            documentId={documentId}
            initialPages={initialPages}
            pageSize={effectivePageSize}
            margins={margins}
            pageColor={pageColor}
            readOnly={readOnly}
            showBrandStampOnFirstPage={showBrandStamp}
            showCornerGuidesOnFirstPage={showCornerGuides}
            onPagesChange={onPagesChange}
            onActiveEditorChange={onActiveEditorChange}
            onPageInfoChange={onPageInfoChange}
          />
        </div>
      </div>
    );
  },
);
