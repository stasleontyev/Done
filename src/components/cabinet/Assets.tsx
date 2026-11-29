"use client";
import { LockControl, isLocked, useRole } from "./Lock";
import { wire } from "@/lib/store";
import { useState, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { REGENERABLE, defaultPrompt, describeAsset, type Regenerable } from "@/lib/assetText";
import type { AssetPatch } from "@/lib/engine/assets";
import { cx } from "@/components/ui";
import { AxesBars, BrandMark, paletteOf } from "@/components/brand/NarrativeVisual";
import type { Brief, Narrative } from "@/lib/brief";
import { Chips, ExportButtons, H, type ExportKind } from "./shared";

export const ASSET_SECTIONS = [
  "Overview", "Purpose", "Voice & Tone", "Logo", "Color", "Typography", "Components", "Positioning", "Imagery", "Icons", "Motion", "Sound & Voice",
] as const;
export type AssetSection = (typeof ASSET_SECTIONS)[number];

const SOON: AssetSection[] = ["Icons", "Motion"];

type Item = { key: string; render: () => ReactNode };
type Spec = { sub: string; exports?: ExportKind[]; items: Item[] };

/* contrast (WCAG) */
function lum(hex: string) {
  const v = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

function Block({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cx("rounded-[28px] bg-white shadow-soft p-7", className)}>
      <div className="text-[13px] text-muted mb-4">{title}</div>
      {children}
    </section>
  );
}

function spec(section: AssetSection, b: Brief, n: Narrative): Spec {
  const c = paletteOf(n);
  const m = b.matrix!;
  const voiceRules = b.rules.filter((r) => r.section === "Voice & Tone");
  const banned = b.rules.find((r) => r.id === "voice-banned")?.text.replace(/^.*?:\s*/, "").split(/,\s*/).map((w) => w.replace(/\.$/, "")) ?? [];
  switch (section) {
    case "Overview":
      return { sub: "Who we are in one page.", exports: ["brand.md", "SKILL.md"], items: [
        { key: "Name", render: () => <Block title="Name"><div className="flex items-center gap-4"><BrandMark n={n} name={b.name} size={48} /><span className="headline text-[40px]">{b.name}</span></div>{n.markIdea && <p className="mt-4 text-muted">{n.markIdea}</p>}</Block> },
        { key: "One line", render: () => <Block title="In one line"><p className="text-[24px] leading-snug">{n.bigIdea}</p></Block> },
        { key: "What we do", render: () => <Block title="What we do"><p className="text-[17px]">{b.input.describe}</p></Block> },
        { key: "Who it's for", render: () => <Block title="Who it's for"><div className="grid sm:grid-cols-2 gap-3">{b.personas.map((p) => <div key={p.name} className="rounded-[20px] bg-surface p-4 text-[15px]"><b>{p.name}</b><div className="text-muted">{p.who}</div></div>)}</div></Block> },
      ] };
    case "Purpose":
      return { sub: "Why we exist and what we stand for. Every other rule points back here.", items: [
        { key: "Purpose", render: () => <Block title="Purpose"><p className="headline text-[32px]">{m.purpose}</p></Block> },
        { key: "Onlyness", render: () => <Block title="Onlyness"><p className="text-[20px] leading-snug">{m.onlyness}</p></Block> },
        { key: "Values", render: () => <Block title="Values"><div className="grid grid-cols-3 gap-3">{m.values.map((v) => <div key={v} className="rounded-[20px] bg-surface p-5 display text-[22px]">{v}</div>)}</div></Block> },
        { key: "Commitment matrix", render: () => (
          <Block title="Commitment matrix">
            <div className="grid grid-cols-2 gap-3 text-[15px]">
              {([["Identity", m.identity, "Purpose", m.purpose], ["Aims", m.aims, "Onlyness", m.onlyness], ["Mores", m.mores, "Values", m.values.join(" · ")]] as const).map(([a, av, bb, bv]) => (
                <div key={a} className="contents">
                  <div className="rounded-[18px] bg-surface p-4"><div className="text-[12px] text-muted">{a}</div>{av}</div>
                  <div className="rounded-[18px] bg-surface p-4"><div className="text-[12px] text-muted">{bb}</div>{bv}</div>
                </div>
              ))}
            </div>
          </Block>
        ) },
      ] };
    case "Voice & Tone":
      return { sub: "How we sound, and how that shifts by context.", exports: ["brand.md"], items: [
        { key: "Principles", render: () => <Block title="Principles"><p className="text-[22px] leading-snug">{n.howWeSpeak}</p></Block> },
        { key: "By context", render: () => (
          <Block title="Tone by context">
            <div className="grid sm:grid-cols-2 gap-3 text-[15px]">
              {[["Marketing", "Lead with the outcome. One idea per line."], ["Product", "Name the action. No jokes in error states."], ["Support", "Own the problem first, then the fix."], ["Leadership", "Numbers before adjectives."]].map(([k, v]) => (
                <div key={k} className="rounded-[18px] bg-surface p-4"><b>{k}</b><div className="text-muted mt-1">{v}</div></div>
              ))}
            </div>
          </Block>
        ) },
        { key: "Do & don't", render: () => (
          <Block title="Do and don't">
            <div className="space-y-3">{voiceRules.filter((r) => r.ok || r.bad).map((r) => (
              <div key={r.id} className="grid sm:grid-cols-2 gap-3 text-[15px]">
                <div className="rounded-[18px] bg-surface p-4"><div className="text-[12px] text-muted">Do</div>{r.ok}</div>
                <div className="rounded-[18px] border border-line p-4"><div className="text-[12px] text-muted">Don&apos;t</div><span className="line-through decoration-muted/50">{r.bad}</span></div>
              </div>
            ))}</div>
          </Block>
        ) },
        { key: "Words we avoid", render: () => <Block title="Words we avoid"><div className="flex flex-wrap gap-2">{banned.map((w) => <span key={w} className="px-3 h-8 leading-8 rounded-pill border border-line text-[14px] line-through text-muted">{w}</span>)}</div></Block> },
      ] };
    case "Logo":
      return { sub: "The mark, its variants and how not to use it.", exports: ["logo.svg"], items: [
        { key: "Primary", render: () => <Block title="Primary"><div className="rounded-[20px] h-56 flex items-center justify-center gap-4" style={{ background: c.bg }}><BrandMark n={n} name={b.name} size={80} /><span style={{ fontFamily: n.fonts.display, fontWeight: 800, color: c.text }} className="text-[44px] tracking-tight">{b.name}</span></div></Block> },
        { key: "Variants", render: () => (
          <Block title="Variants">
            <div className="grid sm:grid-cols-3 gap-3">
              {([["color", c.bg], ["white", c.accent], ["black", "#ffffff"]] as const).map(([tone, bg]) => (
                <div key={tone} className="rounded-[20px] h-40 grid place-items-center border border-line" style={{ background: bg }}><BrandMark n={n} name={b.name} size={64} tone={tone} /></div>
              ))}
            </div>
          </Block>
        ) },
        { key: "Clear space", render: () => <Block title="Clear space and minimum size"><div className="flex items-center gap-10"><div className="p-10 border border-dashed border-muted/40 rounded-[12px]"><BrandMark n={n} name={b.name} size={56} /></div><p className="text-[15px] text-muted">Keep clear space equal to the mark height on every side. Minimum size 24 px on screen, 8 mm in print.</p></div></Block> },
        { key: "Do & don't", render: () => (
          <Block title="Don't">
            <div className="grid grid-cols-3 gap-3 text-[13px] text-muted text-center">
              {[["Stretch it", "scaleX(1.5)"], ["Rotate it", "rotate(-18deg)"], ["Recolor it", "hue-rotate(140deg)"]].map(([t, tf]) => (
                <div key={t}><div className="rounded-[20px] h-32 grid place-items-center bg-surface"><div style={{ transform: tf.startsWith("scale") || tf.startsWith("rotate") ? tf : undefined, filter: tf.startsWith("hue") ? tf : undefined }}><BrandMark n={n} name={b.name} size={48} /></div></div><div className="mt-2">✕ {t}</div></div>
              ))}
            </div>
          </Block>
        ) },
      ] };
    case "Color":
      return { sub: "Palette, roles and contrast. Agents get these as tokens.", exports: ["tokens.json", "brand.css"], items: [
        { key: "Palette", render: () => (
          <Block title="Palette">
            <div className="grid sm:grid-cols-4 gap-3">
              {n.palette.map((p) => (
                <div key={p.hex} className="rounded-[20px] overflow-hidden border border-line"><div className="h-32" style={{ background: p.hex }} /><div className="p-4"><div className="font-semibold">{p.name}</div><div className="text-muted text-[13px]">{p.hex} · {p.role}</div></div></div>
              ))}
            </div>
          </Block>
        ) },
        { key: "Contrast", render: () => (
          <Block title="Contrast (WCAG)">
            <div className="space-y-2">
              {[[c.text, c.bg], [c.bg, c.accent], [c.text, c.surface], [c.accent, c.bg]].map(([fg, bg], i) => {
                const r = contrast(fg, bg);
                return (
                  <div key={i} className="flex items-center gap-4">
                    <div className="w-40 h-11 rounded-[12px] grid place-items-center font-semibold" style={{ background: bg, color: fg }}>Aa</div>
                    <div className="text-[15px] w-16">{r.toFixed(1)}:1</div>
                    <div className={cx("text-[13px]", r >= 4.5 ? "text-ink" : "text-muted")}>{r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "AA large text only" : "Decorative only"}</div>
                  </div>
                );
              })}
            </div>
          </Block>
        ) },
      ] };
    case "Typography":
      return { sub: "A display face for voice, a text face for reading.", exports: ["tokens.json", "brand.css"], items: [
        { key: "Pair", render: () => <Block title="Type pair"><div style={{ fontFamily: n.fonts.display, fontWeight: 800 }} className="text-[64px] leading-none tracking-tight">{n.fonts.display}</div><p style={{ fontFamily: n.fonts.text }} className="mt-4 text-[18px] max-w-[560px]">{n.fonts.text}. {n.story}</p></Block> },
        { key: "Scale", render: () => (
          <Block title="Scale">
            <div className="space-y-3">
              {[["Display", 64, n.fonts.display, 800], ["Heading", 40, n.fonts.display, 800], ["Title", 24, n.fonts.display, 700], ["Body", 17, n.fonts.text, 400], ["Caption", 13, n.fonts.text, 400]].map(([k, sz, f, w]) => (
                <div key={k as string} className="flex items-baseline gap-6 border-b border-line pb-3">
                  <div className="w-24 text-[13px] text-muted shrink-0">{k} · {sz}</div>
                  <div className="truncate" style={{ fontFamily: f as string, fontWeight: w as number, fontSize: sz as number, lineHeight: 1.1 }}>{n.tagline}</div>
                </div>
              ))}
            </div>
          </Block>
        ) },
      ] };
    case "Components":
      return { sub: "UI building blocks on your tokens, light and dark.", exports: ["brand.css", "tokens.json"], items: (["Button", "Input", "Chip", "Card", "Toggle", "Navigation"] as const).map((k) => ({ key: k, render: () => <ComponentDemo kind={k} n={n} name={b.name} /> })) };
    case "Positioning":
      return { sub: "Where you sit, who you stand next to, and how we got here.", items: [
        { key: "Character map", render: () => <Block title="Character map"><AxesBars axes={n.axes} /></Block> },
        { key: "Kindred brands", render: () => <Block title="Kindred brands">{b.draft?.chosenReferences.length ? <div className="grid sm:grid-cols-2 gap-3">{b.draft.chosenReferences.map((r) => <div key={r.name} className="rounded-[18px] bg-surface p-4 text-[15px]"><b>{r.name}</b><div className="text-muted">{r.take}</div></div>)}</div> : <p className="text-muted">None chosen.</p>}</Block> },
        { key: "Mindmap", render: () => <Block title="Mindmap"><div className="flex flex-wrap gap-2">{b.keywords.map((k) => <span key={k} className="px-4 h-9 leading-9 rounded-pill bg-surface text-[15px]">{k}</span>)}</div><p className="mt-5 text-muted">→ {n.title}: {n.why}</p></Block> },
        { key: "Personas", render: () => <Block title="Personas"><div className="grid sm:grid-cols-2 gap-3">{b.personas.map((p) => <div key={p.name} className="rounded-[18px] bg-surface p-4 text-[15px]"><b>{p.name}</b><div className="text-muted">{p.who}</div>{p.quote && <div className="italic mt-2">“{p.quote}”</div>}</div>)}</div></Block> },
      ] };
    case "Imagery":
      return { sub: "The photographic mood. The reference for every photo and generated image.", items: [
        { key: "Mood photo", render: () => (
          <Block title="Mood photo">
            {n.photo && (n.photo.startsWith("https://") || n.photo.startsWith("data:image/"))
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={n.photo} alt="Brand mood" className="w-full max-w-[560px] aspect-square object-cover rounded-[20px]" />
              : <div className="max-w-[560px] aspect-square rounded-[20px] grid place-items-center text-white/90 text-[14px]" style={{ background: `linear-gradient(200deg, ${c.surface}, ${c.accent} 70%, ${c.text})` }}>Not generated yet. Press Regenerate.</div>}
          </Block>
        ) },
        { key: "Direction", render: () => <Block title="Direction"><p className="text-[19px] leading-snug">{n.howWeLook}</p><p className="mt-3 text-muted">Feeling: {n.emotion}</p></Block> },
      ] };
    case "Sound & Voice": {
      const sounds = n.sounds ?? [];
      const logos = sounds.filter((x) => x.kind === "logo");
      const ui = sounds.filter((x) => x.kind === "ui");
      const voice = sounds.filter((x) => x.kind === "voice");
      const empty = (what: string) => (
        <div className="rounded-[20px] p-10 text-center text-white/90 text-[14px]" style={{ background: `linear-gradient(200deg, ${c.surface}, ${c.accent} 70%, ${c.text})` }}>{what} not generated yet. Press Regenerate.</div>
      );
      return { sub: "How the brand sounds without words: a sound logo and the sounds of the interface.", items: [
        { key: "Sound logo", render: () => (
          <Block title="Sound logo · about 4 seconds">
            {logos.length ? <div className="grid sm:grid-cols-3 gap-3">{logos.map((x) => <SoundCard key={x.id} name={x.name} url={x.url} accent={c.accent} />)}</div> : empty("Sound logo")}
          </Block>
        ) },
        { key: "Brand voice", render: () => (
          <Block title="Brand voice · reads your tagline and big idea">
            {voice.length ? <div className="grid sm:grid-cols-3 gap-3">{voice.map((x) => <SoundCard key={x.id} name={x.name} url={x.url} accent={c.accent} />)}</div> : empty("Brand voice")}
          </Block>
        ) },
        { key: "UI sounds", render: () => (
          <Block title="UI sounds">
            {ui.length ? <div className="grid sm:grid-cols-3 gap-3">{ui.map((x) => <SoundCard key={x.id} name={x.name} url={x.url} accent={c.accent} />)}</div> : empty("UI sounds")}
          </Block>
        ) },
        { key: "Use", render: () => <Block title="How to use"><p className="text-[17px] leading-relaxed max-w-[680px]">Play the sound logo at the start or end of videos, podcasts and launches, never under speech. Keep UI sounds quiet and rare: one per meaningful action, never on scroll or hover. Feeling to protect: {n.emotion}.</p></Block> },
      ] };
    }
    default:
      return { sub: "", items: [] };
  }
}

type Mode = "asset" | "about" | "prompt";

export function Assets({ b, n, section, onPatch, onPrompt, onLock }: { b: Brief; n: Narrative; section: AssetSection; onPatch?: (p: AssetPatch) => void; onPrompt?: (section: string, text: string) => void; onLock?: (key: string, locked: boolean) => void }) {
  const [role] = useRole(b);
  const blocked = isLocked(b, `section:${section}`) && role !== "admin";
  const s = spec(section, b, n);
  const [focus, setFocus] = useState("All");
  const [mode, setMode] = useState<Mode>("asset");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const canRegen = (REGENERABLE as readonly string[]).includes(section);
  const prompt = b.prompts?.[section] ?? defaultPrompt(section, b, n);
  async function regen() {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/asset", { method: "POST", body: JSON.stringify({ brief: wire(b), narrativeId: n.id, section: section as Regenerable, prompt }) });
      const j = (await r.json()) as AssetPatch & { error?: string };
      if (!r.ok || j.error) throw new Error(j.error ?? "failed");
      if (!j.narrative && !j.matrix && !j.rules) setErr("Regeneration needs the live engine. It works on the deployed app.");
      else { onPatch?.(j); setMode("asset"); }
    } catch (e) { setErr(`Couldn't regenerate: ${e instanceof Error ? e.message : e}`); }
    setBusy(false);
  }
  const keys = ["All", ...s.items.map((i) => i.key)];
  const shown = focus === "All" ? s.items : s.items.filter((i) => i.key === focus);
  if (SOON.includes(section)) {
    return (
      <>
        <H sub="This generator is next in line. You'll be able to create it in Tools.">{section}</H>
        <div className="rounded-[28px] border border-dashed border-line p-16 text-center text-muted">Not generated yet</div>
      </>
    );
  }
  return (
    <div key={section}>
      <H sub={s.sub} right={s.exports && <ExportButtons b={b} kinds={s.exports} />}>{section}</H>
      <div className="mb-6 flex flex-wrap items-center gap-3 justify-between">
        <div className="inline-flex p-1 rounded-pill bg-white shadow-soft">
          {([["asset", "Asset"], ["about", "Description"], ["prompt", "Prompt"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setMode(k)} className={cx("h-9 px-4 rounded-pill text-[14px] cursor-pointer transition", mode === k ? "bg-ink text-white" : "text-muted hover:text-ink")}>{l}</button>
          ))}
        </div>
        {canRegen && (
          <span className="inline-flex items-center gap-3 flex-wrap">
            {onLock && <LockControl b={b} assetKey={`section:${section}`} onLock={onLock} />}
            <button onClick={regen} disabled={busy || blocked} className="h-10 px-4 rounded-pill bg-white shadow-soft text-[14px] inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed">
              <RefreshCw size={14} className={busy ? "animate-spin" : ""} /> {busy ? "Regenerating…" : "Regenerate"}
            </button>
          </span>
        )}
      </div>
      {err && <p className="mb-4 text-[14px] text-muted">{err}</p>}
      {mode === "asset" && (
        <>
          <div className="mb-6"><Chips items={keys} value={keys.includes(focus) ? focus : "All"} onChange={setFocus} /></div>
          <div className="space-y-4">{shown.map((i) => <div key={i.key} className="rise">{i.render()}</div>)}</div>
        </>
      )}
      {mode === "about" && (
        <section className="rise rounded-[28px] bg-white shadow-soft p-7">
          <div className="text-[13px] text-muted mb-3">What this is and why it looks like this</div>
          <p className="text-[19px] leading-relaxed max-w-[720px]">{describeAsset(section, b, n)}</p>
        </section>
      )}
      {mode === "prompt" && (
        <section className="rise rounded-[28px] bg-white shadow-soft p-7">
          {canRegen ? (
            <>
              <div className="flex items-baseline justify-between gap-3 mb-3">
                <span className="text-[13px] text-muted">The instruction we send to the model. Edit it, then regenerate.</span>
                {b.prompts?.[section] && <button onClick={() => onPrompt?.(section, "")} className="text-[13px] text-muted underline underline-offset-4 cursor-pointer">Reset</button>}
              </div>
              <textarea value={prompt} onChange={(e) => onPrompt?.(section, e.target.value)} rows={7}
                className="w-full rounded-[18px] bg-canvas ring-1 ring-black/5 p-4 text-[15px] leading-relaxed outline-none focus:ring-ink/30 resize-y font-mono" />
              <p className="mt-3 text-[13px] text-muted">We also pass your strategy (matrix, direction, values), so the prompt can stay short.</p>
              <button onClick={regen} disabled={busy || blocked} className="mt-5 h-11 px-6 rounded-pill bg-ink text-white text-[15px] inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer">
                <RefreshCw size={15} className={busy ? "animate-spin" : ""} /> {busy ? "Regenerating…" : "Regenerate with this prompt"}
              </button>
            </>
          ) : <p className="text-[16px] text-muted">This asset has no prompt of its own. It is built from {section === "Components" ? "Color and Typography" : "your approved strategy"}; regenerate those instead.</p>}
        </section>
      )}
    </div>
  );
}

function SoundCard({ name, url, accent }: { name: string; url: string; accent: string }) {
  return (
    <div className="rounded-[20px] bg-canvas p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2 text-[15px]"><span className="size-2.5 rounded-full" style={{ background: accent }} />{name}</div>
      <audio controls preload="none" src={url} className="w-full h-9" />
      {url.startsWith("https://") && <a href={url} download target="_blank" rel="noopener" className="text-[13px] text-muted underline underline-offset-4">Download MP3</a>}
    </div>
  );
}

function ComponentDemo({ kind, n, name }: { kind: string; n: Narrative; name: string }) {
  const c = paletteOf(n);
  const themes = [["Light", c.bg, c.text, c.surface], ["Dark", c.text, c.bg, "rgba(255,255,255,.1)"]] as const;
  return (
    <Block title={kind}>
      <div className="grid sm:grid-cols-2 gap-3">
        {themes.map(([label, bg, fg, sf]) => (
          <div key={label} className="rounded-[20px] p-6 min-h-[140px] flex flex-col gap-4 justify-center" style={{ background: bg, color: fg, fontFamily: n.fonts.text }}>
            <div className="text-[11px] opacity-50">{label}</div>
            {kind === "Button" && <div className="flex gap-2 flex-wrap"><button className="h-11 px-5 rounded-full font-semibold" style={{ background: c.accent, color: c.bg }}>Primary</button><button className="h-11 px-5 rounded-full border" style={{ borderColor: fg }}>Secondary</button><button className="h-11 px-3 underline underline-offset-4">Text</button></div>}
            {kind === "Input" && <div className="space-y-2"><div className="text-[13px] opacity-70">Email</div><input placeholder="you@company.com" className="w-full h-11 px-4 rounded-xl outline-none" style={{ background: sf, color: fg }} /></div>}
            {kind === "Chip" && <div className="flex gap-2 flex-wrap">{n.values.slice(0, 4).map((v, i) => <span key={v} className="px-3 h-8 leading-8 rounded-full text-[13px]" style={i === 0 ? { background: c.accent, color: c.bg } : { background: sf }}>{v}</span>)}</div>}
            {kind === "Card" && <div className="rounded-2xl p-5" style={{ background: sf }}><div style={{ fontFamily: n.fonts.display, fontWeight: 800 }} className="text-[20px]">{n.tagline}</div><div className="opacity-70 text-[14px] mt-1">{n.bigIdea}</div></div>}
            {kind === "Toggle" && <div className="flex items-center gap-6">{[true, false].map((on) => <span key={String(on)} className="w-12 h-7 rounded-full p-1 flex" style={{ background: on ? c.accent : sf, justifyContent: on ? "flex-end" : "flex-start" }}><span className="size-5 rounded-full" style={{ background: on ? c.bg : fg }} /></span>)}</div>}
            {kind === "Navigation" && <div className="flex items-center gap-5 text-[14px]"><BrandMark n={n} name={name} size={24} tone={label === "Dark" ? "white" : "color"} /><span>Product</span><span className="opacity-60">Pricing</span><span className="opacity-60">About</span></div>}
          </div>
        ))}
      </div>
    </Block>
  );
}
