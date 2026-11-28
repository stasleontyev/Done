"use client";
import { useParams } from "next/navigation";
import { useState } from "react";
import { BookOpen, Blocks, Download, LayoutGrid, Plug, ShieldCheck, Users, Wrench } from "lucide-react";
import { Button, Card, GoogleFonts, Label, Wordmark, cx } from "@/components/ui";
import { AxesBars, BrandMark, paletteOf } from "@/components/brand/NarrativeVisual";
import { useBrief } from "@/lib/useBrief";
import { toBrandMd, toSkillMd } from "@/lib/brandmd";
import { toCSS, toDTCG } from "@/lib/tokens";
import type { Brief, Narrative } from "@/lib/brief";
import type { CheckResult } from "@/lib/check";

const NAV = [
  { key: "overview", label: "Overview", icon: LayoutGrid },
  { key: "assets", label: "Assets", icon: BookOpen },
  { key: "manager", label: "Brand manager", icon: ShieldCheck },
  { key: "tools", label: "Tools", icon: Wrench },
  { key: "integrations", label: "Integrations", icon: Plug },
  { key: "team", label: "Team", icon: Users },
] as const;
type Tab = (typeof NAV)[number]["key"];

export default function Cabinet() {
  const { id } = useParams<{ id: string }>();
  const { brief } = useBrief(id);
  const [tab, setTab] = useState<Tab>("overview");
  if (brief === undefined) return null;
  if (!brief) return <p className="p-10">Brand not found.</p>;
  const n = brief.narratives.find((x) => x.id === brief.selectedNarrativeId) ?? brief.narratives[0];

  return (
    <div className="flex-1 flex">
      <GoogleFonts families={[n.fonts.display, n.fonts.text]} />
      <aside className="w-[240px] shrink-0 border-r border-line p-5 hidden md:flex flex-col gap-1 sticky top-0 h-screen">
        <Wordmark className="mb-6 px-3" />
        <div className="flex items-center gap-3 px-3 mb-6">
          <BrandMark n={n} name={brief.name} size={32} />
          <span className="font-semibold truncate">{brief.name}</span>
        </div>
        {NAV.map((i) => (
          <button key={i.key} onClick={() => setTab(i.key)}
            className={cx("h-10 px-3 rounded-pill flex items-center gap-3 text-[15px] cursor-pointer", tab === i.key ? "bg-surface font-medium" : "text-muted hover:text-ink")}>
            <i.icon size={17} /> {i.label}
          </button>
        ))}
      </aside>
      <main className="flex-1 p-6 md:p-10 max-w-[1100px]">
        <div className="md:hidden flex gap-2 overflow-x-auto mb-6">
          {NAV.map((i) => <button key={i.key} onClick={() => setTab(i.key)} className={cx("h-9 px-4 rounded-pill text-[14px] shrink-0", tab === i.key ? "bg-ink text-white" : "bg-surface")}>{i.label}</button>)}
        </div>
        {tab === "overview" && <Overview b={brief} n={n} />}
        {tab === "assets" && <Assets b={brief} n={n} />}
        {tab === "manager" && <Manager b={brief} />}
        {tab === "tools" && <Tools b={brief} n={n} />}
        {tab === "integrations" && <Integrations b={brief} />}
        {tab === "team" && <Soon title="Team" text="Invite people, set roles. Coming after the hackathon." />}
      </main>
    </div>
  );
}

function H({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-8">
      <h1 className="display text-[48px]">{children}</h1>
      {sub && <p className="text-muted mt-2 text-[17px]">{sub}</p>}
    </div>
  );
}

function Overview({ b, n }: { b: Brief; n: Narrative }) {
  const c = paletteOf(n);
  const m = b.matrix!;
  return (
    <>
      <H sub={n.bigIdea}>{b.name}</H>
      <div className="rounded-card p-10" style={{ background: c.bg, color: c.text }}>
        <div className="text-[13px] uppercase tracking-[0.08em] opacity-60">Narrative · {n.title}</div>
        <div className="mt-4 text-[56px] leading-none tracking-tight" style={{ fontFamily: n.fonts.display, fontWeight: 800 }}>{n.tagline}</div>
        <div className="mt-6 flex gap-2">{n.palette.map((p) => <span key={p.hex} className="size-10 rounded-full border border-black/10" style={{ background: p.hex }} />)}</div>
      </div>
      <div className="mt-4 grid md:grid-cols-2 gap-4">
        <Card>
          <Label>Commitment matrix</Label>
          <div className="grid grid-cols-2 gap-3 text-[15px]">
            {([["Identity", m.identity], ["Purpose", m.purpose], ["Aims", m.aims], ["Onlyness", m.onlyness], ["Mores", m.mores], ["Values", m.values.join(" · ")]] as const).map(([k, v]) => (
              <div key={k} className="rounded-[20px] bg-white p-4"><div className="text-[12px] text-muted uppercase tracking-[0.08em]">{k}</div>{v}</div>
            ))}
          </div>
        </Card>
        <Card>
          <Label>Character</Label>
          <AxesBars axes={n.axes} />
          <Label><span className="block mt-8">Who it&apos;s for</span></Label>
          <div className="space-y-2">{b.personas.map((p) => <div key={p.name} className="rounded-[20px] bg-white p-4 text-[15px]"><b>{p.name}.</b> {p.pain}</div>)}</div>
        </Card>
      </div>
    </>
  );
}

const SECTIONS = ["Overview", "Purpose", "Voice & Tone", "Logo", "Color", "Typography", "Imagery", "Icons", "Motion", "Sound & Voice", "Components", "Positioning"] as const;

function Assets({ b, n }: { b: Brief; n: Narrative }) {
  const [s, setS] = useState<(typeof SECTIONS)[number]>("Voice & Tone");
  const c = paletteOf(n);
  const rules = b.rules.filter((r) => r.section === s);
  return (
    <>
      <H sub="Your guidebook. Every rule knows why it exists.">Assets</H>
      <div className="flex flex-wrap gap-2 mb-8">
        {SECTIONS.map((x) => <button key={x} onClick={() => setS(x)} className={cx("h-9 px-4 rounded-pill text-[14px] cursor-pointer", s === x ? "bg-ink text-white" : "bg-surface hover:bg-line")}>{x}</button>)}
      </div>
      {s === "Voice & Tone" && (
        <Card><Label>How we speak</Label><p className="text-[20px]">{n.howWeSpeak}</p></Card>
      )}
      {s === "Color" && (
        <div className="grid sm:grid-cols-4 gap-3">
          {n.palette.map((p) => (
            <div key={p.hex} className="rounded-[28px] overflow-hidden bg-surface">
              <div className="h-32" style={{ background: p.hex }} />
              <div className="p-4"><div className="font-semibold">{p.name}</div><div className="text-muted text-[14px]">{p.hex} · {p.role}</div></div>
            </div>
          ))}
        </div>
      )}
      {s === "Typography" && (
        <Card>
          <div style={{ fontFamily: n.fonts.display, fontWeight: 800 }} className="text-[64px] leading-none tracking-tight">{n.fonts.display}</div>
          <p style={{ fontFamily: n.fonts.text }} className="mt-4 text-[18px] max-w-[560px]">{n.story} — set in {n.fonts.text}.</p>
        </Card>
      )}
      {s === "Logo" && (
        <div className="grid sm:grid-cols-3 gap-3">
          {([["color", c.bg], ["white", c.accent], ["black", "#ffffff"]] as const).map(([tone, bg]) => (
            <div key={tone} className="rounded-[28px] h-56 flex items-center justify-center gap-4" style={{ background: bg }}>
              <BrandMark n={n} name={b.name} size={72} tone={tone} />
              <span style={{ fontFamily: n.fonts.display, fontWeight: 800, color: tone === "white" ? "#fff" : tone === "black" ? "#000" : c.text }} className="text-[36px] tracking-tight">{b.name}</span>
            </div>
          ))}
          {n.markIdea && <p className="sm:col-span-3 text-muted px-2">{n.markIdea}</p>}
        </div>
      )}
      {s === "Purpose" && (
        <Card><Label>Purpose</Label><p className="text-[28px] display">{b.matrix?.purpose}</p><Label><span className="block mt-6">Values</span></Label><p>{n.values.join(" · ")}</p></Card>
      )}
      {s === "Overview" && (
        <Card><Label>In one sentence</Label><p className="text-[24px]">{n.bigIdea}</p><p className="mt-4 text-muted">{b.input.describe}</p></Card>
      )}
      {s === "Components" && <Components n={n} />}
      {s === "Positioning" && (
        <div className="grid md:grid-cols-2 gap-4">
          <Card><Label>Character map</Label><AxesBars axes={n.axes} /></Card>
          <Card>
            <Label>Mindmap: how we got here</Label>
            <div className="flex flex-wrap gap-2">{b.keywords.map((k) => <span key={k} className="px-4 h-9 leading-9 rounded-pill bg-white text-[15px]">{k}</span>)}</div>
            <p className="mt-6 text-muted">→ {n.title}: {n.why}</p>
          </Card>
          <Card className="md:col-span-2">
            <Label>Personas</Label>
            <div className="grid sm:grid-cols-3 gap-3">
              {b.personas.map((p) => (
                <div key={p.name} className="rounded-[24px] bg-white p-5 text-[15px]">
                  <div className="font-semibold">{p.name}</div><div className="text-muted">{p.who}</div>
                  <div className="mt-3 italic">“{p.quote}”</div>
                  <div className="mt-3 text-muted text-[13px]">Loves: {p.brands.join(", ")}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
      {!["Voice & Tone", "Color", "Typography", "Logo", "Purpose", "Overview", "Components", "Positioning"].includes(s) && <Soon title={s} text="Generator in progress." />}
      {rules.length > 0 && (
        <div className="mt-4 space-y-2">
          {rules.map((r) => (
            <div key={r.id} className="rounded-[24px] border border-line p-5 text-[15px]">
              <div className="flex gap-2 text-[12px] text-muted uppercase tracking-[0.08em]"><span>{r.kind}</span><span>·</span><span>why: {r.matrixCell}</span></div>
              <div className="mt-1">{r.text}</div>
              {r.ok && <div className="mt-2 text-green-700">✓ {r.ok}</div>}
              {r.bad && <div className="text-red-600">✕ {r.bad}</div>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function Components({ n }: { n: Narrative }) {
  const c = paletteOf(n);
  const ui = { fontFamily: n.fonts.text };
  return (
    <div className="grid md:grid-cols-2 gap-4">
      {([["Light", c.bg, c.text, c.surface], ["Dark", c.text, c.bg, "rgba(255,255,255,.08)"]] as const).map(([label, bg, fg, sf]) => (
        <div key={label} className="rounded-card p-8 space-y-5" style={{ background: bg, color: fg, ...ui }}>
          <div className="text-[12px] uppercase tracking-[0.08em] opacity-60">{label}</div>
          <div className="flex flex-wrap gap-2">
            <button className="h-11 px-5 rounded-full font-semibold" style={{ background: c.accent, color: c.bg }}>Get started</button>
            <button className="h-11 px-5 rounded-full border" style={{ borderColor: fg }}>Learn more</button>
          </div>
          <input placeholder="you@company.com" className="w-full h-11 px-4 rounded-xl outline-none" style={{ background: sf, color: fg }} />
          <div className="flex gap-2">{n.values.slice(0, 3).map((v) => <span key={v} className="px-3 h-8 leading-8 rounded-full text-[13px]" style={{ background: sf }}>{v}</span>)}</div>
          <div className="rounded-2xl p-5" style={{ background: sf }}>
            <div style={{ fontFamily: n.fonts.display, fontWeight: 800 }} className="text-[22px]">{n.tagline}</div>
            <div className="opacity-70 text-[14px] mt-1">{n.bigIdea}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Manager({ b }: { b: Brief }) {
  const [content, setContent] = useState("Unleash your revolutionary brand with our game-changing platform! Background: #FF0000");
  const [res, setRes] = useState<CheckResult | null>(null);
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    const r = await fetch("/api/check", { method: "POST", body: JSON.stringify({ brief: b, content }) });
    setRes(await r.json());
    setBusy(false);
  }
  return (
    <>
      <H sub="Paste a post, a headline or a color. Get a verdict and a fixed version.">Brand manager</H>
      <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={6} className="w-full p-6 rounded-[28px] bg-surface outline-none text-[17px] resize-none" />
      <Button className="mt-3" onClick={run} disabled={busy}>{busy ? "Checking…" : "Check"}</Button>
      {res && (
        <div className="mt-6 space-y-3 rise">
          <Card className="flex items-center gap-6">
            <div className="display text-[64px]">{res.score}</div>
            <div className="text-[17px]">{res.summary}</div>
          </Card>
          {res.violations.map((v, i) => (
            <div key={i} className="rounded-[24px] border border-line p-5">
              <div className="text-[12px] text-muted uppercase tracking-[0.08em]">rule {v.ruleId} · matrix: {v.matrixCell}</div>
              <div className="mt-1">{v.message}</div>
            </div>
          ))}
          {res.fixed && <Card><Label>Fixed version</Label><p className="text-[17px]">{res.fixed}</p></Card>}
        </div>
      )}
    </>
  );
}

function Tools({ b, n }: { b: Brief; n: Narrative }) {
  const [open, setOpen] = useState<string | null>(null);
  const items = [
    ["Social post", "An agent writes it, the brand manager fixes it", true],
    ["Brand landing", "One page on your tokens and voice", false],
    ["Presentation", "Soon", false], ["Illustration", "Soon", false], ["Video", "Soon", false], ["Sound", "Soon", false],
  ] as const;
  if (open === "Social post") return <SocialPost b={b} n={n} onBack={() => setOpen(null)} />;
  return (
    <>
      <H sub="Create new assets from your brand. Every result passes the brand manager.">Tools</H>
      <div className="grid sm:grid-cols-3 gap-3">
        {items.map(([t, d, on]) => (
          <button key={t} disabled={!on} onClick={() => setOpen(t)} className={cx("text-left rounded-card p-8 min-h-[200px] flex flex-col", on ? "bg-surface hover:bg-line cursor-pointer" : "bg-surface/50 text-muted")}>
            <Blocks />
            <div className="display text-[24px] mt-auto">{t}</div>
            <div className="text-[14px] text-muted">{on ? d : "Soon"}</div>
          </button>
        ))}
      </div>
    </>
  );
}

function PostCard({ text, bg, fg, font, mark }: { text: string; bg: string; fg: string; font?: string; mark?: React.ReactNode }) {
  const first = text.split(/(?<=[.!?])\s/)[0].slice(0, 90);
  return (
    <div className="aspect-[1.91/1] rounded-[24px] p-6 flex flex-col justify-between" style={{ background: bg, color: fg }}>
      {mark ?? <span />}
      <div style={{ fontFamily: font, fontWeight: 800, lineHeight: 1.05 }} className="text-[26px] tracking-tight">{first}</div>
    </div>
  );
}

function SocialPost({ b, n, onBack }: { b: Brief; n: Narrative; onBack: () => void }) {
  const [topic, setTopic] = useState("We just opened our waitlist");
  const [res, setRes] = useState<{ draft: string; check: CheckResult } | null>(null);
  const [busy, setBusy] = useState(false);
  const c = paletteOf(n);
  async function run() {
    setBusy(true); setRes(null);
    const r = await fetch("/api/tools/post", { method: "POST", body: JSON.stringify({ brief: b, topic }) });
    setRes(await r.json()); setBusy(false);
  }
  const draftText = res?.draft.split("\n\nCard background:")[0] ?? "";
  const draftColor = res?.draft.match(/Card background:\s*(#[0-9a-fA-F]{3,6})/)?.[1] ?? "#FF3B30";
  const fixedText = (res?.check.fixed ?? draftText).split(/\n\s*Card background:/)[0];
  return (
    <>
      <button onClick={onBack} className="text-muted text-[15px] mb-4 cursor-pointer">← Tools</button>
      <H sub="A generic agent writes a LinkedIn post. The brand manager checks it against your rules and matrix, then fixes it.">Social post</H>
      <div className="flex gap-2">
        <input value={topic} onChange={(e) => setTopic(e.target.value)} className="flex-1 h-12 px-5 rounded-pill bg-surface outline-none" />
        <Button onClick={run} disabled={busy}>{busy ? "Writing and checking…" : "Let an agent write it"}</Button>
      </div>
      {res && (
        <div className="mt-8 grid md:grid-cols-2 gap-4 rise">
          <div className="rounded-card border border-line p-6">
            <Label>Agent draft · score {res.check.score}</Label>
            <PostCard text={draftText} bg={draftColor} fg="#fff" />
            <p className="mt-4 whitespace-pre-line text-[15px]">{draftText}</p>
          </div>
          <div className="rounded-card bg-surface p-6">
            <Label>Fixed by the brand manager</Label>
            <PostCard text={fixedText} bg={c.bg} fg={c.text} font={n.fonts.display} mark={<div className="flex items-center gap-2"><BrandMark n={n} name={b.name} size={28} /><span className="font-semibold">{b.name}</span></div>} />
            <p className="mt-4 whitespace-pre-line text-[15px]">{fixedText}</p>
          </div>
          <div className="md:col-span-2 space-y-2">
            {res.check.needsHuman && <div className="rounded-[24px] bg-lime p-5">Needs a human look: rules conflict or the call is close.</div>}
            {res.check.violations.map((v, i) => (
              <div key={i} className="rounded-[24px] border border-line p-5 flex gap-4">
                <span className={cx("mt-1 size-2.5 rounded-full shrink-0", v.severity === "error" ? "bg-red-500" : "bg-amber-400")} />
                <div>
                  <div className="text-[12px] text-muted uppercase tracking-[0.08em]">rule {v.ruleId} · protects {v.matrixCell}: {b.matrix?.[v.matrixCell as keyof NonNullable<Brief["matrix"]>]?.toString()}</div>
                  <div className="mt-1">{v.message}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function Integrations({ b }: { b: Brief }) {
  function download(name: string, text: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
    a.download = name;
    a.click();
  }
  return (
    <>
      <H sub="Give your brand to every agent and tool.">Integrations</H>
      <Card>
        <Label>MCP server</Label>
        <code className="block rounded-[20px] bg-white p-4 text-[14px] break-all">{`${typeof window !== "undefined" ? window.location.origin : ""}/api/mcp/${b.id}`}</code>
        <pre className="mt-3 rounded-[20px] bg-white p-4 text-[13px] overflow-x-auto">{`claude mcp add --transport http ${b.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")} ${typeof window !== "undefined" ? window.location.origin : ""}/api/mcp/${b.id}`}</pre>
        <p className="mt-3 text-muted text-[14px]">Tools: get_brand_context, get_guidelines, get_tokens, get_assets, check_asset.</p>
      </Card>
      <Card className="mt-4">
        <Label>Export</Label>
        <div className="flex flex-wrap gap-2">
          <Button variant="soft" onClick={() => download("brand.md", toBrandMd(b))}><Download size={16} /> brand.md</Button>
          <Button variant="soft" onClick={() => download("SKILL.md", toSkillMd(b, `${window.location.origin}/api/mcp/${b.id}`))}><Download size={16} /> SKILL.md</Button>
          <Button variant="soft" onClick={() => download("tokens.json", JSON.stringify(toDTCG(b), null, 2))}><Download size={16} /> DTCG tokens</Button>
          <Button variant="soft" onClick={() => download("brand.css", toCSS(b))}><Download size={16} /> CSS theme</Button>
        </div>
      </Card>
    </>
  );
}

function Soon({ title, text }: { title: string; text: string }) {
  return <Card className="text-center py-16"><div className="display text-[32px]">{title}</div><p className="text-muted mt-2">{text}</p></Card>;
}
