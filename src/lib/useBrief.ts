"use client";
import { useCallback, useEffect, useState } from "react";
import type { Brief } from "./brief";
import { loadBrief, saveBrief } from "./store";

export function useBrief(id: string) {
  const [brief, setBrief] = useState<Brief | null | undefined>(undefined);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setBrief(loadBrief(id)), [id]);
  const update = useCallback((fn: (b: Brief) => Brief) => {
    setBrief((b) => {
      if (!b) return b;
      const next = fn(b);
      saveBrief(next);
      return next;
    });
  }, []);
  return { brief, update };
}
