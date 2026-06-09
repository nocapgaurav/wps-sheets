"use client";

import type { ReactNode } from "react";
import { ToolbarButton } from "@/app/(editor)/docs/[documentId]/components/primitives";
import {
  ChevronDownIcon,
  EditPenIcon,
  HamburgerIcon,
  HistoryIcon,
  HouseIcon,
  PlusIcon,
  ShareIcon,
  StarIcon,
} from "../icons";

export interface TitleBarProps {
  documentName?: string;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  /** User initials shown in the avatar circle. */
  avatarInitials?: string;
  avatarColor?: string;
  /** Optional avatar image URL. Falls back to initials. */
  avatarSrc?: string;
  onShare?: () => void;
  onChangeEditMode?: () => void;
  onHome?: () => void;
  onNewDocument?: () => void;
  onToggleMenu?: () => void;
  editMode?: string;
  /** Centered content — typically the `<MenuTabs />` row. */
  center?: ReactNode;
}

/**
 * Top 37px chrome of the document editor. Three-zone layout:
 *   LEFT   — quick-access (home, +, ☰), doc name, ★, ⌄
 *   CENTER — caller-supplied (menu tabs)
 *   RIGHT  — history, Share, Edit Mode, avatar
 *
 * The center slot is intentionally a render prop so screens that don't have
 * tabs (e.g. read-only viewer) can leave it empty or swap in something else.
 */
export function TitleBar({
  documentName = "Document(2)",
  isFavorite = false,
  onToggleFavorite,
  avatarInitials = "AK",
  avatarColor = "#9180C1",
  avatarSrc,
  onShare,
  onChangeEditMode,
  onHome,
  onNewDocument,
  onToggleMenu,
  editMode = "Edit Mode",
  center,
}: TitleBarProps) {
  return (
    <header className="flex h-[37px] w-full shrink-0 items-center gap-3 bg-[#f0f0f0] px-2 text-[#0d0d0d]">
      {/* LEFT: Quick-access + doc name */}
      <div className="flex min-w-0 shrink-0 items-center gap-0.5">
        <ToolbarButton icon={<HouseIcon size={16} />} label="Home" onClick={onHome} />
        <ToolbarButton icon={<PlusIcon size={16} />} label="New" onClick={onNewDocument} />
        <span className="mx-1 inline-block h-[18px] w-px shrink-0 bg-black/[0.06]" />
        <ToolbarButton icon={<HamburgerIcon size={16} />} label="Menu" onClick={onToggleMenu} />

        <div className="ml-1 flex min-w-0 items-center">
          <span className="max-w-[200px] truncate px-1 text-[13px] font-medium leading-7 text-[#0d0d0d]">
            {documentName}
          </span>
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={isFavorite ? "Unfavorite" : "Favorite"}
            title={isFavorite ? "Unfavorite" : "Favorite"}
            className="flex h-5 w-5 items-center justify-center rounded hover:bg-black/[0.06]"
          >
            <StarIcon
              size={12}
              filled={isFavorite}
              className={isFavorite ? "text-[#F0A30A]" : "text-[#6B6B6B]"}
            />
          </button>
          <button
            type="button"
            aria-label="More document actions"
            className="ml-0.5 flex h-5 w-5 items-center justify-center rounded text-[#6B6B6B] hover:bg-black/[0.06]"
          >
            <ChevronDownIcon size={12} />
          </button>
        </div>
      </div>

      {/* CENTER: Tabs / caller content */}
      <div className="flex flex-1 items-center justify-center">{center}</div>

      {/* RIGHT: history, share, mode, avatar */}
      <div className="flex shrink-0 items-center gap-1">
        <ToolbarButton icon={<HistoryIcon size={16} />} label="Saved (history)" />

        <button
          type="button"
          onClick={onShare}
          className="inline-flex h-7 items-center gap-1.5 rounded-md bg-[#1f69e0] px-3 text-[13px] font-medium text-white transition-colors hover:bg-[#1a5cc9]"
        >
          <ShareIcon size={12} />
          <span>Share</span>
        </button>

        <button
          type="button"
          onClick={onChangeEditMode}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#1e5fc7]/30 bg-white px-2 text-[13px] text-[#1e5fc7] transition-colors hover:bg-blue-50"
        >
          <EditPenIcon size={16} />
          <span>{editMode}</span>
          <ChevronDownIcon size={12} className="text-[#6b6b6b]" />
        </button>

        <Avatar
          initials={avatarInitials}
          color={avatarColor}
          src={avatarSrc}
          size={28}
        />
      </div>
    </header>
  );
}

interface AvatarProps {
  initials: string;
  color: string;
  src?: string;
  size: number;
}

function Avatar({ initials, color, src, size }: AvatarProps) {
  return (
    <div
      className="ml-1 flex items-center justify-center overflow-hidden rounded-full text-[12px] font-semibold text-white"
      style={{ width: size, height: size, backgroundColor: src ? undefined : color }}
      title={initials}
      aria-label={initials}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={initials} width={size} height={size} className="h-full w-full object-cover" />
      ) : (
        initials
      )}
    </div>
  );
}
