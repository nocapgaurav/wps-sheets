"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Tiny transient info-toast state. `show(msg)` displays the message and
 * auto-clears it after `durationMs`. Used by the comment Previous/Next
 * navigation ("no comments", "first/last comment").
 */
export function useInfoToast(durationMs = 2500) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (msg: string) => {
      setMessage(msg);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setMessage(null), durationMs);
    },
    [durationMs],
  );

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return { message, show };
}
