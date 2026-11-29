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

const BRAND_IS = ["a commitment.", "a promise.", "a belief.", "a voice.", "a point of view.", "software."];

/** Landing meaning block: "Brand is" + a slowly cycling word in the soft gradient. Same size as the section H2. */
export function BrandIs() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % BRAND_IS.length), 3200);
    return () => clearInterval(t);
  }, []);
  return (
    <h2 className="headline text-[40px] sm:text-[68px] leading-[1.03] tracking-[-0.04em] text-[#0a0a0a] text-center max-w-[1000px] mx-auto">
      Brand is<br />
      <span key={i} className="inline-block word-in"><span className="grad-soft">{BRAND_IS[i]}</span></span>
    </h2>
  );
}
