"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { Button, cx } from "@/components/ui";
import type { Brief } from "@/lib/brief";
import { Chips, ExportButtons, H } from "./shared";

const TABS = ["Profile", "Plan and billing", "Privacy", "Notifications"] as const;

function Row({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="py-5 flex items-center gap-6 justify-between flex-wrap">
      <div className="max-w-[460px]"><div className="font-medium">{title}</div>{sub && <div className="text-[14px] text-muted mt-0.5">{sub}</div>}</div>
      {children}
    </div>
  );
}

function Switch({ on: init = false }: { on?: boolean }) {
  const [on, setOn] = useState(init);
  return <button onClick={() => setOn(!on)} className={cx("w-11 h-6 rounded-full p-0.5 flex transition cursor-pointer", on ? "bg-ink justify-end" : "bg-line justify-start")}><span className="size-5 rounded-full bg-white" /></button>;
}

const input = "h-11 px-4 rounded-pill border border-line focus:border-ink outline-none w-[280px]";

export function Settings({ b }: { b: Brief }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Profile");
  const role = { founder: "Founder", designer: "Designer", marketer: "Product or marketing" }[b.input.role];
  return (
    <>
      <H sub="Your account, plan and data.">Settings</H>
      <Chips items={TABS} value={tab} onChange={setTab} />
      <div className="mt-6 rounded-[28px] bg-white shadow-soft px-7 divide-y divide-line">
        {tab === "Profile" && (
          <>
            <Row title="Name"><input className={input} placeholder="Your name" /></Row>
            <Row title="Email"><input className={input} placeholder="you@company.com" /></Row>
            <Row title="Role" sub="The brand manager explains things in your language."><span className="text-[15px]">{role}</span></Row>
            <Row title="Language"><select className="h-11 px-4 rounded-pill border border-line bg-white"><option>English</option><option>Deutsch</option><option>Русский</option></select></Row>
          </>
        )}
        {tab === "Plan and billing" && (
          <>
            <Row title="Current plan" sub="Team · up to 10 people · 500 generations a month"><Button variant="soft">Change plan</Button></Row>
            <Row title="Usage this month" sub="Generations used">
              <div className="w-[280px]"><div className="h-2 rounded-full bg-line"><div className="h-full w-[12%] rounded-full bg-ink" /></div><div className="text-[13px] text-muted mt-1">58 of 500</div></div>
            </Row>
            <Row title="Payment method" sub="No card on file"><Button variant="soft">Add card</Button></Row>
            <Row title="Invoices"><span className="text-[14px] text-muted">No invoices yet</span></Row>
          </>
        )}
        {tab === "Privacy" && (
          <>
            <Row title="Use my materials to improve Done" sub="Off by default. Your files are never shared with other brands."><Switch /></Row>
            <Row title="Brand link is private" sub="Only people on your team can open the guidebook."><Switch on /></Row>
            <Row title="MCP access" sub="Agents need the brand token to read your brand."><span className="inline-flex items-center gap-1.5 text-[14px]"><Check size={14} /> Token required</span></Row>
            <Row title="Export everything" sub="All assets and rules, in open formats."><ExportButtons b={b} kinds={["brand.md", "tokens.json", "brand.css"]} /></Row>
            <Row title="Delete brand" sub="Removes the brand, assets and checks. This can't be undone."><button className="h-10 px-5 rounded-pill border border-line text-[14px] hover:border-ink cursor-pointer">Delete {b.name}</button></Row>
          </>
        )}
        {tab === "Notifications" && (
          <>
            <Row title="Brand check failed" sub="When an agent or teammate ships something off-brand"><Switch on /></Row>
            <Row title="Needs a human" sub="When the brand manager isn't sure"><Switch on /></Row>
            <Row title="Weekly brand report"><Switch /></Row>
          </>
        )}
      </div>
    </>
  );
}
