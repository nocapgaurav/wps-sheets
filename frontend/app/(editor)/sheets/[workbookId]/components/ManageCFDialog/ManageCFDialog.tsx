"use client";

// Manage Conditional Formatting dialog — centered modal listing every rule on
// the sheet in priority order, with enable toggle, delete, reorder (▲/▼), a
// New Rule entry, and Clear All. Backed by the Phase-0 endpoints via the
// useConditionalFormatting hook family.

import {
  useClearCFRules,
  useConditionalFormatting,
  useDeleteCFRule,
  useReorderCFRules,
  useUpdateCFRule,
} from "@/sheets/hooks/useConditionalFormatting";
import type { ConditionalFormattingRule } from "@/sheets/conditionalFormatting/types";
import { describeRule, rulePreview } from "./ruleSummary";

interface ManageCFDialogProps {
  open: boolean;
  sheetId: number | null;
  onClose: () => void;
  onNewRule: () => void;
  onEditRule: (rule: ConditionalFormattingRule) => void;
}

function PreviewChip({ rule }: { rule: ConditionalFormattingRule }) {
  const p = rulePreview(rule);
  return (
    <span
      className="flex h-7 w-16 shrink-0 items-center justify-center rounded-[3px] border border-[#e5e6eb] text-[10px] font-semibold"
      style={{ background: p.bg, color: p.fc }}
    >
      {p.text}
    </span>
  );
}

function ManageCFRow({
  rule,
  isFirst,
  isLast,
  onMove,
  onEdit,
}: {
  rule: ConditionalFormattingRule;
  isFirst: boolean;
  isLast: boolean;
  onMove: (rule: ConditionalFormattingRule, dir: -1 | 1) => void;
  onEdit: (rule: ConditionalFormattingRule) => void;
}) {
  const { trigger: update } = useUpdateCFRule(rule.id);
  const { trigger: remove } = useDeleteCFRule(rule.id);

  return (
    <div className="flex items-center gap-2 border-b border-[#f0f0f0] px-3 py-2">
      <input
        type="checkbox"
        className="h-4 w-4 accent-[#2563eb]"
        checked={rule.enabled}
        title="Enabled"
        onChange={() => void update({ enabled: !rule.enabled })}
      />
      <PreviewChip rule={rule} />
      <div className="min-w-0 flex-1">
        <div className={`truncate text-[13px] ${rule.enabled ? "text-[#1f2329]" : "text-[#a0a4ab] line-through"}`}>
          {describeRule(rule)}
        </div>
        <div className="truncate text-[11px] text-[#646a73]">Applies to {rule.ranges}</div>
      </div>
      <div className="flex items-center gap-0.5">
        <button type="button" aria-label="Move up" disabled={isFirst} onClick={() => onMove(rule, -1)}
          className="flex h-7 w-7 items-center justify-center rounded text-[#646a73] hover:bg-[#f2f3f5] disabled:opacity-30">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 10l4-4 4 4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <button type="button" aria-label="Move down" disabled={isLast} onClick={() => onMove(rule, 1)}
          className="flex h-7 w-7 items-center justify-center rounded text-[#646a73] hover:bg-[#f2f3f5] disabled:opacity-30">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <button type="button" aria-label="Edit rule" onClick={() => onEdit(rule)}
          className="flex h-7 w-7 items-center justify-center rounded text-[#646a73] hover:bg-[#f2f3f5]">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M11 2.5l2.5 2.5L6 12.5 3 13l.5-3z" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <button type="button" aria-label="Delete rule" onClick={() => void remove()}
          className="flex h-7 w-7 items-center justify-center rounded text-[#646a73] hover:bg-[#fdecec] hover:text-[#d13438]">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 5l6 6M11 5l-6 6" strokeLinecap="round" /></svg>
        </button>
      </div>
    </div>
  );
}

export function ManageCFDialog({ open, sheetId, onClose, onNewRule, onEditRule }: ManageCFDialogProps) {
  const { rules } = useConditionalFormatting(open ? sheetId : null);
  const { trigger: reorder } = useReorderCFRules(sheetId);
  const { trigger: clearAll } = useClearCFRules(sheetId);

  if (!open) return null;

  const handleMove = (rule: ConditionalFormattingRule, dir: -1 | 1) => {
    const ids = rules.map((r) => r.id);
    const i = ids.indexOf(rule.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    void reorder({ rule_ids: ids });
  };

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/30" onMouseDown={onClose}>
      <div
        className="flex max-h-[80vh] w-[520px] flex-col rounded-lg bg-white shadow-[0_12px_48px_rgba(0,0,0,0.2)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#e5e6eb] px-4 py-3">
          <h2 className="text-[15px] font-semibold text-[#1f2329]">Manage Conditional Formatting</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-7 w-7 items-center justify-center rounded hover:bg-[#f2f3f5]">
            <svg viewBox="0 0 16 16" className="h-4 w-4 text-[#646a73]" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" /></svg>
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-2 px-4 py-2">
          <button type="button" onClick={onNewRule}
            className="flex items-center gap-1.5 rounded-md bg-[#2563eb] px-3 py-1.5 text-[13px] font-medium text-white hover:bg-[#1d4ed8]">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 3v10M3 8h10" strokeLinecap="round" /></svg>
            New Rule
          </button>
          {rules.length > 0 && (
            <button type="button" onClick={() => void clearAll()}
              className="rounded-md border border-[#dadce0] px-3 py-1.5 text-[13px] font-medium text-[#1f2329] hover:bg-[#f2f3f5]">
              Clear All
            </button>
          )}
        </div>

        {/* List */}
        <div className="min-h-[120px] flex-1 overflow-y-auto border-t border-[#f0f0f0]">
          {rules.length === 0 ? (
            <div className="flex h-32 items-center justify-center text-[13px] text-[#646a73]">
              No conditional formatting rules on this sheet.
            </div>
          ) : (
            rules.map((rule, i) => (
              <ManageCFRow
                key={rule.id}
                rule={rule}
                isFirst={i === 0}
                isLast={i === rules.length - 1}
                onMove={handleMove}
                onEdit={onEditRule}
              />
            ))
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-[#e5e6eb] px-4 py-3">
          <button type="button" onClick={onClose}
            className="h-9 rounded-md bg-[#2563eb] px-5 text-[14px] font-medium text-white hover:bg-[#1d4ed8]">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
