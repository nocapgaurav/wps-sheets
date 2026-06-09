"use client";

interface CommentComposerProps {
  onClose: () => void;
}

/** TODO: Full CommentComposer — placeholder for subsequent round. */
export function CommentComposer({ onClose }: CommentComposerProps) {
  return (
    <div className="w-[300px] rounded-md border border-wps-border bg-white p-3 shadow-wps-card">
      <div className="mb-2 text-xs font-medium text-wps-text-primary">Add Comment</div>
      <textarea
        className="w-full resize-none rounded border border-wps-border px-2 py-1.5 text-xs text-wps-text-primary focus:outline-none focus:border-wps-sheets-green"
        rows={4}
        placeholder="Add a comment..."
        aria-label="Comment text"
      />
      <div className="mt-2 flex justify-end gap-2">
        <button
          className="rounded px-3 py-1 text-xs text-wps-text-secondary hover:bg-gray-100"
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          className="rounded bg-wps-sheets-green px-3 py-1 text-xs text-white"
          onClick={onClose}
        >
          Comment
        </button>
      </div>
    </div>
  );
}
