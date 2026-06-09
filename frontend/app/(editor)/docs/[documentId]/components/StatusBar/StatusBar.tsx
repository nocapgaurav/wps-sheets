"use client";

import { ToolbarButton, ToolbarDivider } from "../primitives";
import {
  CheckCircleIcon,
  ChevronDownIcon,
  EyeIcon,
  FitWidthIcon,
  FullscreenIcon,
  MinusIcon,
  PaginatedIcon,
  PlusIcon,
  VerticalRulerIcon,
} from "@/app/(editor)/docs/[documentId]/components/icons";

export interface StatusBarProps {
  currentPage?: number;
  totalPages?: number;
  currentSection?: number;
  totalSections?: number;
  line?: number;
  column?: number;
  wordCount?: number;
  zoom?: number;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onResetZoom?: () => void;
  onFitToWidth?: () => void;
  onFullscreen?: () => void;
}

/**
 * Bottom 32px chrome of the editor. Mirrors the WPS reference exactly:
 * left cluster (paginated view + ruler + page/section/line/column/words),
 * right cluster (proofing + read-state + zoom -/100/+ + fit + fullscreen).
 */
export function StatusBar({
  currentPage = 1,
  totalPages = 1,
  currentSection = 1,
  totalSections = 1,
  line = 1,
  column = 1,
  wordCount = 0,
  zoom = 100,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onFitToWidth,
  onFullscreen,
}: StatusBarProps) {
  return (
    <footer className="flex h-8 w-full shrink-0 items-center bg-[#f0f0f0] px-3 text-[13px] text-[#0d0d0d]">
      {/* LEFT — view modes + cursor stats */}
      <div className="flex flex-1 items-center gap-1">
        <ToolbarButton icon={<PaginatedIcon size={16} />} label="Paginated view" />
        <ToolbarButton icon={<VerticalRulerIcon size={16} />} label="Ruler" />
        <ToolbarDivider height={20} />

        <span className="px-2 leading-5">
          Page: {currentPage}/{totalPages}
        </span>
        <span className="px-2 leading-5">
          Section: {currentSection}/{totalSections}
        </span>
        <ToolbarDivider height={20} />

        <span className="px-2 leading-5">Line: {line}</span>
        <span className="px-2 leading-5">Column: {column}</span>
        <ToolbarDivider height={20} />

        <span className="px-2 leading-5">Words: {wordCount}</span>
      </div>

      {/* RIGHT — proofing + read state + zoom controls */}
      <div className="flex items-center gap-1">
        <ToolbarButton icon={<CheckCircleIcon size={16} />} label="Spelling & grammar" />
        <ToolbarDivider height={20} />
        <ToolbarButton icon={<EyeIcon size={16} />} label="Read mode" />
        <ToolbarDivider height={20} />

        <ToolbarButton
          icon={<MinusIcon size={16} />}
          label="Zoom out"
          onClick={onZoomOut}
        />
        <button
          type="button"
          onClick={onResetZoom}
          aria-label="Reset zoom"
          title={`Zoom: ${zoom}%`}
          className="inline-flex h-7 min-w-[60px] items-center justify-center rounded-md px-2 text-[13px] text-[#0d0d0d] hover:bg-black/[0.06]"
        >
          {zoom}%
          <ChevronDownIcon size={12} className="ml-1 text-[#6b6b6b]" />
        </button>
        <ToolbarButton
          icon={<PlusIcon size={16} />}
          label="Zoom in"
          onClick={onZoomIn}
        />
        <ToolbarButton
          icon={<FitWidthIcon size={16} />}
          label="Fit page width"
          onClick={onFitToWidth}
        />
        <ToolbarDivider height={20} />

        <ToolbarButton
          icon={<FullscreenIcon size={16} />}
          label="Fullscreen"
          onClick={onFullscreen}
        />
      </div>
    </footer>
  );
}
