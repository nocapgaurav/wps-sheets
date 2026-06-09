"use client";

import Modal from "../Modal/Modal";

export interface MergeConfirmDialogProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** WPS warning shown before a merge that discards data (Merge & Center /
 *  Merge by Row) when the selection has values in 2+ cells. Confirming keeps
 *  only the upper-left value and permanently discards the rest. */
export function MergeConfirmDialog({ open, onConfirm, onCancel }: MergeConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title="WPS Spreadsheets"
      width={420}
      footer={
        <>
          <button
            type="button"
            onClick={onCancel}
            className="h-8 rounded-sm border border-[#d2d0ce] bg-white px-4 text-[13px] text-[#201f1e] hover:bg-[#f3f2f1]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-8 rounded-sm border border-[#107c41] bg-[#107c41] px-4 text-[13px] font-medium text-white hover:bg-[#0e6b38]"
          >
            OK
          </button>
        </>
      }
    >
      <p className="text-[13px] leading-[20px] text-[#201f1e]">
        Merging cells only keeps the upper-left value and discards other values.
      </p>
    </Modal>
  );
}
