"use client";
import { useCallback, useEffect, useState } from "react";
import type { Brief } from "./brief";
import { fetchBrief, loadBrief, saveBrief } from "./store";

export function useBrief(id: string) {
  const [brief, setBrief] = useState<Brief | null | undefined>(undefined);
  useEffect(() => {
    const local = loadBrief(id);
    if (local) queueMicrotask(() => setBrief(local));
    else fetchBrief(id).then(setBrief).catch(() => setBrief(null)); // open by link on another device
  }, [id]);
  const update = useCallback((fn: (b: Brief) => Brief) => {
    setBrief((b) => {
      if (!b) return b;
      return saveBrief(fn(b)); // may come back with the asset library updated
    });
  }, []);
  return { brief, update };
}
