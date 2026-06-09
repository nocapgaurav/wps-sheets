"use client";

import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { Editor, JSONContent } from "@tiptap/react";
import { PageEditor } from "./PageEditor";
import {
  DEFAULT_MARGINS,
  DEFAULT_PAGE_SIZE,
  type PageMargins,
  type PageSize,
} from "@/docs/utils/pageSizes";

export interface PageData {
  id: string;
  content: JSONContent;
}

export interface PagesContainerHandle {
  insertPageBreakAfter: (pageId: string) => void;
  removePage: (pageId: string) => void;
  getPages: () => PageData[];
  setPages: (pages: PageData[]) => void;
  getActiveEditor: () => Editor | null;
  focusFirst: () => void;
}

export interface PagesContainerProps {
  initialPages?: PageData[];
  documentId?: string | number | null;
  pageSize?: PageSize;
  margins?: PageMargins;
  pageColor?: string;
  readOnly?: boolean;
  showBrandStampOnFirstPage?: boolean;
  showCornerGuidesOnFirstPage?: boolean;
  onPagesChange?: (pages: PageData[]) => void;
  onActiveEditorChange?: (editor: Editor | null) => void;
  onPageInfoChange?: (current: number, total: number) => void;
}

const EMPTY_DOC: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

function makeInitialBlankPage(
  documentId: PagesContainerProps["documentId"],
  index: number,
): PageData {
  // Deterministic id — must match between server and client to avoid
  // hydration mismatch on the `data-page-id` attribute.
  const docPart = documentId == null ? "new" : `doc${documentId}`;
  return {
    id: `page-${docPart}-${index}`,
    content: EMPTY_DOC,
  };
}

function makeRuntimeBlankPage(
  documentId: PagesContainerProps["documentId"],
  index: number,
): PageData {
  const docPart = documentId == null ? "new" : `doc${documentId}`;
  return {
    id: `page-${docPart}-${index}-${Date.now().toString(36)}`,
    content: EMPTY_DOC,
  };
}

/**
 * Manages the array of document pages. Each page hosts its own Tiptap editor
 * via `PageEditor`. Overflow splitting (text/list/table flowing across pages)
 * is intentionally deferred — Phase 1 supports explicit page breaks via the
 * imperative `insertPageBreakAfter` handle.
 */
export const PagesContainer = forwardRef<PagesContainerHandle, PagesContainerProps>(
  function PagesContainer(
    {
      initialPages,
      documentId = null,
      pageSize = DEFAULT_PAGE_SIZE,
      margins = DEFAULT_MARGINS,
      pageColor = "#ffffff",
      readOnly = false,
      showBrandStampOnFirstPage = true,
      showCornerGuidesOnFirstPage = true,
      onPagesChange,
      onActiveEditorChange,
      onPageInfoChange,
    },
    ref,
  ) {
    const [pages, setPagesState] = useState<PageData[]>(() => {
      if (initialPages && initialPages.length > 0) return initialPages;
      return [makeInitialBlankPage(documentId, 0)];
    });
    const [activePageId, setActivePageId] = useState<string>(() => pages[0]?.id ?? "");
    const editorsRef = useRef<Map<string, Editor>>(new Map());

    const notifyPagesChange = useCallback(
      (next: PageData[]) => {
        onPagesChange?.(next);
      },
      [onPagesChange],
    );

    const setPages = useCallback(
      (updater: PageData[] | ((prev: PageData[]) => PageData[])) => {
        setPagesState((prev) => {
          const next = typeof updater === "function" ? (updater as (p: PageData[]) => PageData[])(prev) : updater;
          notifyPagesChange(next);
          onPageInfoChange?.(
            Math.max(1, next.findIndex((p) => p.id === activePageId) + 1) || 1,
            next.length,
          );
          return next;
        });
      },
      [activePageId, notifyPagesChange, onPageInfoChange],
    );

    const handlePageContentUpdate = useCallback(
      (pageId: string, content: JSONContent) => {
        setPagesState((prev) => {
          const next = prev.map((p) => (p.id === pageId ? { ...p, content } : p));
          notifyPagesChange(next);
          return next;
        });
      },
      [notifyPagesChange],
    );

    const handlePageFocus = useCallback(
      (pageId: string, editor: Editor) => {
        setActivePageId(pageId);
        onActiveEditorChange?.(editor);
        const index = pages.findIndex((p) => p.id === pageId);
        if (index >= 0) onPageInfoChange?.(index + 1, pages.length);
      },
      [onActiveEditorChange, onPageInfoChange, pages],
    );

    const handleEditorReady = useCallback(
      (pageId: string, editor: Editor) => {
        editorsRef.current.set(pageId, editor);
        if (pageId === activePageId) onActiveEditorChange?.(editor);
      },
      [activePageId, onActiveEditorChange],
    );

    const handleEditorDestroy = useCallback((pageId: string) => {
      editorsRef.current.delete(pageId);
    }, []);

    useImperativeHandle(
      ref,
      (): PagesContainerHandle => ({
        insertPageBreakAfter: (pageId: string) => {
          setPages((prev) => {
            const idx = prev.findIndex((p) => p.id === pageId);
            const insertAt = idx === -1 ? prev.length : idx + 1;
            const newPage = makeRuntimeBlankPage(documentId, prev.length);
            const next = [...prev];
            next.splice(insertAt, 0, newPage);
            return next;
          });
        },
        removePage: (pageId: string) => {
          setPages((prev) => {
            if (prev.length <= 1) return prev;
            return prev.filter((p) => p.id !== pageId);
          });
        },
        getPages: () => pages,
        setPages: (nextPages: PageData[]) => {
          setPages(nextPages);
          setActivePageId(nextPages[0]?.id ?? "");
        },
        getActiveEditor: () => editorsRef.current.get(activePageId) ?? null,
        focusFirst: () => {
          const first = pages[0];
          if (!first) return;
          const editor = editorsRef.current.get(first.id);
          editor?.commands.focus("end");
        },
      }),
      [activePageId, documentId, pages, setPages],
    );

    return (
      <>
        {pages.map((page, index) => (
          <PageEditor
            key={page.id}
            pageId={page.id}
            initialContent={page.content}
            pageSize={pageSize}
            margins={margins}
            pageColor={pageColor}
            showBrandStamp={index === 0 && showBrandStampOnFirstPage}
            showCornerGuides={index === 0 && showCornerGuidesOnFirstPage}
            isActive={page.id === activePageId}
            onFocus={handlePageFocus}
            onUpdate={handlePageContentUpdate}
            onEditorReady={handleEditorReady}
            onEditorDestroy={handleEditorDestroy}
            readOnly={readOnly}
          />
        ))}
      </>
    );
  },
);
