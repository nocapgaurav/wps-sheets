"use client";

import { useCallback, useRef, useState } from "react";

export interface UndoEntry {
  do: () => Promise<void> | void;
  undo: () => Promise<void> | void;
}

interface UseUndoRedoReturn {
  push: (entry: UndoEntry) => void;
  undo: () => void;
  redo: () => void;
  clear: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

/**
 * Ref-backed undo/redo stacks.
 *
 * The stacks live in refs (not state) so `push`/`undo`/`redo` mutate them
 * SYNCHRONOUSLY — rapid Cmd+Z presses pop one entry each, deterministically,
 * with no batching surprises. State holds only `canUndo`/`canRedo` for UI.
 *
 * Critically, the side-effects (`entry.undo()` / `entry.do()`) run OUTSIDE any
 * React state updater. Calling them inside a `setState` reducer double-fires
 * under StrictMode's dev double-invocation (re-applying the same do/undo
 * twice), which corrupts the stacks and the document — the prior bug.
 */
export function useUndoRedo(maxSize = 100): UseUndoRedoReturn {
  const undoRef = useRef<UndoEntry[]>([]);
  const redoRef = useRef<UndoEntry[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const sync = useCallback(() => {
    setCanUndo(undoRef.current.length > 0);
    setCanRedo(redoRef.current.length > 0);
  }, []);

  const push = useCallback(
    (entry: UndoEntry) => {
      undoRef.current.push(entry);
      if (undoRef.current.length > maxSize) undoRef.current.shift();
      redoRef.current = [];
      sync();
    },
    [maxSize, sync],
  );

  const undo = useCallback(() => {
    const entry = undoRef.current.pop();
    if (!entry) return;
    redoRef.current.push(entry);
    sync();
    void Promise.resolve(entry.undo());
  }, [sync]);

  const redo = useCallback(() => {
    const entry = redoRef.current.pop();
    if (!entry) return;
    undoRef.current.push(entry);
    sync();
    void Promise.resolve(entry.do());
  }, [sync]);

  const clear = useCallback(() => {
    undoRef.current = [];
    redoRef.current = [];
    sync();
  }, [sync]);

  return { push, undo, redo, clear, canUndo, canRedo };
}
