"use client";

// WPS-style Share popover (anchored under the top-bar "Share" button).
// Views:
//   • main      → View/Edit toggle, Permissions (with dropdown), [Advanced
//                 Settings], link + Copy Link, social share, [Creator + Manage/
//                 Add collaborators], Send → Download
//   • advanced  → link expiration, 4 toggles, Transfer ownership (DISABLED —
//                 not implemented in rl_excel either)
//
// Pure UI state (sharing has no backend here); Download is a stub.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Workbook } from "@/sheets/types/Workbook";
import { useUserInfo } from "@/sheets/hooks/useUserInfo";
import { useShareLink, useUpdateShareLink } from "@/sheets/hooks/useShareLink";
import type { ShareLinkUpdate, SharePermission } from "@/sheets/types/ShareLink";

type PermWho = "everyone" | "specific";
type PermLevel = "edit" | "viewComment" | "view";
type ExpiryOption = "7d" | "30d" | "never";

// The popover labels "View and Comment"; the backend stores it as "comment".
const toUiLevel = (p: SharePermission): PermLevel =>
  p === "comment" ? "viewComment" : p;

const EXPIRY_LABELS: Record<ExpiryOption, string> = {
  "7d": "Valid for 7 days",
  "30d": "Valid for 30 days",
  never: "Never expires",
};

interface SharePopoverProps {
  open: boolean;
  onClose: () => void;
  workbook: Workbook | null;
}

function permLabel(who: PermWho, level: PermLevel): string {
  if (who === "specific") return "Only specific people can access";
  return `Everyone ${levelSuffix(level)}`;
}

// "Can Edit" / "Can Comment" / "Can View" — used in the trigger + success toast.
function levelSuffix(level: PermLevel): string {
  if (level === "edit") return "Can Edit";
  if (level === "viewComment") return "Can Comment";
  return "Can View";
}

function initialsOf(name: string | undefined): string {
  if (!name) return "?";
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? (p[p.length - 1]?.[0] ?? "") : "")).toUpperCase();
}

export function SharePopover({ open, onClose, workbook }: SharePopoverProps) {
  const { user } = useUserInfo();
  const { shareLink } = useShareLink(workbook?.id);
  const { trigger: updateShare } = useUpdateShareLink(workbook?.id);
  const [view, setView] = useState<"main" | "advanced">("main");
  const [shareOn, setShareOn] = useState(false);
  const [permOpen, setPermOpen] = useState(false);
  const [permWho, setPermWho] = useState<PermWho>("everyone");
  const [permLevel, setPermLevel] = useState<PermLevel>("edit");
  const [adv, setAdv] = useState({
    recentVisitors: true,
    viewersDownload: true,
    requestEdit: true,
    addDeleteSheets: true,
  });
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [expiry, setExpiry] = useState<ExpiryOption>("never");
  const [expiryOpen, setExpiryOpen] = useState(false);
  // Outside-click is measured against the trigger button + panel (NOT the whole
  // row wrapper) so clicking the row label "near the title" also closes it.
  const permBtnRef = useRef<HTMLButtonElement>(null);
  const permPanelRef = useRef<HTMLDivElement>(null);
  const expiryBtnRef = useRef<HTMLButtonElement>(null);
  const expiryPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  // Success toast ONLY on the transition Specific People → Everyone.
  // Toggling the level while already on Everyone does NOT re-fire it.
  const announceEveryone = (level: PermLevel) => {
    if (permWho !== "everyone") {
      setToast(`Modification successful, anyone with the link ${levelSuffix(level)}`);
    }
  };

  useEffect(() => {
    if (open) {
      setView("main");
      setPermOpen(false);
      setExpiryOpen(false);
      setCopied(false);
    }
  }, [open]);

  // Esc closes the popover.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!permOpen) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (permPanelRef.current?.contains(t) || permBtnRef.current?.contains(t)) return;
      setPermOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [permOpen]);

  useEffect(() => {
    if (!expiryOpen) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (expiryPanelRef.current?.contains(t) || expiryBtnRef.current?.contains(t)) return;
      setExpiryOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [expiryOpen]);

  // Hydrate local UI state from the persisted backend record.
  useEffect(() => {
    if (!shareLink) return;
    setShareOn(shareLink.is_active);
    setPermWho(shareLink.access_scope);
    setPermLevel(toUiLevel(shareLink.permission));
    setExpiry(shareLink.expiry);
    setAdv({
      recentVisitors: shareLink.allow_recent_visitors,
      viewersDownload: shareLink.allow_viewer_download,
      requestEdit: shareLink.allow_request_edit,
      addDeleteSheets: shareLink.allow_add_delete_sheets,
    });
  }, [shareLink]);

  // Persist a partial change (optimistic — local state already updated).
  const patch = (body: ShareLinkUpdate) => {
    void updateShare(body).catch(() => {});
  };

  if (!open) return null;

  // The shareable link is the live local sheet URL (mirrors rl_excel, which
  // copies window.location.href).
  const sheetUrl = typeof window !== "undefined" ? window.location.href : `/sheets/${workbook?.id ?? ""}`;
  const copyLink = () => {
    void navigator.clipboard?.writeText(sheetUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <>
    {/* Success toast — centered top, green, auto-dismiss (Everyone changes) */}
    {toast &&
      typeof document !== "undefined" &&
      createPortal(
        <div className="pointer-events-none fixed left-1/2 top-[120px] z-[2100] -translate-x-1/2">
          <div
            className="flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-[14px] font-medium text-wps-text-primary shadow-[0_6px_20px_0_rgba(13,13,13,0.12)]"
            style={{ background: "#EAF7EF", borderColor: "#A9D9BC" }}
          >
            <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#1A9F62]">
              <svg viewBox="0 0 16 16" width={11} height={11} fill="none" stroke="white" strokeWidth="2">
                <path d="M4 8.4l2.6 2.6L12 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            {toast}
          </div>
        </div>,
        document.body,
      )}

    <div className="absolute right-0 top-full z-[1200] mt-1.5 max-h-[80vh] w-[420px] overflow-y-auto rounded-xl border shadow-[0_16px_40px_0_rgba(13,13,13,0.18)]"
      style={{ borderColor: "rgba(13,13,13,0.08)", background: "#F5F5F5" }}
    >
      {view === "advanced" ? (
        // ── Advanced Settings view ──────────────────────────────────────────
        <div className="p-3">
          <div className="mb-2 ml-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView("main")}
              aria-label="Back"
              className="flex h-6 w-6 items-center justify-center rounded text-wps-text-secondary hover:bg-gray-200"
            >
              <svg viewBox="0 0 16 16" width={13} height={13} fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M10 4l-4 4 4 4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <h2 className="text-[15px] font-semibold text-wps-text-primary">Advanced Settings</h2>
          </div>

          <Card>
            <div className="relative">
              <Row label="Link expiration" info alignTop>
                <button
                  type="button"
                  ref={expiryBtnRef}
                  onClick={() => setExpiryOpen((o) => !o)}
                  className="flex items-center gap-1 rounded-md bg-[#F2F3F5] px-2 py-1 text-[13px] text-wps-text-secondary hover:bg-[#EAEBED] hover:text-wps-text-primary"
                >
                  <span className="whitespace-nowrap">{EXPIRY_LABELS[expiry]}</span>
                  <span className="mt-[1px] shrink-0">
                    <Chevron dir={expiryOpen ? "up" : "down"} />
                  </span>
                </button>
              </Row>
              {expiryOpen && (
                <div
                  ref={expiryPanelRef}
                  className="absolute right-2 top-full z-[1300] mt-1 w-[180px] rounded-lg border bg-white py-1.5 shadow-[0_8px_24px_0_rgba(13,13,13,0.16)]"
                  style={{ borderColor: "rgba(13,13,13,0.10)" }}
                >
                  {(["7d", "30d", "never"] as ExpiryOption[]).map((opt) => (
                    <CheckItem
                      key={opt}
                      label={EXPIRY_LABELS[opt]}
                      active={expiry === opt}
                      onClick={() => {
                        setExpiry(opt);
                        setExpiryOpen(false);
                        patch({ expiry: opt });
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
            <ToggleRow
              label="Allow collaborators to view recent visitors"
              checked={adv.recentVisitors}
              onChange={(v) => {
                setAdv((a) => ({ ...a, recentVisitors: v }));
                patch({ allow_recent_visitors: v });
              }}
            />
            <ToggleRow
              label="Allow viewers to download, print, save, and copy"
              checked={adv.viewersDownload}
              onChange={(v) => {
                setAdv((a) => ({ ...a, viewersDownload: v }));
                patch({ allow_viewer_download: v });
              }}
            />
            <ToggleRow
              label="Requesting edit access is allowed"
              checked={adv.requestEdit}
              onChange={(v) => {
                setAdv((a) => ({ ...a, requestEdit: v }));
                patch({ allow_request_edit: v });
              }}
            />
            <ToggleRow
              label="Allow adding and deleting sheets"
              checked={adv.addDeleteSheets}
              onChange={(v) => {
                setAdv((a) => ({ ...a, addDeleteSheets: v }));
                patch({ allow_add_delete_sheets: v });
              }}
            />
          </Card>

          {/* Transfer ownership — disabled (not implemented in rl_excel). */}
          <Card className="mt-3">
            <button
              type="button"
              disabled
              title="Transfer document ownership (not available)"
              className="flex w-full cursor-not-allowed items-center justify-between px-3 py-2.5 text-[13px] opacity-50"
            >
              <span className="flex items-center gap-2 text-[#1F69E0]">
                <svg viewBox="0 0 16 16" width={14} height={14} fill="none" stroke="currentColor" strokeWidth="1.4">
                  <path d="M3 8h8M8 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Transfer document ownership
              </span>
              <Chevron dir="right" />
            </button>
          </Card>
        </div>
      ) : (
        // ── Main view ───────────────────────────────────────────────────────
        // Grey backdrop + white cards. The card chrome is always present —
        // even when sharing is off (only the collaborator card is gated).
        <div className="p-3">
          <div className="mb-1.5 ml-1 text-[13px] font-semibold text-wps-text-primary">
            Collaboration
          </div>

          <Card>
            <Row label="View/Edit with Others" icon={<PeopleIcon />}>
              <Toggle
                checked={shareOn}
                onChange={(v) => {
                  setShareOn(v);
                  patch({ is_active: v });
                }}
              />
            </Row>

            {/* Permissions — disabled when sharing is off, but still shows the
                currently selected option. */}
            <div className="relative">
              <Row label="Permissions" icon={<LockIcon />} alignTop>
                <button
                  type="button"
                  ref={permBtnRef}
                  disabled={!shareOn}
                  onClick={() => shareOn && setPermOpen((o) => !o)}
                  className={`flex max-w-[200px] items-start gap-1 rounded-md bg-[#F2F3F5] px-2 py-1 text-right text-[13px] text-wps-text-secondary ${
                    shareOn ? "hover:bg-[#EAEBED] hover:text-wps-text-primary" : "cursor-default opacity-60"
                  }`}
                >
                  <span
                    className={`leading-tight ${
                      permWho === "specific" ? "whitespace-normal break-words" : "whitespace-nowrap"
                    }`}
                  >
                    {permLabel(permWho, permLevel)}
                  </span>
                  <span className="mt-[3px] shrink-0">
                    <Chevron dir={permOpen ? "up" : "down"} />
                  </span>
                </button>
                {shareOn && permOpen && (
                <div
                  ref={permPanelRef}
                  className="absolute right-2 top-full z-[1300] mt-1 w-[210px] rounded-lg border bg-white py-2 shadow-[0_8px_24px_0_rgba(13,13,13,0.16)]"
                  style={{ borderColor: "rgba(13,13,13,0.10)" }}
                >
                  <div className="px-3 pb-1 text-[13px] font-semibold text-wps-text-primary">
                    Who can open it
                  </div>
                  <CheckItem
                    label="Everyone"
                    active={permWho === "everyone"}
                    onClick={() => {
                      announceEveryone(permLevel);
                      setPermWho("everyone");
                      patch({ access_scope: "everyone" });
                    }}
                  />
                  <CheckItem
                    label="Specific People"
                    active={permWho === "specific"}
                    onClick={() => {
                      setPermWho("specific");
                      patch({ access_scope: "specific" });
                    }}
                  />
                  <div className="my-1 h-px" style={{ background: "rgba(13,13,13,0.08)" }} />
                  <div className="px-3 pb-1 text-[13px] font-semibold text-wps-text-primary">
                    Permissions
                  </div>
                  <CheckItem
                    label="Edit"
                    active={permLevel === "edit"}
                    onClick={() => {
                      setPermLevel("edit");
                      patch({ permission: "edit" });
                    }}
                  />
                  <CheckItem
                    label="View and Comment"
                    active={permLevel === "viewComment"}
                    onClick={() => {
                      setPermLevel("viewComment");
                      patch({ permission: "comment" });
                    }}
                  />
                  <CheckItem
                    label="View"
                    active={permLevel === "view"}
                    onClick={() => {
                      setPermLevel("view");
                      patch({ permission: "view" });
                    }}
                  />
                </div>
                )}
              </Row>
            </div>

            <button
              type="button"
              onClick={() => setView("advanced")}
              className="flex w-full items-center justify-between px-3 py-2.5 text-left hover:bg-gray-50"
            >
              <span className="flex items-center gap-2.5 text-[13px] text-wps-text-primary">
                <GearIcon />
                Advanced Settings
              </span>
              <Chevron dir="right" />
            </button>

            {/* Link + copy (disabled when sharing is off) */}
            <div className={`flex items-center gap-2 px-3 py-2.5 ${shareOn ? "" : "opacity-50"}`}>
              <LinkIcon />
              <span className="min-w-0 flex-1 truncate text-[13px] text-wps-text-secondary" title={sheetUrl}>
                {sheetUrl}
              </span>
              <button
                type="button"
                disabled={!shareOn}
                onClick={copyLink}
                className={`shrink-0 rounded-md bg-[#1F69E0] px-3 py-1 text-[12px] font-medium text-white ${
                  shareOn ? "hover:brightness-95" : "cursor-not-allowed"
                }`}
              >
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>

            {/* Social share — disabled / unselectable (not implemented in rl_excel). */}
            <div className="pointer-events-none flex select-none items-center gap-3 px-3 pb-3 pt-1 opacity-40">
              {SOCIALS.map((s) => (
                <span
                  key={s.label}
                  title={s.label}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold text-white"
                  style={{ background: s.color }}
                >
                  {s.short}
                </span>
              ))}
            </div>
          </Card>

          {/* Collaborators — only meaningful while sharing is on. */}
          {shareOn && (
            <Card className="mt-3">
              <div className="flex items-center justify-between px-3 py-2.5">
                <span className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-wps-avatar-purple text-[11px] font-semibold text-white">
                    {initialsOf(user?.name)}
                  </span>
                  <span className="text-[13px] text-wps-text-primary">
                    {user?.name ?? "You"}
                    <span className="text-wps-text-muted"> (You)</span>
                  </span>
                </span>
                <span className="text-[13px] text-wps-text-muted">Creator</span>
              </div>
              {/* Manage / Add collaborators — disabled: these flows (contacts
                  modal + Manage-collaborators side panel) are NOT implemented in
                  the rl_excel reference, so they render unselectable. */}
              <button
                type="button"
                disabled
                title="Not available"
                className="pointer-events-none flex w-full select-none items-center justify-between px-3 py-2.5 text-left text-[13px] font-medium text-[#1F69E0] opacity-40"
              >
                <span className="flex items-center gap-2"><PeopleIcon className="text-[#1F69E0]" /> Manage collaborators</span>
                <Chevron dir="right" />
              </button>
              <button
                type="button"
                disabled
                title="Not available"
                className="pointer-events-none flex w-full select-none items-center justify-between px-3 py-2.5 text-left text-[13px] font-medium text-[#1F69E0] opacity-40"
              >
                <span className="flex items-center gap-2"><AddPersonIcon /> Add collaborators</span>
                <Chevron dir="right" />
              </button>
            </Card>
          )}

          {/* Send — UI only, fully disabled / unselectable. */}
          <div className="mb-1.5 ml-1 mt-3 text-[13px] font-semibold text-wps-text-primary">Send</div>
          <Card>
            <div className="flex flex-wrap gap-2 p-2" aria-disabled>
              <div className="pointer-events-none flex w-[100px] select-none flex-col items-center gap-1.5 rounded p-2 text-wps-text-primary opacity-40">
                <DownloadDocIcon />
                <span className="text-[12px]">Download File</span>
                <span className="text-[11px] text-wps-text-muted">(.xlsx)</span>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
    </>
  );
}

// ── Sub-components ───────────────────────────────────────────────────────────

const SOCIALS = [
  { label: "WhatsApp", color: "#25D366", short: "W" },
  { label: "Email", color: "#EA6B3D", short: "@" },
  { label: "Gmail", color: "#EA4335", short: "M" },
  { label: "Messenger", color: "#0A7CFF", short: "f" },
  { label: "Telegram", color: "#2AABEE", short: "T" },
  { label: "More", color: "#7C5CFC", short: "•" },
];

// White rounded card on the grey backdrop (reference `.s7`). overflow-visible
// so the Permissions dropdown can escape the card bounds.
function Card({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={`rounded-lg border bg-white ${className}`}
      style={{ borderColor: "rgba(13,13,13,0.12)" }}
    >
      {children}
    </div>
  );
}

function Row({
  label,
  icon,
  info,
  alignTop,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  info?: boolean;
  alignTop?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`flex justify-between gap-3 px-3 py-2.5 ${alignTop ? "items-start" : "items-center"}`}
    >
      <span className="flex items-center gap-2.5 text-[13px] text-wps-text-primary">
        {icon}
        {label}
        {info && (
          <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-current text-[9px] text-wps-text-muted">
            ?
          </span>
        )}
      </span>
      {children}
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-3">
      <span className="text-[13px] text-wps-text-primary">{label}</span>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-[18px] w-[32px] shrink-0 rounded-full transition-colors ${
        checked ? "bg-[#1F69E0]" : "bg-[#c8c8c8]"
      }`}
    >
      <span
        className={`absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white transition-all ${
          checked ? "left-[16px]" : "left-[2px]"
        }`}
      />
    </button>
  );
}

function CheckItem({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] text-wps-text-primary hover:bg-gray-100"
    >
      <span className="flex w-3.5 shrink-0 justify-center text-[#1F69E0]">
        {active && (
          <svg viewBox="0 0 16 16" width={12} height={12} fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      {label}
    </button>
  );
}

function Chevron({ dir }: { dir: "up" | "down" | "right" }) {
  const rot = dir === "up" ? "rotate-180" : dir === "right" ? "-rotate-90" : "";
  return (
    <svg viewBox="0 0 16 16" width={11} height={11} fill="none" stroke="currentColor" strokeWidth="1.4" className={`text-wps-text-secondary ${rot}`}>
      <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PeopleIcon({ className = "text-wps-text-secondary" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="currentColor" strokeWidth="1.3" className={className}>
      <circle cx="6" cy="5.5" r="2.3" /><path d="M2 13c0-2.2 1.8-3.5 4-3.5s4 1.3 4 3.5" strokeLinecap="round" />
      <path d="M11 4.2a2.1 2.1 0 0 1 0 4.1M11.5 9.6c1.6.3 2.8 1.4 2.8 3.4" strokeLinecap="round" />
    </svg>
  );
}
function LockIcon() {
  return (
    <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="currentColor" strokeWidth="1.3" className="text-wps-text-secondary">
      <rect x="3.5" y="7" width="9" height="6" rx="1.2" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  );
}
function GearIcon() {
  return (
    <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="currentColor" strokeWidth="1.3" className="text-wps-text-secondary">
      <circle cx="8" cy="8" r="2" /><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4" strokeLinecap="round" />
    </svg>
  );
}
function LinkIcon() {
  return (
    <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="currentColor" strokeWidth="1.3" className="shrink-0 text-wps-text-secondary">
      <path d="M6.5 9.5l3-3M6 5l-2 2a2.5 2.5 0 0 0 3.5 3.5M10 11l2-2a2.5 2.5 0 0 0-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}
function AddPersonIcon() {
  return (
    <svg viewBox="0 0 16 16" width={15} height={15} fill="none" stroke="#1F69E0" strokeWidth="1.3">
      <circle cx="6" cy="5.5" r="2.3" /><path d="M2 13c0-2.2 1.8-3.5 4-3.5 1 0 1.9.3 2.6.8" strokeLinecap="round" /><path d="M12 8.5v4M10 10.5h4" strokeLinecap="round" />
    </svg>
  );
}
function DownloadDocIcon() {
  return (
    <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="currentColor" strokeWidth="1.4" className="text-wps-text-secondary">
      <path d="M6 2.5h8l4 4v15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1z" strokeLinejoin="round" />
      <path d="M14 2.5v4h4M12 10v6M9.5 13.5L12 16l2.5-2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default SharePopover;
