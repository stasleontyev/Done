"use client";
import { useEffect, useState } from "react";

/** Cycles the last words of the hero headline. The first words stay fixed. */
export function Rotator({ words, interval = 2200 }: { words: string[]; interval?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % words.length), interval);
    return () => clearInterval(t);
  }, [words.length, interval]);
  return (
    <span className="soft inline-block" aria-live="polite">
      <span key={i} className="inline-block rise">{words[i]}</span>
    </span>
  );
}
