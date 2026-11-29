"use client";
import { useState } from "react";
import Link from "next/link";
import { assetCount, PLANS as TIERS } from "@/lib/tiers";

// Pricing for landing v5: three plans in one shared frame (Vercel plan grid). Prices from src/lib/tiers.ts,
// yearly is 20% off (finmodel).
const price = (id: string) => TIERS.find((t) => t.id === id)!.price;

const PLANS = [
  {
    id: "basic", name: "Basic", who: "You're launching and need a brand that works online.",
    items: ["Brand platform: mission, vision, values, positioning", `${assetCount("basic")} assets: logo, colour, type, voice, photo style`, "Social and web templates, design tokens", "MCP access for your AI tools, read only", "40 generations a month", "1 seat"],
  },
  {
    id: "extended", name: "Extended", who: "You also print: packaging, signage, merch.", tag: "Most founders",
    items: ["Everything in Basic", `${assetCount("extended")} assets, including mockups and print files`, "Manifesto, archetype, writing rules, illustrations", "Brand manager: 100 asset checks a month", "150 generations a month", "3 seats"],
  },
  {
    id: "full", name: "Full", who: "Your brand needs to be heard and to move.",
    items: ["Everything in Extended", `${assetCount("full")} assets, including sound and motion`, "Sound logo, UI sounds, brand voice", "Music and video", "300 generations and 300 checks a month", "10 seats"],
  },
];

export function Plans() {
  const [year, setYear] = useState(false);
  return (
    <div>
      <div className="inline-flex p-[3px] rounded-full bg-white shadow-[0_0_0_1px_#ebebeb] text-[14px] font-medium">
        {[["Monthly", false], ["Yearly · −20%", true]].map(([t, v]) => (
          <button key={String(v)} onClick={() => setYear(v as boolean)} className={`h-8 px-4 rounded-full cursor-pointer transition-colors ${year === v ? "bg-[#171717] text-white" : "text-[#4d4d4d] hover:text-[#171717]"}`}>{t as string}</button>
        ))}
      </div>
      <div className="mt-6 grid md:grid-cols-3 rounded-[2px] shadow-[0_0_0_1px_#e6e6e6]">
        {PLANS.map((p) => {
          const m = price(p.id);
          const shown = year ? Math.round(m * 0.8) : m;
          return (
            <div key={p.id} className={`p-7 sm:p-8 flex flex-col border-[#e6e6e6] border-b md:border-b-0 md:border-r last:border-0 ${p.tag ? "bg-white" : ""}`}>
              <div className="flex items-center justify-between">
                <span className="headline text-[24px] leading-[1.2] tracking-[-0.03em]">{p.name}</span>
                {p.tag && <span className="font-[family-name:var(--font-geist-mono),ui-monospace,monospace] text-[12px] text-[#8f8f8f]">{p.tag}</span>}
              </div>
              <p className="mt-2 text-[15px] leading-[1.5] text-[#4d4d4d] min-h-[45px]">{p.who}</p>
              <div className="mt-8 flex items-baseline gap-1.5">
                <span className="headline text-[52px] leading-none tracking-[-0.05em] tabular-nums">${shown}</span>
                <span className="text-[15px] text-[#8f8f8f]">/ month</span>
              </div>
              <div className="mt-2 text-[13px] text-[#8f8f8f]">{year ? `$${shown * 12} billed yearly` : "Billed monthly, cancel any time"}</div>
              <Link href="/create" className={`mt-7 h-10 rounded-full inline-flex items-center justify-center text-[15px] font-medium transition-colors ${p.tag ? "bg-[#171717] text-white hover:bg-black" : "bg-white text-[#171717] shadow-[0_0_0_1px_#ebebeb] hover:shadow-[0_0_0_1px_#c9c9c9]"}`}>Start free</Link>
              <ul className="mt-8 space-y-2.5 text-[14px] leading-[1.45] text-[#4d4d4d]">
                {p.items.map((x) => <li key={x} className="grid grid-cols-[18px_1fr]"><span className="text-[#a8a8a8]">–</span>{x}</li>)}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
