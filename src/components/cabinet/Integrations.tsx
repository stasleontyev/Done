"use client";
import { useEffect, useState } from "react";
import { Check, Copy, X } from "lucide-react";
import { siClaude, siCursor, siFigma, siFramer, siGithub, siGoogledrive, siGoogleslides, siHubspot, siLinear, siMailchimp, siMiro, siNotion, siShopify, siSketch, siVercel, siWebflow, siWordpress, siZapier } from "simple-icons";
import { Button, cx } from "@/components/ui";
import type { Brief } from "@/lib/brief";
import { H } from "./shared";

type Icon = { path: string; hex: string } | { mono: string; hex: string };
type Tool = { id: string; name: string; icon: Icon; does: string; live?: boolean };

const si = (x: { path: string; hex: string }): Icon => ({ path: x.path, hex: `#${x.hex}` });

const GROUPS: { title: string; tools: Tool[] }[] = [
  { title: "Agents", tools: [
    { id: "claude", name: "Claude", icon: si(siClaude), does: "Writes and designs on-brand, checks itself before it ships", live: true },
    { id: "cursor", name: "Cursor", icon: si(siCursor), does: "Builds UI on your tokens and voice", live: true },
    { id: "chatgpt", name: "ChatGPT", icon: { mono: "G", hex: "#10A37F" }, does: "Your brand as context in every chat", live: true },
  ] },
  { title: "Design", tools: [
    { id: "figma", name: "Figma", icon: si(siFigma), does: "Variables, text styles and components as a library" },
    { id: "adobe", name: "Adobe Creative Cloud", icon: { mono: "A", hex: "#FA0F00" }, does: "Colors, type and logos in CC Libraries" },
    { id: "canva", name: "Canva", icon: { mono: "C", hex: "#00C4CC" }, does: "Brand Kit: logos, palette, fonts, templates" },
    { id: "framer", name: "Framer", icon: si(siFramer), does: "Site styles and components" },
    { id: "webflow", name: "Webflow", icon: si(siWebflow), does: "Variables and classes for your site" },
    { id: "sketch", name: "Sketch", icon: si(siSketch), does: "Shared library with color and text styles" },
  ] },
  { title: "Code", tools: [
    { id: "github", name: "GitHub", icon: si(siGithub), does: "Tokens as a PR, brand check on every pull request" },
    { id: "vercel", name: "Vercel", icon: si(siVercel), does: "Preview deployments checked against the brand" },
  ] },
  { title: "Docs and teamwork", tools: [
    { id: "notion", name: "Notion", icon: si(siNotion), does: "The guidebook as a living Notion page" },
    { id: "gslides", name: "Google Slides", icon: si(siGoogleslides), does: "On-brand theme and master slides" },
    { id: "gdrive", name: "Google Drive", icon: si(siGoogledrive), does: "Logo pack and guidelines PDF, always current" },
    { id: "miro", name: "Miro", icon: si(siMiro), does: "Moodboards and the matrix as a board" },
    { id: "slack", name: "Slack", icon: { mono: "S", hex: "#4A154B" }, does: "Ask the brand manager from any channel" },
    { id: "linear", name: "Linear", icon: si(siLinear), does: "Brand issues flagged as tickets" },
  ] },
  { title: "Marketing", tools: [
    { id: "hubspot", name: "HubSpot", icon: si(siHubspot), does: "Email and landing templates on your tokens" },
    { id: "mailchimp", name: "Mailchimp", icon: si(siMailchimp), does: "Email theme and copy checks" },
    { id: "shopify", name: "Shopify", icon: si(siShopify), does: "Store theme settings" },
    { id: "wordpress", name: "WordPress", icon: si(siWordpress), does: "Theme JSON with your styles" },
    { id: "zapier", name: "Zapier", icon: si(siZapier), does: "Run brand checks in any workflow" },
  ] },
];

function Logo({ icon, size = 28 }: { icon: Icon; size?: number }) {
  if ("path" in icon) return <svg width={size} height={size} viewBox="0 0 24 24" fill={icon.hex} aria-hidden><path d={icon.path} /></svg>;
  return <span className="rounded-[8px] grid place-items-center text-white font-bold" style={{ width: size, height: size, background: icon.hex, fontSize: size * 0.5 }}>{icon.mono}</span>;
}

const KEY = (id: string) => `done:integrations:${id}`;

export function Integrations({ b }: { b: Brief }) {
  const [connected, setConnected] = useState<string[]>([]);
  const [modal, setModal] = useState<Tool | null>(null);
  const [step, setStep] = useState<"confirm" | "connecting" | "done">("confirm");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem(KEY(b.id)) ?? "[]"); queueMicrotask(() => setConnected(v)); } catch { /* ignore */ }
  }, [b.id]);
  const save = (v: string[]) => { setConnected(v); try { localStorage.setItem(KEY(b.id), JSON.stringify(v)); } catch { /* ignore */ } };

  const mcpUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/api/mcp/${b.id}`;
  const slug = b.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "brand";

  function connect(t: Tool) { setModal(t); setStep("confirm"); setCopied(false); }
  function go() {
    setStep("connecting");
    setTimeout(() => { save([...new Set([...connected, modal!.id])]); setStep("done"); }, 1100);
  }

  return (
    <>
      <H sub="Put your brand where your team works. One click, and every tool uses the same colors, type, logo and voice.">Integrations</H>
      <div className="space-y-10">
        {GROUPS.map((g) => (
          <section key={g.title}>
            <div className="text-[13px] text-muted mb-3">{g.title}</div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {g.tools.map((t) => {
                const on = connected.includes(t.id);
                return (
                  <div key={t.id} className="rounded-[24px] bg-white shadow-soft p-5 flex flex-col">
                    <div className="flex items-center gap-3">
                      <Logo icon={t.icon} />
                      <div className="font-semibold">{t.name}</div>
                    </div>
                    <div className="text-[14px] text-muted mt-3 flex-1">{t.does}</div>
                    <button onClick={() => (on ? save(connected.filter((x) => x !== t.id)) : connect(t))}
                      className={cx("mt-5 h-10 self-start px-5 rounded-pill text-[14px] font-medium cursor-pointer transition", on ? "bg-surface text-ink" : "border border-line hover:border-ink")}>
                      {on ? <span className="inline-flex items-center gap-1.5"><Check size={14} /> Connected</span> : "Connect"}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 bg-black/20 grid place-items-center p-4" onClick={() => setModal(null)}>
          <div className="w-full max-w-[520px] bg-white rounded-[32px] p-8 rise" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3"><Logo icon={modal.icon} size={32} /><div className="headline text-[28px]">{modal.name}</div></div>
              <button onClick={() => setModal(null)} className="size-9 rounded-full bg-surface grid place-items-center cursor-pointer"><X size={16} /></button>
            </div>
            {modal.live ? (
              <>
                <p className="mt-5 text-[15px] text-muted">Add {b.name} as an MCP server. The agent gets your guidelines, tokens and the brand manager.</p>
                <pre className="mt-4 p-4 rounded-[16px] bg-surface text-[13px] whitespace-pre-wrap break-all">{modal.id === "claude" ? `claude mcp add --transport http ${slug} ${mcpUrl}` : mcpUrl}</pre>
                <div className="mt-6 flex gap-2">
                  <Button variant="soft" onClick={() => { navigator.clipboard?.writeText(modal.id === "claude" ? `claude mcp add --transport http ${slug} ${mcpUrl}` : mcpUrl).then(() => setCopied(true)).catch(() => {}); }}>
                    <Copy size={15} /> {copied ? "Copied" : "Copy"}
                  </Button>
                  <Button className="flex-1" onClick={() => { save([...new Set([...connected, modal.id])]); setModal(null); }}>Done</Button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-5 text-[15px] text-muted">{modal.does}. We&apos;ll keep it in sync whenever your brand changes.</p>
                <ul className="mt-4 space-y-2 text-[15px]">
                  <li className="flex gap-2"><Check size={16} className="mt-0.5" /> Colors and type as {modal.name} styles</li>
                  <li className="flex gap-2"><Check size={16} className="mt-0.5" /> Logo pack</li>
                  <li className="flex gap-2"><Check size={16} className="mt-0.5" /> Updates pushed automatically</li>
                </ul>
                <Button className="w-full mt-6" onClick={step === "done" ? () => setModal(null) : go} disabled={step === "connecting"}>
                  {step === "confirm" ? `Connect ${modal.name}` : step === "connecting" ? "Connecting…" : "Connected. Close"}
                </Button>
                <p className="mt-3 text-[12px] text-muted text-center">Hackathon build: the connection is simulated.</p>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
