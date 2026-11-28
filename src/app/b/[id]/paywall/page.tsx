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
    <main className="flex-1 pb-20">
      <header className="mx-auto max-w-[1100px] px-6 h-20 flex items-center"><Wordmark /></header>
      <div className="mx-auto max-w-[1100px] px-6 text-center">
        <h1 className="display text-[56px] mt-6">Make it yours</h1>
        <p className="text-muted mt-3 text-[17px]">Unlock the guidebook, the brand manager and MCP for your agents.</p>
        <div className="mt-12 grid md:grid-cols-3 gap-4 text-left">
          {TIERS.map((t) => (
            <div key={t.name} className={cx("rounded-card p-8 flex flex-col", t.hot ? "bg-ink text-white" : "bg-surface")}>
              <div className="text-[15px] opacity-60">{t.note}</div>
              <div className="display text-[32px] mt-1">{t.name}</div>
              <div className="display text-[56px] mt-6">{t.price}<span className="text-[17px] opacity-50 font-normal tracking-normal"> /mo</span></div>
              <ul className="mt-6 space-y-2 text-[15px] flex-1">
                {t.items.map((i) => <li key={i} className="flex gap-2"><Check size={18} className="shrink-0" />{i}</li>)}
              </ul>
              <LinkButton href={`/b/${id}/app`} variant={t.hot ? "soft" : "primary"} className="mt-8">Continue</LinkButton>
            </div>
          ))}
        </div>
        <p className="mt-6 text-muted text-[14px]">Hackathon build: payment is skipped.</p>
      </div>
    </main>
  );
}
