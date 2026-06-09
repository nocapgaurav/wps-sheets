"use client";

import { useEditor, type Editor, type EditorOptions } from "@tiptap/react";
import type { JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import { FontFamily } from "@tiptap/extension-font-family";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { Gapcursor } from "@tiptap/extension-gapcursor";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";

export interface UseDocumentEditorOptions {
  content?: JSONContent | string;
  editable?: boolean;
  autofocus?: EditorOptions["autofocus"];
  onUpdate?: (editor: Editor) => void;
  onSelectionUpdate?: (editor: Editor) => void;
  onFocus?: (editor: Editor) => void;
  onBlur?: (editor: Editor) => void;
}

/**
 * Single source of truth for the Tiptap editor configuration used by every
 * page in the document canvas. Mirrors the extension set from the reference
 * editor's PageEditor — basics first, with more (lists/columns/format painter/etc.)
 * landing in follow-up slices.
 */
export function useDocumentEditor({
  content,
  editable = true,
  autofocus = false,
  onUpdate,
  onSelectionUpdate,
  onFocus,
  onBlur,
}: UseDocumentEditorOptions = {}): Editor | null {
  return useEditor({
    immediatelyRender: false,
    editable,
    autofocus,
    content: content ?? { type: "doc", content: [{ type: "paragraph" }] },
    extensions: [
      StarterKit.configure({
        // history is intentionally kept on (per-page); a global history manager
        // arrives in a later slice.
        link: false,
        underline: false,
      }),
      Underline,
      Subscript,
      Superscript,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      FontFamily,
      Gapcursor,
      Image.configure({ inline: false, allowBase64: true }),
      Link.configure({ openOnClick: false, autolink: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    editorProps: {
      attributes: {
        class: "wps-prosemirror outline-none",
        spellcheck: "true",
      },
    },
    onUpdate: ({ editor }) => onUpdate?.(editor as Editor),
    onSelectionUpdate: ({ editor }) => onSelectionUpdate?.(editor as Editor),
    onFocus: ({ editor }) => onFocus?.(editor as Editor),
    onBlur: ({ editor }) => onBlur?.(editor as Editor),
  });
}
