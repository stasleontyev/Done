"use client";
import { useEffect, useState } from "react";
import { Chip } from "./Gallery";

const WORDS = ["a commitment.", "a belief.", "a voice.", "a promise.", "software."];

/** "Brand as [chip] / a commitment. [chip]": the second line cycles, the chips change with it. */
export function HeroTitle() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % WORDS.length), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <h1 className="headline text-[42px] sm:text-[92px] leading-[1.04]">
      Brand as <Chip i={i} /><br />
      <span key={i} className="soft inline-block rise">{WORDS[i]}</span> <Chip i={i + 3} />
    </h1>
  );
}
