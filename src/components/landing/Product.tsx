"use client";
import { useState } from "react";
import Link from "next/link";
import { BrandMark, paletteOf } from "@/components/brand/NarrativeVisual";
import { mockNarratives } from "@/lib/mock";
import { assetCount } from "@/lib/tiers";

// Product pieces drawn from the real flow, used on the landing. Data is the Northwind demo brand.
const ns = mockNarratives("Northwind");

/** Step 1: one onboarding question, as the founder sees it. */
export function QuestionDemo() {
  return (
    <div className="rounded-[32px] bg-white p-7 sm:p-10 h-full flex flex-col">
      <div className="text-[14px] text-[#737373]">Question 3 of 10 · Audience</div>
      <div className="mt-5 headline text-[28px] sm:text-[34px]">Who do you serve first?</div>
      <div className="mt-6 rounded-[18px] bg-[#f3f3f3] px-5 py-4 text-[17px] leading-[1.5]">
        Freelancers who run a one-person company and dread the end of the month.
      </div>
      <div className="mt-4 flex flex-wrap gap-2 text-[14px]">
        {["Designers", "Developers", "Consultants", "Copywriters"].map((x, i) => (
          <span key={x} className={`h-9 px-4 leading-9 rounded-full ${i < 2 ? "bg-[#0a0a0a] text-white" : "bg-[#f3f3f3] text-[#404040]"}`}>{x}</span>
        ))}
      </div>
      <div className="mt-auto pt-8 flex justify-between items-center text-[14px] text-[#737373]">
        <span>Not sure? Pick a suggestion and edit it later.</span>
        <span className="h-11 px-5 leading-[44px] rounded-full bg-[#0a0a0a] text-white">Next</span>
      </div>
    </div>
  );
}

const MATRIX = [
  ["Identity", "Freelancers who run a one-person company"],
  ["Purpose", "Make money feel calm"],
  ["Aims", "Get paid on time, plan a year ahead"],
  ["Onlyness", "The only bank that plans with you, not for you"],
  ["Mores", "Taste is an advantage"],
  ["Values", "Clarity, warmth, honesty"],
];

/** Step 2: the Brand Commitment Matrix the founder approves. */
export function MatrixDemo() {
  return (
    <div className="rounded-[32px] bg-white p-3 sm:p-4 h-full">
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        {MATRIX.map(([k, v]) => (
          <div key={k} className="rounded-[20px] bg-[#f3f3f3] p-4 sm:p-6 min-h-[112px] sm:min-h-[140px] flex flex-col">
            <span className="text-[13px] text-[#737373]">{k}</span>
            <span className="mt-auto text-[15px] sm:text-[19px] leading-[1.3] tracking-[-0.01em]">{v}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 sm:mt-4 flex justify-between items-center px-2 sm:px-3 pb-1 text-[14px]">
        <span className="text-[#737373]">Edit any cell before anything is drawn</span>
        <span className="h-10 px-5 leading-10 rounded-full bg-[#0a0a0a] text-white">Approve</span>
      </div>
    </div>
  );
}

/** Step 3: three directions from one strategy. */
export function DirectionsRow() {
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3 h-full">
      {ns.map((n) => {
        const c = paletteOf(n);
        return (
          <div key={n.id} className="rounded-[24px] sm:rounded-[32px] p-4 sm:p-6 flex flex-col min-h-[260px] sm:min-h-[380px]" style={{ background: c.bg, color: c.text }}>
            <BrandMark n={n} name="Northwind" size={36} />
            <div className="mt-auto text-[12px] sm:text-[13px] opacity-60">{n.title}</div>
            <div className="mt-1 text-[17px] sm:text-[26px] leading-[1.05] tracking-[-0.02em]" style={{ fontFamily: `'${n.fonts.display}', sans-serif`, fontWeight: 600 }}>{n.tagline}</div>
            <div className="mt-4 flex gap-1">{n.palette.map((p) => <span key={p.hex} className="size-4 sm:size-5 rounded-full ring-1 ring-black/10" style={{ background: p.hex }} />)}</div>
          </div>
        );
      })}
    </div>
  );
}

const SECTIONS = ["Strategy", "Logo", "Colour", "Typography", "Voice", "Imagery", "Templates", "Sound"];

/** Step 4: the guidebook, colour page. */
export function GuideDemo() {
  const n = ns[0];
  const c = paletteOf(n);
  return (
    <div className="rounded-[32px] bg-white p-3 sm:p-4 flex gap-3 h-full">
      <div className="hidden sm:flex flex-col gap-0.5 w-[150px] shrink-0 pt-2 text-[14px]">
        <div className="flex items-center gap-2 px-3 pb-4"><BrandMark n={n} name="Northwind" size={22} /><span className="font-medium">Northwind</span></div>
        {SECTIONS.map((s) => <span key={s} className={`px-3 h-9 leading-9 rounded-full ${s === "Colour" ? "bg-[#f3f3f3] text-[#0a0a0a]" : "text-[#737373]"}`}>{s}</span>)}
      </div>
      <div className="flex-1 rounded-[22px] bg-[#f3f3f3] p-5 sm:p-7 flex flex-col">
        <div className="text-[13px] text-[#737373]">Colour · why it exists</div>
        <div className="mt-2 text-[16px] sm:text-[18px] leading-[1.45] max-w-[440px]">Dawn is the first light before a big day. It marks the one action on a screen, never decoration.</div>
        <div className="mt-6 grid grid-cols-4 gap-2 flex-1 min-h-[130px]">
          {n.palette.map((p) => (
            <div key={p.hex} className="rounded-[14px] p-3 flex flex-col justify-end text-[12px]" style={{ background: p.hex, color: p.hex === c.text || p.hex === c.accent ? "#fff" : "#0a0a0a" }}>
              <span className="font-medium">{p.name}</span><span className="opacity-70">{p.hex}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-1 p-1 rounded-full bg-white self-start text-[13px]">
          <span className="px-3 h-8 leading-8 rounded-full bg-[#0a0a0a] text-white">Asset</span>
          <span className="px-3 h-8 leading-8 text-[#737373]">Rationale</span>
          <span className="px-3 h-8 leading-8 text-[#737373]">Prompt</span>
          <span className="px-3 h-8 leading-8 text-[#737373]">Versions</span>
        </div>
      </div>
    </div>
  );
}

const PLANS = [
  {
    name: "Basic", price: 39, who: "You're launching and need a brand that works online.",
    items: ["Brand platform: mission, vision, values, positioning", `${assetCount("basic")} assets: logo, colour, type, voice, photo style`, "Social and web templates, design tokens", "MCP access for your AI tools, read only", "40 generations a month", "1 seat"],
  },
  {
    name: "Extended", price: 99, who: "You're also printing: packaging, signage, merch.", tag: "Most founders",
    items: ["Everything in Basic", `${assetCount("extended")} assets, including mockups and print files`, "Manifesto, archetype, writing rules, illustrations", "Brand manager: 100 asset checks a month", "150 generations a month", "3 seats"],
  },
  {
    name: "Full", price: 199, who: "Your brand needs to be heard and to move.",
    items: ["Everything in Extended", `${assetCount("full")} assets, including sound and motion`, "Sound logo, UI sounds, brand voice", "Music and video", "300 generations, 300 checks a month", "10 seats"],
  },
];

export function Pricing() {
  const [year, setYear] = useState(false);
  return (
    <div>
      <div className="flex justify-center">
        <div className="inline-flex p-1 rounded-full bg-white text-[15px]">
          <button onClick={() => setYear(false)} className={`h-10 px-5 rounded-full cursor-pointer ${!year ? "bg-[#0a0a0a] text-white" : "text-[#404040]"}`}>Monthly</button>
          <button onClick={() => setYear(true)} className={`h-10 px-5 rounded-full cursor-pointer ${year ? "bg-[#0a0a0a] text-white" : "text-[#404040]"}`}>Yearly, save 20%</button>
        </div>
      </div>
      <div className="mt-10 grid md:grid-cols-3 gap-4">
        {PLANS.map((p) => (
          <div key={p.name} className={`rounded-[32px] p-8 sm:p-10 flex flex-col ${p.tag ? "bg-[#0a0a0a] text-white" : "bg-white"}`}>
            <div className="flex items-center justify-between">
              <span className="text-[20px] font-medium">{p.name}</span>
              {p.tag && <span className="h-7 px-3 leading-7 rounded-full bg-white/15 text-[13px]">{p.tag}</span>}
            </div>
            <p className={`mt-2 text-[16px] leading-[1.45] ${p.tag ? "text-white/60" : "text-[#737373]"}`}>{p.who}</p>
            <div className="mt-8 flex items-baseline gap-1.5">
              <span className="headline text-[56px] leading-none">${year ? Math.round(p.price * 0.8) : p.price}</span>
              <span className={p.tag ? "text-white/60" : "text-[#737373]"}>/ month</span>
            </div>
            <div className={`mt-2 text-[14px] ${p.tag ? "text-white/50" : "text-[#a3a3a3]"}`}>{year ? `$${Math.round(p.price * 0.8 * 12)} billed yearly` : "Billed monthly, cancel any time"}</div>
            <Link href="/create" className={`mt-8 h-[54px] rounded-full inline-flex items-center justify-center text-[16px] font-medium ${p.tag ? "bg-white text-[#0a0a0a]" : "bg-[#0a0a0a] text-white"}`}>Start free</Link>
            <ul className={`mt-8 space-y-3 text-[15px] leading-[1.4] ${p.tag ? "text-white/80" : "text-[#404040]"}`}>
              {p.items.map((x) => <li key={x} className="flex gap-3"><span className={p.tag ? "text-white/40" : "text-[#a3a3a3]"}>✓</span>{x}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
