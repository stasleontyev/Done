"use client";
import { PersonaCard } from "@/components/brand/PersonaCard";
import { QualityCheck } from "@/components/brand/QualityCheck";
import type { Check } from "@/lib/validate";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Archive, BookOpen, Blocks, ChevronDown, LayoutGrid, Plug, Settings as Gear, ShieldCheck, Users, Wrench } from "lucide-react";
import { Button, GoogleFonts, Label, Wordmark, cx } from "@/components/ui";
import { AxesBars, BrandMark, paletteOf } from "@/components/brand/NarrativeVisual";
import { useBrief } from "@/lib/useBrief";
import type { Brief, Narrative } from "@/lib/brief";
import type { CheckResult } from "@/lib/check";
import { ExportButtons, H } from "@/components/cabinet/shared";
import { Assets, type AssetSection } from "@/components/cabinet/Assets";
import { Catalog, ExtraAsset } from "@/components/cabinet/Catalog";
import { GROUPS, catalogItem, planName, type Group } from "@/lib/tiers";
import { Manager } from "@/components/cabinet/Manager";
import { Integrations } from "@/components/cabinet/Integrations";
import { Team } from "@/components/cabinet/Team";
import { Settings } from "@/components/cabinet/Settings";
import { Storage } from "@/components/cabinet/Storage";

const NAV = [
  { key: "overview", label: "Overview", icon: LayoutGrid },
  { key: "assets", label: "Assets", icon: BookOpen },
  { key: "storage", label: "Storage", icon: Archive },
  { key: "manager", label: "Brand manager", icon: ShieldCheck },
  { key: "tools", label: "Tools", icon: Wrench },
  { key: "integrations", label: "Integrations", icon: Plug },
  { key: "team", label: "Team", icon: Users },
] as const;
type Tab = (typeof NAV)[number]["key"] | "settings";

export default function Cabinet() {
  const { id } = useParams<{ id: string }>();
  const { brief, update } = useBrief(id);
  const [tab, setTab] = useState<Tab>("overview");
  const [view, setView] = useState<{ g?: Group; s?: AssetSection; item?: string }>({});
  const router = useRouter();
  if (brief === undefined) return null;
  if (!brief) return <p className="p-10">Brand not found.</p>;
  const n = brief.narratives.find((x) => x.id === brief.selectedNarrativeId) ?? brief.narratives[0];
  const go = (t: Tab) => { setTab(t); window.scrollTo(0, 0); };
  const plan = brief.plan ?? "basic";
  const show = (v: typeof view) => { setView(v); window.scrollTo(0, 0); };
  const item = view.item ? catalogItem(view.item) : undefined;
  const subNav = [{ label: "All assets", v: {} as typeof view }, ...GROUPS.map((g) => ({ label: g, v: { g } }))];
  const subActive = (v: typeof view) => (v.g ?? "") === (view.g ?? item?.group ?? "") && (!!v.g || (!view.s && !view.item));

  return (
    <div className="flex-1 flex bg-canvas min-h-screen app-ui">
      <GoogleFonts families={[n.fonts.display, n.fonts.text]} />
      <aside className="w-[248px] shrink-0 p-4 hidden md:flex flex-col sticky top-0 h-screen overflow-y-auto">
        <Wordmark className="mb-6 px-3 pt-1" />
        <div className="flex items-center gap-3 px-3 py-2 mb-4 rounded-[16px] bg-white shadow-soft">
          <BrandMark n={n} name={brief.name} size={28} />
          <span className="font-semibold truncate text-[15px]">{brief.name}</span>
        </div>
        <nav className="flex flex-col gap-0.5">
          {NAV.map((i) => (
            <div key={i.key}>
              <button onClick={() => go(i.key)}
                className={cx("w-full h-10 px-3 rounded-[12px] flex items-center gap-3 text-[15px] cursor-pointer", tab === i.key ? "bg-white shadow-soft font-medium" : "text-muted hover:text-ink")}>
                <i.icon size={17} /> <span className="flex-1 text-left">{i.label}</span>
                {i.key === "assets" && <ChevronDown size={15} className={cx("transition", tab === "assets" ? "" : "-rotate-90")} />}
              </button>
              {i.key === "assets" && tab === "assets" && (
                <div className="ml-[22px] pl-3 border-l border-line my-1 flex flex-col">
                  {subNav.map((x) => (
                    <button key={x.label} onClick={() => show(x.v)}
                      className={cx("h-8 px-2 text-left text-[14px] rounded-[8px] cursor-pointer", subActive(x.v) ? "text-ink font-medium" : "text-muted hover:text-ink")}>{x.label}</button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
        <div className="mt-auto pt-4 border-t border-line">
          <button onClick={() => go("settings")} className={cx("w-full h-10 px-3 rounded-[12px] flex items-center gap-3 text-[15px] cursor-pointer", tab === "settings" ? "bg-white shadow-soft font-medium" : "text-muted hover:text-ink")}>
            <Gear size={17} /> Settings
          </button>
          <div className="mt-2 px-3 flex items-center gap-3 text-[14px]">
            <span className="size-7 rounded-full bg-ink text-white grid place-items-center text-[12px]">Y</span>
            <span className="flex-1 truncate">Your account</span>
            <span className="text-[12px] text-muted">{planName(plan)}</span>
          </div>
        </div>
      </aside>
      <main className="flex-1 min-w-0 p-6 md:p-10 max-w-[1100px]">
        <div className="md:hidden flex gap-2 overflow-x-auto mb-6">
          {[...NAV, { key: "settings" as const, label: "Settings" }].map((i) => <button key={i.key} onClick={() => go(i.key)} className={cx("h-9 px-4 rounded-pill text-[14px] shrink-0", tab === i.key ? "bg-ink text-white" : "bg-surface")}>{i.label}</button>)}
        </div>
        {tab === "assets" && (
          <div className="md:hidden flex gap-2 overflow-x-auto mb-6">
            {subNav.map((x) => <button key={x.label} onClick={() => show(x.v)} className={cx("h-8 px-3 rounded-pill text-[13px] shrink-0 border", subActive(x.v) ? "border-ink" : "border-line")}>{x.label}</button>)}
          </div>
        )}
        {tab === "overview" && <Overview b={brief} n={n} onJudged={(checks) => update((x) => ({ ...x, judged: { ...(x.judged ?? {}), [n.id]: checks } }))} />}
        {tab === "assets" && !view.s && !item && <Catalog b={brief} plan={plan} group={view.g}
          onOpen={(i) => show(i.kind === "section" ? { s: i.section as AssetSection, g: i.group } : { item: i.id, g: i.group })}
          onUpgrade={() => router.push(`/b/${brief.id}/paywall`)}
          onNotify={(itemId) => update((x) => ({ ...x, notify: [...new Set([...(x.notify ?? []), itemId])] }))} />}
        {tab === "assets" && item && <ExtraAsset key={item.id} b={brief} n={n} item={item} onLock={(key, locked) => update((x) => { const l = { ...(x.locks ?? {}) }; if (locked) l[key] = { by: "admin", at: new Date().toISOString() }; else delete l[key]; return { ...x, locks: l }; })} onBack={() => show({ g: item.group })}
          onSave={(v) => update((x) => ({ ...x, extras: { ...(x.extras ?? {}), [item.id]: v } }))} />}
        {tab === "assets" && view.s && <button onClick={() => show({ g: view.g })} className="mb-6 text-[14px] text-muted cursor-pointer hover:text-ink">← {view.g ?? "All assets"}</button>}
        {tab === "assets" && view.s && <Assets b={brief} n={n} section={view.s} onLock={(key, locked) => update((x) => { const l = { ...(x.locks ?? {}) }; if (locked) l[key] = { by: "admin", at: new Date().toISOString() }; else delete l[key]; return { ...x, locks: l }; })}
          onPatch={(p) => update((x) => ({ ...x, ...(p.rules ? { rules: p.rules } : {}), ...(p.matrix && x.matrix ? { matrix: { ...x.matrix, ...p.matrix } } : {}), narratives: x.narratives.map((y) => (y.id === n.id && p.narrative ? { ...y, ...p.narrative } : y)) }))}
          onPrompt={(sec, text) => update((x) => { const pr = { ...(x.prompts ?? {}) }; if (text) pr[sec] = text; else delete pr[sec]; return { ...x, prompts: pr }; })} />}
        {tab === "storage" && <Storage b={brief} />}
        {tab === "manager" && <Manager b={brief} />}
        {tab === "tools" && <Tools b={brief} n={n} />}
        {tab === "integrations" && <Integrations b={brief} />}
        {tab === "team" && <Team b={brief} />}
        {tab === "settings" && <Settings b={brief} />}
      </main>
    </div>
  );
}

function Overview({ b, n, onJudged }: { b: Brief; n: Narrative; onJudged: (c: Check[]) => void }) {
  const c = paletteOf(n);
  const m = b.matrix!;
  const people = b.personas.length ? b.personas : b.draft?.chosenAudiences ?? [];
  const recent = [...(b.library ?? [])].filter((r) => (r.url || (r.type === "logo" && r.data?.startsWith("<svg"))) && r.type !== "portrait").sort((x, y) => y.createdAt.localeCompare(x.createdAt)).slice(0, 4);
  return (
    <>
      <H sub={n.bigIdea}>{b.name}</H>
      <section className="mb-4 rounded-card bg-white shadow-soft p-8">
        <div className="flex items-end justify-between gap-6 flex-wrap">
          <div>
            <div className="font-semibold">Take your brand anywhere</div>
            <div className="text-[15px] text-muted mt-1">Full context for agents, tokens for code and design tools.</div>
          </div>
          <ExportButtons b={b} kinds={["brand.md", "SKILL.md", "tokens.json", "brand.css", "logo.svg"]} />
        </div>
      </section>

      <div className="rounded-card p-10" style={{ background: c.bg, color: c.text }}>
        <div className="text-[13px] uppercase tracking-[0.08em] opacity-60">Direction · {n.title}</div>
        <div className="mt-4 text-[56px] leading-none tracking-tight" style={{ fontFamily: n.fonts.display, fontWeight: 800 }}>{n.tagline}</div>
        <div className="mt-6 flex gap-2">{n.palette.map((p) => <span key={p.hex} className="size-10 rounded-full border border-black/10" style={{ background: p.hex }} />)}</div>
      </div>
      <div className="mt-4 space-y-3">
        <Fold title="Commitment matrix">
          <div className="grid sm:grid-cols-2 gap-3 text-[15px]">
            {([["Identity", m.identity], ["Purpose", m.purpose], ["Aims", m.aims], ["Onlyness", m.onlyness], ["Mores", m.mores], ["Values", m.values.join(" · ")]] as const).map(([k, v]) => (
              <div key={k} className="rounded-[20px] bg-canvas p-4"><div className="text-[12px] text-muted uppercase tracking-[0.08em]">{k}</div>{v}</div>
            ))}
          </div>
        </Fold>
        <Fold title="Moods and character">
          {b.input.moods.length > 0 && <div className="mb-5 flex flex-wrap gap-2">{b.input.moods.map((x) => <span key={x} className="h-8 px-3 leading-8 rounded-pill bg-canvas text-[14px]">{x}</span>)}</div>}
          <AxesBars axes={n.axes} />
        </Fold>
        <Fold title={`Who it's for · ${people.length}`}>
          <div className="grid md:grid-cols-3 gap-3">{people.map((p) => <div key={p.name} className="rounded-[20px] bg-canvas p-5"><PersonaCard p={p} compact /></div>)}</div>
        </Fold>
      </div>
      <QualityCheck b={b} n={n} onJudged={onJudged} className="mt-4" />
      {recent.length > 0 && (
        <section className="mt-4 rounded-card bg-white shadow-soft p-6">
          <div className="font-semibold mb-3">Last generated</div>
          <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
            {recent.map((r) => (
              <figure key={r.id} className="shrink-0 w-[220px] snap-start">
                {r.url
                  /* eslint-disable-next-line @next/next/no-img-element */
                  ? <img src={r.url} alt={r.name} className="w-[220px] h-[150px] object-cover rounded-[14px] bg-canvas" />
                  : <div className="w-[220px] h-[150px] rounded-[14px] bg-canvas grid place-items-center p-4 [&_svg]:max-h-[90px] [&_svg]:w-auto" dangerouslySetInnerHTML={{ __html: r.data?.startsWith("<svg") ? r.data : "" }} />}
                <figcaption className="mt-1.5 text-[12px] text-muted truncate">{r.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/** A collapsed plaque, like the asset cards: title row, content on click. */
function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-card bg-white shadow-soft">
      <summary className="list-none cursor-pointer px-7 h-16 flex items-center justify-between font-semibold">
        {title}<span className="text-muted text-[20px] transition group-open:rotate-45">+</span>
      </summary>
      <div className="px-7 pb-7">{children}</div>
    </details>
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
          <button key={t} disabled={!on} onClick={() => setOpen(t)} className={cx("text-left rounded-card p-8 min-h-[200px] flex flex-col", on ? "bg-white shadow-soft hover:shadow-lift transition cursor-pointer" : "bg-white/60 text-muted")}>
            <Blocks />
            <div className="headline text-[24px] mt-auto">{t}</div>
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
        <input value={topic} onChange={(e) => setTopic(e.target.value)} className="flex-1 h-12 px-5 rounded-pill bg-white shadow-soft outline-none" />
        <Button onClick={run} disabled={busy}>{busy ? "Writing and checking…" : "Let an agent write it"}</Button>
      </div>
      {res && (
        <div className="mt-8 grid md:grid-cols-2 gap-4 rise">
          <div className="rounded-card bg-white shadow-soft p-6">
            <Label>Agent draft · score {res.check.score}</Label>
            <PostCard text={draftText} bg={draftColor} fg="#fff" />
            <p className="mt-4 whitespace-pre-line text-[15px]">{draftText}</p>
          </div>
          <div className="rounded-card bg-white shadow-soft p-6">
            <Label>Fixed by the brand manager</Label>
            <PostCard text={fixedText} bg={c.bg} fg={c.text} font={n.fonts.display} mark={<div className="flex items-center gap-2"><BrandMark n={n} name={b.name} size={28} /><span className="font-semibold">{b.name}</span></div>} />
            <p className="mt-4 whitespace-pre-line text-[15px]">{fixedText}</p>
          </div>
          <div className="md:col-span-2 space-y-2">
            {res.check.needsHuman && <div className="rounded-[24px] bg-lime p-5">Needs a human look: rules conflict or the call is close.</div>}
            {res.check.violations.map((v, i) => (
              <div key={i} className="rounded-[24px] bg-white shadow-soft p-5 flex gap-4">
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

