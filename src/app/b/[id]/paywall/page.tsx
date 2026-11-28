"use client";
import { useParams } from "next/navigation";
import { Check } from "lucide-react";
import { LinkButton, Wordmark, cx } from "@/components/ui";

const TIERS = [
  { name: "Starter", price: "$29", note: "Solo founder", items: ["Full guidebook", "Exports: brand.md, tokens, SVG", "MCP for 1 agent", "50 generations / mo"] },
  { name: "Team", price: "$99", note: "Up to 10 people", items: ["Everything in Starter", "Brand manager checks", "MCP for your whole team", "500 generations / mo"], hot: true },
  { name: "Studio", price: "$299", note: "Agencies, many brands", items: ["Everything in Team", "Unlimited brands", "Human escalation queue", "Priority engine"] },
];

export default function Paywall() {
  const { id } = useParams<{ id: string }>();
  return (
    <main className="flex-1 pb-20 bg-canvas min-h-screen app-ui">
      <header className="mx-auto max-w-[1100px] px-6 h-20 flex items-center"><Wordmark /></header>
      <div className="mx-auto max-w-[1100px] px-6 text-center">
        <h1 className="headline text-[48px] sm:text-[56px] mt-6">Go Pro. <span className="soft">Make it yours.</span></h1>
        <p className="text-muted mt-3 text-[17px]">Unlock the guidebook, the brand manager and MCP for your agents.</p>
        <div className="mt-12 grid md:grid-cols-3 gap-4 text-left">
          {TIERS.map((t) => (
            <div key={t.name} className={cx("relative rounded-card p-8 flex flex-col bg-white", t.hot ? "shadow-lift" : "shadow-soft")}>
              {t.hot && <span className="absolute top-7 right-7 h-7 px-3 leading-7 rounded-pill bg-ink text-white text-[12px] font-medium">Popular</span>}
              <div className="text-[15px] text-muted">{t.note}</div>
              <div className="headline text-[32px] mt-1">{t.name}</div>
              <div className="headline text-[56px] mt-6">{t.price}<span className="text-[17px] opacity-50 font-normal tracking-normal"> /mo</span></div>
              <ul className="mt-6 space-y-2 text-[15px] flex-1">
                {t.items.map((i) => <li key={i} className="flex gap-2"><Check size={18} className="shrink-0" />{i}</li>)}
              </ul>
              <LinkButton href={`/b/${id}/app`} variant={t.hot ? "primary" : "soft"} className="mt-8">Continue</LinkButton>
            </div>
          ))}
        </div>
        <p className="mt-6 text-muted text-[14px]">Hackathon build: payment is skipped.</p>
      </div>
    </main>
  );
}
