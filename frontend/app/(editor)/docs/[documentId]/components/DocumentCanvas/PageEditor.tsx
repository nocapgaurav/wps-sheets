"use client";

import { useEffect } from "react";
import { EditorContent, type Editor, type JSONContent } from "@tiptap/react";
import { useDocumentEditor } from "@/docs/hooks/useDocumentEditor";
import {
  DEFAULT_MARGINS,
  DEFAULT_PAGE_SIZE,
  type PageMargins,
  type PageSize,
} from "@/docs/utils/pageSizes";
import { WpsDocsLogo } from "../icons";
import styles from "./PageEditor.module.css";

export interface PageEditorProps {
  pageId: string;
  initialContent: JSONContent;
  pageSize?: PageSize;
  margins?: PageMargins;
  pageColor?: string;
  showBrandStamp?: boolean;
  /** Renders dashed corner-margin guides — typically true on page 1 only. */
  showCornerGuides?: boolean;
  isActive?: boolean;
  onFocus?: (pageId: string, editor: Editor) => void;
  onUpdate?: (pageId: string, content: JSONContent, editor: Editor) => void;
  onEditorReady?: (pageId: string, editor: Editor) => void;
  onEditorDestroy?: (pageId: string) => void;
  readOnly?: boolean;
}

/**
 * Single document page. Hosts its own Tiptap editor instance, sized to the
 * configured page size (defaults to A4 @ 96dpi). Page margins drive the
 * ProseMirror content padding; the top margin region carries the "WPS Docs"
 * brand stamp on the first page.
 */
export function PageEditor({
  pageId,
  initialContent,
  pageSize = DEFAULT_PAGE_SIZE,
  margins = DEFAULT_MARGINS,
  pageColor = "#ffffff",
  showBrandStamp = false,
  showCornerGuides = false,
  isActive = false,
  onFocus,
  onUpdate,
  onEditorReady,
  onEditorDestroy,
  readOnly = false,
}: PageEditorProps) {
  const editor = useDocumentEditor({
    content: initialContent,
    editable: !readOnly,
    onUpdate: (ed) => onUpdate?.(pageId, ed.getJSON(), ed),
    onFocus: (ed) => onFocus?.(pageId, ed),
  });

  useEffect(() => {
    if (!editor) return;
    onEditorReady?.(pageId, editor);
    return () => {
      onEditorDestroy?.(pageId);
    };
    // We intentionally only fire on editor instance create/destroy.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  const brandStampHeight = showBrandStamp ? 24 : 0;
  const contentPaddingTop = Math.max(0, margins.top - brandStampHeight);

  return (
    <div
      className={styles.page}
      data-page-id={pageId}
      data-active={isActive ? "true" : undefined}
      style={
        {
          width: pageSize.width,
          minHeight: pageSize.height,
          maxHeight: pageSize.height,
          ["--page-color" as string]: pageColor,
        } as PageStyle
      }
    >
      {showCornerGuides ? (
        <CornerGuides width={pageSize.width} height={pageSize.height} margins={margins} />
      ) : null}

      {showBrandStamp ? (
        <BrandStampHeader margins={margins} />
      ) : null}

      <div
        className={styles.pageContent}
        style={{
          paddingTop: contentPaddingTop,
          paddingRight: margins.right,
          paddingBottom: margins.bottom,
          paddingLeft: margins.left,
          maxHeight: pageSize.height,
        }}
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

type PageStyle = React.CSSProperties & Record<`--${string}`, string>;

function BrandStampHeader({ margins }: { margins: PageMargins }) {
  return (
    <div
      className="flex items-center"
      style={{
        paddingLeft: margins.left,
        paddingTop: 16,
      }}
    >
      <div className="flex items-center gap-1.5 text-[#0d0d0d]/[0.46]">
        <WpsDocsLogo size={17} />
        <span className="text-[14px] font-bold leading-5">WPS Docs</span>
      </div>
    </div>
  );
}

const CORNER_ARM = 24;

function CornerGuides({
  width,
  height,
  margins,
}: {
  width: number;
  height: number;
  margins: PageMargins;
}) {
  const left = margins.left;
  const right = width - margins.right;
  const top = margins.top;
  const bottom = height - margins.bottom;

  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
    >
      <g stroke="#0D0D0D" strokeOpacity="0.12">
        <path d={`M${left - CORNER_ARM} ${top} L${left} ${top} L${left} ${top - CORNER_ARM}`} />
        <path d={`M${right + CORNER_ARM} ${top} L${right} ${top} L${right} ${top - CORNER_ARM}`} />
        <path
          d={`M${left - CORNER_ARM} ${bottom} L${left} ${bottom} L${left} ${bottom + CORNER_ARM}`}
        />
        <path
          d={`M${right + CORNER_ARM} ${bottom} L${right} ${bottom} L${right} ${bottom + CORNER_ARM}`}
        />
      </g>
    </svg>
  );
}
