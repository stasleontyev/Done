"use client";
import { wire } from "@/lib/store";
import { Mic } from "@/components/Mic";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Check, FileUp, Pencil, Plus, RefreshCw } from "lucide-react";
import { Wordmark, cx } from "@/components/ui";
import type { Brief, Draft, Persona, Reference } from "@/lib/brief";
import { useBrief } from "@/lib/useBrief";
import { materialsFeedback } from "@/lib/materials";
import { PersonaCard } from "@/components/brand/PersonaCard";
import { SiteLogo, domainOf } from "@/components/brand/Logo";

/* ---------- steps ---------- */

const MOODS = [
  "Calm", "Warm", "Bold", "Playful", "Serious", "Premium", "Accessible", "Rebellious", "Technical", "Human",
  "Natural", "Urban", "Minimal", "Expressive", "Nostalgic", "Futuristic", "Honest", "Witty", "Elegant", "Raw",
  "Optimistic", "Quiet", "Energetic", "Crafted", "Precise", "Generous", "Mysterious", "Friendly", "Confident", "Curious",
];

type StepKey = "start" | "name" | "describe" | "mood" | "style" | "audience" | "references" | "values" | "onlyness" | "purpose" | "naming" | "materials";
const ALL_STEPS: { key: StepKey; label: string }[] = [
  { key: "start", label: "Start" },
  { key: "mood", label: "Mood" },
  { key: "audience", label: "Audience" },
  { key: "references", label: "Kindred brands" },
  { key: "values", label: "Values" },
  { key: "onlyness", label: "Onlyness" },
  { key: "purpose", label: "Purpose" },
  { key: "naming", label: "Name ideas" },
  { key: "materials", label: "Materials" },
  { key: "style", label: "Style references" },
];

async function step<T>(brief: Brief, kind: string, regenerate = false, seed?: string): Promise<T> {
  const r = await fetch("/api/step", { method: "POST", body: JSON.stringify({ brief: wire(brief), kind, regenerate, seed }) });
  if (!r.ok) throw new Error("step failed");
  return r.json();
}

/* ---------- page ---------- */

export default function Onboarding() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { brief, update } = useBrief(id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const steps = ALL_STEPS.filter((s) => s.key !== "naming" || brief?.input.needName);
  const saved = brief?.draft?.step as StepKey | undefined;
  const current: StepKey = saved && ALL_STEPS.some((x) => x.key === saved) ? saved : "start";
  const idx = Math.max(0, steps.findIndex((s) => s.key === current));

  const setDraft = useCallback((p: Partial<Draft> | ((d: Draft) => Partial<Draft>)) => update((b) => ({ ...b, draft: { ...b.draft!, ...(typeof p === "function" ? p(b.draft!) : p) } })), [update]);
  // Portraits arrive one by one; apply each to the latest state so they don't overwrite each other.
  const setPhoto = useCallback((name: string, url: string) => update((b) => {
    const put = (xs: Persona[]) => xs.map((a) => (a.name === name ? { ...a, photo: url } : a));
    return { ...b, draft: { ...b.draft!, audiences: put(b.draft!.audiences), chosenAudiences: put(b.draft!.chosenAudiences) } };
  }), [update]);
  const setInput = useCallback((p: Partial<Brief["input"]>) => update((b) => ({ ...b, input: { ...b.input, ...p }, name: p.name ?? b.name })), [update]);

  /** Fetch options for a step (and append or replace). */
  const load = useCallback(async (kind: string, regenerate = false) => {
    if (!brief) return;
    setLoading(true); setError(null);
    try {
      const r = await step<Partial<Draft>>(brief, kind, regenerate);
      if (kind === "references" && regenerate) {
        setDraft({ references: [...(brief.draft?.references ?? []), ...(r.references ?? [])] });
      } else setDraft(r);
    } catch { setError("The engine stumbled. Try again."); }
    setLoading(false);
  }, [brief, setDraft]);

  // Load options when entering a generated step for the first time.
  const d = brief?.draft;
  useEffect(() => {
    if (!d || loading) return;
    const need: Partial<Record<StepKey, [string, boolean]>> = {
      audience: ["audiences", !d.audiences.length], references: ["references", !d.references.length],
      values: ["values", !d.valueSets.length], onlyness: ["onlyness", !d.onlynessOptions.length],
      purpose: ["purpose", !d.purposeOptions.length], naming: ["names", !d.nameOptions.length],
    };
    const n = need[current];
    if (n?.[1] && !error) queueMicrotask(() => load(n[0]));
  }, [current, d, loading, load, error]);

  if (brief === undefined) return null;
  if (!brief || !d) return <p className="p-10">Brand not found.</p>;

  const go = (k: number) => { setError(null); setDraft({ step: steps[Math.min(Math.max(k, 0), steps.length - 1)].key }); window.scrollTo(0, 0); };
  const isLast = idx === steps.length - 1;
  const canNext = (() => {
    switch (current) {
      case "start": return (brief.input.needName || !!brief.input.name?.trim()) && brief.input.describe.trim().length > 10
        && (brief.input.source === "scratch" || (brief.input.source === "website" ? /\./.test(brief.input.website ?? "") : brief.input.files.length > 0));
      case "audience": return d.chosenAudiences.length > 0;
      case "values": return d.values.length === 3 && d.values.every((v) => v.trim());
      case "onlyness": return d.onlyness.trim().length > 10;
      case "purpose": return d.purpose.trim().length > 5;
      case "naming": return !!brief.name.trim() && brief.name !== "Untitled";
      default: return true;
    }
  })();

  function next() {
    if (isLast) { update((b) => ({ ...b, draft: { ...b.draft!, step: "done" } })); router.push(`/b/${id}/generate`); }
    else go(idx + 1);
  }

  return (
    <main className="flex-1 bg-canvas min-h-screen app-ui">
      <header className="h-16 px-5 sm:px-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <Wordmark />
        <div className="flex items-center gap-1 sm:gap-1.5" aria-label={`Step ${idx + 1} of ${steps.length}`}>
          {steps.map((s, i) => (
            <button key={s.key} onClick={() => i < idx && go(i)} title={s.label}
              className={cx("h-[3px] w-2.5 sm:w-7 rounded-full transition-colors", i <= idx ? "bg-ink" : "bg-ink/10", i < idx && "cursor-pointer")} />
          ))}
        </div>
        <div className="flex items-center justify-end gap-4 text-[13px] text-muted">
          {["mood", "style", "references", "materials"].includes(current) && <button onClick={next} className="hidden sm:inline hover:text-ink cursor-pointer">Skip question</button>}
          <span className="tabular-nums">{idx + 1} / {steps.length}</span>
        </div>
      </header>

      <div className="mx-auto max-w-[1160px] px-5 sm:px-6 grid lg:grid-cols-[minmax(0,1fr)_300px] gap-12 pt-8 sm:pt-12 pb-40">
        <section key={current} className="rise max-w-[680px]">
          {current === "start" && <StartStep b={brief} setInput={setInput} setDraft={setDraft} />}
          {current === "mood" && <MoodStep b={brief} setInput={setInput} />}
          {current === "style" && <StyleStep b={brief} setInput={setInput} />}
          {current === "audience" && <AudienceStep b={brief} d={d} setDraft={setDraft} setPhoto={setPhoto} loading={loading} regen={() => load("audiences", true)} />}
          {current === "references" && <ReferencesStep b={brief} d={d} setDraft={setDraft} setInput={setInput} loading={loading} more={() => load("references", true)} />}
          {current === "values" && <ValuesStep d={d} setDraft={setDraft} loading={loading} regen={() => load("values", true)} />}
          {current === "onlyness" && (
            <PickText lead="Onlyness." title="What makes you the only one?" sub="Onlyness answers what your audience wants. Pick the closest and make it yours."
              options={d.onlynessOptions} value={d.onlyness} onChange={(v) => setDraft({ onlyness: v })} loading={loading} regen={() => load("onlyness", true)} />
          )}
          {current === "purpose" && (
            <PickText lead="Purpose." title="Why do you exist?" sub="Purpose answers who your audience is. Beyond money, in one sentence."
              options={d.purposeOptions} value={d.purpose} onChange={(v) => setDraft({ purpose: v })} loading={loading} regen={() => load("purpose", true)}
              words={d.purposeWords} />
          )}
          {current === "naming" && <NamingStep b={brief} d={d} setInput={setInput} loading={loading} regen={() => load("names", true)} />}
          {current === "materials" && <MaterialsStep b={brief} d={d} setInput={setInput} setDraft={setDraft} next={next} />}
          {error && <p className="mt-6 text-[15px] text-red-600">{error} <button className="underline cursor-pointer" onClick={() => setError(null)}>Retry</button></p>}
        </section>

        <aside className="hidden lg:block">
          <div className="sticky top-24"><Understood b={brief} /></div>
        </aside>
      </div>

      <footer className="fixed bottom-0 inset-x-0 pointer-events-none">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-6 pb-[max(16px,env(safe-area-inset-bottom))] sm:pb-8 pt-3 sm:pt-10 flex items-center gap-3 bg-canvas border-t border-line sm:border-0 sm:bg-transparent sm:bg-gradient-to-t sm:from-canvas sm:via-canvas/90 sm:to-transparent pointer-events-auto sm:pointer-events-none">
          <button onClick={() => go(idx - 1)} disabled={idx === 0} className="pointer-events-auto h-12 px-5 rounded-pill bg-white shadow-soft flex items-center gap-2 text-[15px] text-ink disabled:hidden sm:disabled:flex sm:disabled:opacity-0 cursor-pointer">
            <ArrowLeft size={16} /> Back
          </button>
          <div className="hidden sm:block flex-1" />
          {["mood", "style", "references", "materials"].includes(current) && <button onClick={next} className="sm:hidden pointer-events-auto h-12 px-3 text-[15px] text-muted cursor-pointer">Skip</button>}
          <button onClick={next} disabled={!canNext || loading}
            className="pointer-events-auto flex-1 sm:flex-none h-12 px-8 rounded-pill bg-ink text-white text-[15px] font-medium disabled:opacity-25 cursor-pointer transition active:scale-[.98] shadow-lift">
            {isLast ? "Build my strategy" : "Continue"}
          </button>
        </div>
      </footer>
    </main>
  );
}

/* ---------- building blocks ---------- */

function Title({ children, lead, sub, eyebrow }: { children: ReactNode; lead?: string; sub?: string; eyebrow?: string }) {
  return (
    <div className="mb-10">
      {eyebrow && <div className="mb-4 text-[13px] text-muted">{eyebrow}</div>}
      <h1 className="headline text-[34px] sm:text-[48px]">{lead && <>{lead} </>}<span className={lead ? "soft" : ""}>{children}</span></h1>
      {sub && <p className="mt-5 text-[16px] leading-relaxed text-muted max-w-[540px]">{sub}</p>}
    </div>
  );
}

const field = "w-full bg-white rounded-[20px] shadow-soft px-5 py-4 outline-none transition focus:shadow-[0_0_0_1.5px_var(--ink),0_8px_24px_rgba(0,0,0,.06)] placeholder:text-soft";

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={cx("h-10 px-4 rounded-pill text-[15px] border transition cursor-pointer", on ? "border-ink bg-ink text-white shadow-soft" : "border-transparent bg-white text-ink shadow-soft hover:shadow-lift")}>
      {children}
    </button>
  );
}

function Thinking({ label }: { label: string }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-muted text-[15px]"><span className="size-2 rounded-full bg-ink pulse-dot" /> {label}</div>
      {[0, 1, 2].map((i) => <div key={i} className="h-24 rounded-[28px] bg-white shadow-soft animate-pulse" style={{ animationDelay: `${i * 150}ms` }} />)}
    </div>
  );
}

function Regen({ onClick, loading, children = "Show other options" }: { onClick: () => void; loading: boolean; children?: ReactNode }) {
  return (
    <button onClick={onClick} disabled={loading} className="mt-6 inline-flex items-center gap-2 text-[15px] text-muted hover:text-ink disabled:opacity-40 cursor-pointer">
      <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> {children}
    </button>
  );
}

function SelectCard({ on, onClick, children, className }: { on: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <div role="button" tabIndex={0} onClick={onClick} onKeyDown={(e) => e.key === "Enter" && onClick()}
      className={cx("relative text-left rounded-[28px] bg-white p-6 transition cursor-pointer shadow-soft", on ? "shadow-[0_0_0_1.5px_var(--ink),0_8px_24px_rgba(0,0,0,.06)]" : "hover:shadow-lift", className)}>
      <span className={cx("absolute top-5 right-5 size-5 rounded-full border grid place-items-center transition", on ? "bg-ink border-ink text-white" : "border-line")}>
        {on && <Check size={12} />}
      </span>
      {children}
    </div>
  );
}

/* ---------- steps ---------- */

type SetInput = (p: Partial<Brief["input"]>) => void;
type SetDraft = (p: Partial<Draft> | ((d: Draft) => Partial<Draft>)) => void;

function StartStep({ b, setInput, setDraft }: { b: Brief; setInput: SetInput; setDraft: SetDraft }) {
  const src = b.input.source;
  const opts = [
    { k: "scratch", t: "From scratch", d: "You have an idea, maybe not even a name. Tell us what you do and we'll build the brand with you, step by step." },
    { k: "website", t: "From website", d: "You already have a site. We read your logo, colors, fonts and copy, then decide with you what stays and what changes." },
    { k: "materials", t: "From materials", d: "You have decks, guidelines or logos. Drop them in and we'll say what we keep and what we leave." },
  ] as const;
  const cur = opts.find((o) => o.k === src)!;
  function add(files: File[]) {
    const all = [...b.input.files, ...files.map((f) => ({ name: f.name, size: f.size }))];
    setInput({ files: all });
    setDraft({ materialsFeedback: materialsFeedback(all) });
  }
  return (
    <>
      <Title lead="Let’s build your brand.">Where do we start?</Title>
      <div className="inline-flex w-full sm:w-auto p-1 rounded-pill bg-white shadow-soft">
        {opts.map((o) => (
          <button key={o.k} type="button" onClick={() => setInput({ source: o.k })}
            className={cx("flex-1 sm:flex-none h-10 px-3 sm:px-5 rounded-pill text-[14px] sm:text-[15px] whitespace-nowrap cursor-pointer transition", src === o.k ? "bg-ink text-white" : "text-muted hover:text-ink")}>
            {o.t}
          </button>
        ))}
      </div>
      <p key={src} className="rise mt-4 text-[15px] leading-relaxed text-muted max-w-[540px]">{cur.d}</p>

      <div className="mt-10 grid gap-7">
        {src === "website" && (
          <Field label="Website">
            <input autoFocus value={b.input.website ?? ""} onChange={(e) => setInput({ website: e.target.value })} placeholder="yourcompany.com" className={cx(field, "text-[17px]")} />
            <div className="mt-3 flex gap-2 flex-wrap">
              <Toggle on={!b.input.keepAssets} onClick={() => setInput({ keepAssets: false })}>Open to a rebrand</Toggle>
              <Toggle on={b.input.keepAssets} onClick={() => setInput({ keepAssets: true })}>Keep my logo and colors</Toggle>
            </div>
          </Field>
        )}
        {src === "materials" && (
          <Field label="Your materials">
            <label className="block rounded-[20px] bg-white shadow-soft border border-dashed border-line p-6 text-center cursor-pointer hover:border-ink/30 transition">
              <FileUp className="mx-auto text-muted" size={20} />
              <div className="mt-2 text-[15px]">Drop files or click to add</div>
              <div className="text-[13px] text-muted">Decks, PDFs, logos, images</div>
              <input type="file" multiple className="hidden" onChange={(e) => add(Array.from(e.target.files ?? []))} />
            </label>
            {b.draft!.materialsFeedback.length > 0 && (
              <div className="mt-3 divide-y divide-line">
                {b.draft!.materialsFeedback.map((m) => <div key={m.file} className="py-2.5 flex justify-between gap-4 text-[14px]"><span className="truncate">{m.file}</span><span className="text-muted text-right">{m.take}</span></div>)}
              </div>
            )}
          </Field>
        )}
        <Field label="Company name">
          <input value={b.input.needName ? "" : b.input.name ?? ""} disabled={b.input.needName}
            onChange={(e) => setInput({ name: e.target.value })} placeholder={b.input.needName ? "We'll suggest names later" : "Company name"} className={cx(field, "text-[17px] disabled:opacity-50")} />
          <div className="mt-3"><Toggle on={b.input.needName} onClick={() => setInput({ needName: !b.input.needName, name: "" })}>I don&apos;t have a name yet</Toggle></div>
        </Field>
        <Field label="What do you do?" hint="A sentence or two: what you make, for whom, what changes for them.">
          <textarea value={b.input.describe} onChange={(e) => setInput({ describe: e.target.value })} rows={3}
            placeholder="We bake sourdough for offices in Berlin and deliver it before 9am…" className={cx(field, "text-[17px] resize-none leading-relaxed")} />
          <div className="mt-2"><Mic label="Say it instead" onText={(t) => setInput({ describe: [b.input.describe, t].filter(Boolean).join(" ") })} /></div>
        </Field>
        {src !== "website" && (
          <Field label="Website" hint="Optional">
            <input value={b.input.website ?? ""} onChange={(e) => setInput({ website: e.target.value })} placeholder="yourcompany.com" className={cx(field, "text-[17px]")} />
          </Field>
        )}
        <Field label="You are">
          <div className="flex gap-2 flex-wrap">
            {([["founder", "Founder"], ["designer", "Designer"], ["marketer", "Product or marketing"]] as const).map(([k, l]) => (
              <Toggle key={k} on={b.input.role === k} onClick={() => setInput({ role: k })}>{l}</Toggle>
            ))}
          </div>
        </Field>
      </div>
    </>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-2 text-[15px]">{label}{hint && <span className="text-muted"> · {hint}</span>}</div>
      {children}
    </div>
  );
}

function MoodStep({ b, setInput }: { b: Brief; setInput: SetInput }) {
  const sel = b.input.moods;
  const toggle = (m: string) => setInput({ moods: sel.includes(m) ? sel.filter((x) => x !== m) : sel.length >= 5 ? sel : [...sel, m] });
  return (
    <>
      <Title sub="Pick up to five words for how it should feel. Skip if you'd rather let us propose." lead="Now the feeling.">What&apos;s the mood?</Title>
      <div className="flex flex-wrap gap-2">
        {MOODS.map((m) => <Toggle key={m} on={sel.includes(m)} onClick={() => toggle(m)}>{m}</Toggle>)}
      </div>
      <p className="mt-6 text-[14px] text-muted">{sel.length}/5 selected</p>
    </>
  );
}

type StyleRef = Brief["input"]["styleRefs"][number];

const KINDS = [
  { k: "logo", label: "Logo", hint: "Marks and wordmarks. Your logo candidates are drawn from these picks." },
  { k: "identity", label: "Identity", hint: "Brand systems in use: stationery, posters, guidelines. They set the feel of your mockups." },
  { k: "website", label: "Website", hint: "Real sites from Refero. They shape your website and app mockups." },
  { k: "offline", label: "Non-digital", hint: "Your brand in the physical world: billboards, posters, signage, bags, t-shirts, merch, packaging. They shape your in-the-world mockups." },
] as const;
type Kind = (typeof KINDS)[number]["k"];

function StyleStep({ b, setInput }: { b: Brief; setInput: SetInput }) {
  const [kind, setKind] = useState<Kind>("logo");
  const [refs, setRefs] = useState<Partial<Record<Kind, StyleRef[]>>>({});
  const [busySet, setBusySet] = useState<Partial<Record<Kind, boolean>>>({});
  const [refining, setRefining] = useState<Partial<Record<Kind, boolean>>>({});
  const busy = busySet[kind] ? kind : null;
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const liked = b.input.styleRefs ?? [];
  const kindOf = (x: StyleRef) => x.kind ?? "identity";
  const isLiked = (x: StyleRef) => liked.some((l) => l.url === x.url);
  const toggle = (x: StyleRef) => setInput({ styleRefs: isLiked(x) ? liked.filter((l) => l.url !== x.url) : [...liked, { ...x, kind }] });
  const cacheKey = (k: Kind) => `done:refs:${b.id}:${k}`;

  // Two stages: raw tiles from the libraries (seconds), then the art-director filter refines them in the background.
  const load = async (k: Kind, query?: string, more = false) => {
    setBusySet((s) => ({ ...s, [k]: true })); setErr("");
    const post = (body: object) => fetch("/api/style-refs", { method: "POST", body: JSON.stringify({ brief: wire(b), kind: k, query, ...body }) }).then((r) => r.json() as Promise<{ refs: StyleRef[]; error?: string }>);
    try {
      const raw = await post({ stage: "raw", exclude: more ? (refs[k] ?? []).map((x) => x.url) : [] });
      if (!raw.refs.length) { if (k === kind) setErr(raw.error ? "We couldn't reach the reference libraries right now. Try again or skip." : "Nothing found. Try other words."); return; }
      setRefs((cur) => ({ ...cur, [k]: more ? [...(cur[k] ?? []), ...raw.refs] : raw.refs }));
      setBusySet((s) => ({ ...s, [k]: false }));
      setRefining((s) => ({ ...s, [k]: true }));
      const good = await post({ stage: "filter", refs: raw.refs }).catch(() => null);
      if (good?.refs.length) {
        setRefs((cur) => {
          const kept = more ? [...(cur[k] ?? []).filter((x) => !raw.refs.some((r) => r.url === x.url)), ...good.refs] : good.refs;
          if (!query && !more) try { sessionStorage.setItem(cacheKey(k), JSON.stringify(kept)); } catch { /* full */ }
          return { ...cur, [k]: kept };
        });
      }
    } catch { if (k === kind) setErr("We couldn't reach the reference libraries right now."); }
    finally { setBusySet((s) => ({ ...s, [k]: false })); setRefining((s) => ({ ...s, [k]: false })); }
  };

  // All four tabs start at once (cached per brand), so switching tabs is instant.
  useEffect(() => {
    for (const x of KINDS) {
      let cached: StyleRef[] | null = null;
      try { cached = JSON.parse(sessionStorage.getItem(cacheKey(x.k)) ?? "null"); } catch { /* none */ }
      if (cached?.length) queueMicrotask(() => setRefs((cur) => ({ ...cur, [x.k]: cached! })));
      else queueMicrotask(() => load(x.k));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const list = refs[kind] ?? [];
  const shown = [...liked.filter((l) => kindOf(l) === kind && !list.some((x) => x.url === l.url)), ...list];
  const count = (k: Kind) => liked.filter((l) => kindOf(l) === k).length;
  const meta = KINDS.find((x) => x.k === kind)!;
  return (
    <>
      <Title lead="Your eye." sub="Four short reviews, one per category. Pick what feels like you: your logo is drawn from your logo picks, your mockups from the rest. Nothing is averaged.">
        Which of these feel right?
      </Title>
      <div className="mb-5 inline-flex max-w-full p-1 rounded-pill bg-white shadow-soft overflow-x-auto">
        {KINDS.map((x) => (
          <button key={x.k} type="button" onClick={() => setKind(x.k)} className={cx("h-10 px-4 rounded-pill text-[15px] whitespace-nowrap cursor-pointer transition inline-flex items-center gap-2", kind === x.k ? "bg-ink text-white" : "text-muted hover:text-ink")}>
            {x.label}{count(x.k) > 0 && <span className={cx("min-w-5 h-5 px-1.5 rounded-full text-[12px] leading-5 tabular-nums", kind === x.k ? "bg-white/20" : "bg-surface")}>{count(x.k)}</span>}
          </button>
        ))}
      </div>
      <p className="mb-5 text-[15px] text-muted">{meta.hint}</p>
      <form className="flex gap-2 mb-6" onSubmit={(e) => { e.preventDefault(); if (q.trim()) load(kind, q.trim()); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${meta.label.toLowerCase()} references, e.g. ${kind === "logo" ? "monogram, swiss" : kind === "website" ? "fintech dashboard" : kind === "offline" ? "billboard, tote bag" : "warm ceramics"}`} className="flex-1 h-12 px-5 rounded-pill bg-white shadow-soft outline-none placeholder:text-soft" />
        <button className="h-12 px-5 rounded-pill bg-white shadow-soft text-[15px] cursor-pointer">Search</button>
      </form>
      {refining[kind] && <p className="mb-3 text-[13px] text-muted inline-flex items-center gap-2"><RefreshCw size={13} className="animate-spin" /> Our art director is checking these against your strategy…</p>}
      {busy === kind && !list.length ? <Thinking label={`Collecting ${meta.label.toLowerCase()} references…`} /> : (
        <div className={cx("gap-3", refining[kind] && "opacity-90 transition-opacity", kind === "logo" ? "grid grid-cols-2 sm:grid-cols-4" : "columns-2 sm:columns-3 [&>*]:mb-3")}>
          {shown.map((x) => {
            const on = isLiked(x);
            return (
              <button key={x.url} type="button" onClick={() => toggle(x)} className={cx("relative block w-full overflow-hidden rounded-[20px] bg-white shadow-soft cursor-pointer break-inside-avoid transition", on && "shadow-[0_0_0_2px_var(--ink)]")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={x.url} alt={x.title || "Reference"} loading="lazy" className={cx("w-full block", kind === "logo" ? "aspect-square object-contain p-3" : "h-auto")} onError={(e) => ((e.currentTarget.parentElement as HTMLElement).style.display = "none")} />
                {x.source && <span className="absolute left-3 bottom-3 px-2 h-6 leading-6 rounded-full bg-white/80 backdrop-blur text-[11px] text-ink/70">{x.source === "are.na" ? "Are.na" : x.source === "savee" ? "Savee" : x.source === "refero" ? "Refero" : x.source}</span>}
                <span className={cx("absolute right-3 bottom-3 size-6 rounded-full grid place-items-center transition", on ? "bg-ink text-white" : "bg-white/80 backdrop-blur")}>{on && <Check size={13} />}</span>
              </button>
            );
          })}
        </div>
      )}
      {err && <p className="mt-4 text-[15px] text-muted">{err}</p>}
      <div className="mt-6 flex items-center gap-4 text-[14px] text-muted flex-wrap">
        <span className="tabular-nums">{liked.length} picked · {KINDS.filter((x) => count(x.k)).map((x) => `${count(x.k)} ${x.label.toLowerCase()}`).join(", ") || "none yet"}</span>
        {list.length > 0 && <Regen onClick={() => load(kind, q.trim() || undefined, true)} loading={busy === kind}>Show more</Regen>}
        {kind !== "offline" && <button type="button" onClick={() => setKind(KINDS[KINDS.findIndex((x) => x.k === kind) + 1].k)} className="ml-auto h-9 px-4 rounded-pill bg-white shadow-soft text-ink cursor-pointer">Next: {KINDS[KINDS.findIndex((x) => x.k === kind) + 1].label}</button>}
      </div>
    </>
  );
}

function ChoiceBar({ label, onRegen, onAdd, loading, regenLabel = "Regenerate" }: { label: string; onRegen?: () => void; onAdd?: () => void; loading: boolean; regenLabel?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
      <span className="text-[14px] text-muted tabular-nums">{label}</span>
      <div className="flex gap-2">
        {onRegen && (
          <button type="button" onClick={onRegen} disabled={loading} className="h-9 px-4 rounded-pill bg-white shadow-soft text-[14px] inline-flex items-center gap-2 disabled:opacity-40 cursor-pointer">
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> {regenLabel}
          </button>
        )}
        {onAdd && (
          <button type="button" onClick={onAdd} className="h-9 px-4 rounded-pill bg-white shadow-soft text-[14px] inline-flex items-center gap-2 cursor-pointer">
            <Plus size={14} /> Add your own
          </button>
        )}
      </div>
    </div>
  );
}

function AddOwn({ placeholder, busy, onAdd, inputRef }: { placeholder: string; busy: boolean; onAdd: (v: string) => void; inputRef?: React.RefObject<HTMLInputElement | null> }) {
  const [v, setV] = useState("");
  const go = () => { if (v.trim() && !busy) { onAdd(v.trim()); setV(""); } };
  return (
    <div className="rounded-[28px] bg-white/60 border border-dashed border-line p-3 pl-5 flex gap-2 items-center">
      <input ref={inputRef} value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} placeholder={placeholder}
        className="flex-1 min-w-0 bg-transparent outline-none text-[15px] placeholder:text-soft" />
      <button type="button" onClick={go} disabled={!v.trim() || busy} className="h-10 px-4 rounded-pill bg-ink text-white text-[14px] disabled:opacity-30 cursor-pointer shrink-0">
        {busy ? "Writing…" : "Add"}
      </button>
    </div>
  );
}

function AudienceStep({ b, d, setDraft, setPhoto, loading, regen }: { b: Brief; d: Draft; setDraft: SetDraft; setPhoto: (name: string, url: string) => void; loading: boolean; regen: () => void }) {
  const [editing, setEditing] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const addRef = useRef<HTMLInputElement>(null);
  const chosen = (a: Persona) => d.chosenAudiences.some((x) => x.name === a.name);
  const toggle = (a: Persona) => setDraft((cur) => ({ chosenAudiences: cur.chosenAudiences.some((x) => x.name === a.name) ? cur.chosenAudiences.filter((x) => x.name !== a.name) : [...cur.chosenAudiences, a] }));
  const edit = (i: number, p: Partial<Persona>) => {
    const old = d.audiences[i], upd = { ...old, ...p };
    setDraft({ audiences: d.audiences.map((a, j) => (j === i ? upd : a)), chosenAudiences: d.chosenAudiences.map((a) => (a.name === old.name ? upd : a)) });
  };
  async function addOwn(seed: string) {
    setAdding(true);
    try {
      const r = await step<{ persona: Persona }>(b, "persona", false, seed);
      setDraft({ audiences: [...d.audiences, r.persona], chosenAudiences: [...d.chosenAudiences, r.persona] });
    } catch {
      const a: Persona = { name: seed, who: "", pain: "", quote: "", goals: [], brands: [] };
      setDraft({ audiences: [...d.audiences, a], chosenAudiences: [...d.chosenAudiences, a] });
    }
    setAdding(false);
  }
  return (
    <>
      <Title sub="We drafted these portraits from what you told us. Keep the ones that are true, fix what's off, regenerate or add who we missed." lead="People first.">Who are your customers?</Title>
      {loading && !d.audiences.length ? <Thinking label="Researching your market and the people in it…" /> : (
        <>
          <ChoiceBar label={`${d.chosenAudiences.length} of ${d.audiences.length} picked`} onRegen={regen} onAdd={() => addRef.current?.focus()} loading={loading} regenLabel="New portraits" />
          <div className="grid gap-3">
            {d.audiences.map((a, i) => (
              <SelectCard key={i} on={chosen(a)} onClick={() => editing !== i && toggle(a)}>
                {editing === i ? (
                  <div className="grid gap-2 pr-8" onClick={(e) => e.stopPropagation()}>
                    {([["name", "Group"], ["person", "Name"], ["occupation", "Occupation"], ["quote", "Quote"], ["pain", "Main pain"]] as const).map(([k, l]) => (
                      <label key={k} className="grid gap-1"><span className="text-[12px] text-muted">{l}</span>
                        <input value={(a[k] as string | undefined) ?? ""} onChange={(e) => edit(i, { [k]: e.target.value })} className={cx(field, "py-2.5 text-[15px]")} /></label>
                    ))}
                    <button onClick={() => setEditing(null)} className="justify-self-start mt-2 h-9 px-4 rounded-pill bg-ink text-white text-[14px] cursor-pointer">Done</button>
                  </div>
                ) : (
                  <PersonaCard p={a} compact onPhoto={(url) => setPhoto(a.name, url)}
                    footer={<button onClick={(e) => { e.stopPropagation(); setEditing(i); }} className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink cursor-pointer"><Pencil size={13} /> Edit</button>} />
                )}
              </SelectCard>
            ))}
            <AddOwn inputRef={addRef} placeholder="Add a group in your words, e.g. wedding planners in Lisbon" busy={adding} onAdd={addOwn} />
          </div>
        </>
      )}
    </>
  );
}

function ReferencesStep({ b, d, setDraft, setInput, loading, more }: { b: Brief; d: Draft; setDraft: SetDraft; setInput: SetInput; loading: boolean; more: () => void }) {
  const [adding, setAdding] = useState(false);
  const addRef = useRef<HTMLInputElement>(null);
  async function addOwn(seed: string) {
    setAdding(true);
    try {
      const r = await step<{ reference: Reference }>(b, "reference", false, seed);
      setDraft({ references: [r.reference, ...d.references], chosenReferences: [...d.chosenReferences, r.reference] });
    } catch { /* keep quiet */ }
    setAdding(false);
  }
  const chosen = (r: Reference) => d.chosenReferences.some((x) => x.name === r.name);
  const toggle = (r: Reference) => setDraft((cur) => ({ chosenReferences: cur.chosenReferences.some((x) => x.name === r.name) ? cur.chosenReferences.filter((x) => x.name !== r.name) : [...cur.chosenReferences, r] }));
  return (
    <>
      <Title sub="Brands from your category and next to it that publish their brand guidelines, so the engine can learn from real systems. Pick the ones you'd like to stand next to. The note is a rule we'd take." lead="Kindred brands.">Who do you feel close to?</Title>
      {loading && !d.references.length ? <Thinking label="Benchmarking brands your customers already trust…" /> : (
        <>
        <ChoiceBar label={`${d.chosenReferences.length} picked`} onRegen={more} onAdd={() => addRef.current?.focus()} loading={loading} regenLabel="Show more" />
        <div className="mb-3"><AddOwn inputRef={addRef} placeholder="Add a brand you love, e.g. Aesop" busy={adding} onAdd={addOwn} /></div>
        <div className="grid sm:grid-cols-2 gap-3">
          {d.references.map((r) => (
            <SelectCard key={r.name} on={chosen(r)} onClick={() => toggle(r)}>
              <div className="flex items-center gap-3 pr-8">
                <SiteLogo name={r.name} site={r.website} hue={r.hue} />
                <div className="min-w-0"><div className="font-semibold truncate">{r.name}</div><div className="text-[13px] text-muted truncate">{r.category}</div></div>
              </div>
              <div className="mt-4 text-[15px] leading-snug">{r.take}</div>
              {!!r.documented?.length && <div className="mt-3 text-[12px] text-muted">Guidelines cover {r.documented.join(", ")}</div>}
              {r.noGuidelines && <div className="mt-3 text-[12px] text-muted">No public guidelines</div>}
              {(r.guidelines || r.website || r.instagram) && (
                <div className="mt-4 flex gap-3 text-[13px]" onClick={(e) => e.stopPropagation()}>
                  {r.guidelines && <a href={r.guidelines} target="_blank" rel="noopener noreferrer" className="text-ink hover:opacity-70 underline underline-offset-4 decoration-line">Brand guidelines ↗</a>}
                  {!r.guidelines && r.website && <a href={`https://${domainOf(r.website)}`} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-ink underline underline-offset-4 decoration-line">{domainOf(r.website)} ↗</a>}
                  {r.instagram && <a href={`https://instagram.com/${r.instagram.replace(/^@/, "")}`} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-ink underline underline-offset-4 decoration-line">Instagram ↗</a>}
                </div>
              )}
            </SelectCard>
          ))}
        </div>
        </>
      )}
      <div className="mt-12">
        <div className="text-[15px] mb-2">Main competitors <span className="text-muted">· optional</span></div>
        <input value={b.input.competitors ?? ""} onChange={(e) => setInput({ competitors: e.target.value })} placeholder="Comma separated" className={cx(field, "text-[17px]")} />
      </div>
    </>
  );
}

function ValuesStep({ d, setDraft, loading, regen }: { d: Draft; setDraft: SetDraft; loading: boolean; regen: () => void }) {
  const same = (s: string[]) => s.join() === d.values.join();
  return (
    <>
      <Title sub="Three words that answer what your customers believe. Pick a set, then change any word." lead="Values.">What do you stand for?</Title>
      {d.valueSets.length > 0 && <ChoiceBar label="Pick a set, then edit any word" onRegen={regen} loading={loading} regenLabel="Other sets" />}
      {loading && !d.valueSets.length ? <Thinking label="Reading what your customers believe…" /> : (
        <div className="grid sm:grid-cols-2 gap-3">
          {d.valueSets.map((s, i) => (
            <SelectCard key={i} on={same(s)} onClick={() => setDraft({ values: s })}>
              <div className="headline text-[24px] pr-8">{s.join(" · ")}</div>
            </SelectCard>
          ))}
        </div>
      )}
      {d.values.length === 3 && (
        <div className="mt-8 grid grid-cols-3 gap-4">
          {d.values.map((v, i) => (
            <input key={i} value={v} onChange={(e) => setDraft({ values: d.values.map((x, j) => (j === i ? e.target.value : x)) })} className={cx(field, "text-[20px]")} />
          ))}
        </div>
      )}
    </>
  );
}

function PickText({ title, lead, sub, options, value, onChange, loading, regen, words }: {
  title: string; lead?: string; sub: string; options: string[]; value: string; onChange: (v: string) => void; loading: boolean; regen: () => void; words?: string[];
}) {
  return (
    <>
      <Title sub={sub} lead={lead}>{title}</Title>
      {options.length > 0 && <ChoiceBar label="Pick one, then make it yours" onRegen={regen} loading={loading} regenLabel="Other options" />}
      {loading && !options.length ? <Thinking label="Drafting options…" /> : (
        <div className="grid gap-3">
          {options.map((o) => (
            <SelectCard key={o} on={value === o} onClick={() => onChange(o)}><div className="text-[18px] leading-snug pr-8">{o}</div></SelectCard>
          ))}
        </div>
      )}
      {options.length > 0 && (
        <div className="mt-8">
          <div className="text-[13px] text-muted mb-1">Your version</div>
          <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={2} placeholder="Pick one above or write your own" className={cx(field, "text-[18px] resize-none")} />
          <div className="mt-2"><Mic onText={(t) => onChange(value ? `${value} ${t}` : t)} /></div>
        </div>
      )}
      {!!words?.length && (
        <div className="mt-6 flex flex-wrap gap-1.5">
          {words.map((w) => <span key={w} className="px-3 h-8 leading-8 rounded-pill bg-white shadow-soft text-[14px] text-muted">{w}</span>)}
        </div>
      )}
    </>
  );
}

function NamingStep({ b, d, setInput, loading, regen }: { b: Brief; d: Draft; setInput: SetInput; loading: boolean; regen: () => void }) {
  const name = b.name === "Untitled" ? "" : b.name;
  return (
    <>
      <Title sub="Now that we know what you stand for, here are names that carry it. Pick one or type your own." lead="Time for a name.">Let&apos;s name it</Title>
      {d.nameOptions.length > 0 && <ChoiceBar label="Pick one or type your own" onRegen={regen} loading={loading} regenLabel="More names" />}
      {loading && !d.nameOptions.length ? <Thinking label="Turning your purpose into names…" /> : (
        <div className="grid sm:grid-cols-2 gap-3">
          {d.nameOptions.map((n) => (
            <SelectCard key={n.name} on={name === n.name} onClick={() => setInput({ name: n.name })}>
              <div className="headline text-[28px] pr-8">{n.name}</div>
              <div className="text-[14px] text-muted mt-1">{n.why}</div>
            </SelectCard>
          ))}
        </div>
      )}
      <input value={name} onChange={(e) => setInput({ name: e.target.value })} placeholder="Or your own" className={cx(field, "mt-8 text-[20px]")} />
    </>
  );
}

function MaterialsStep({ b, d, setInput, setDraft, next }: { b: Brief; d: Draft; setInput: SetInput; setDraft: SetDraft; next: () => void }) {
  function add(files: File[]) {
    const all = [...b.input.files, ...files.map((f) => ({ name: f.name, size: f.size }))];
    setInput({ files: all });
    setDraft({ materialsFeedback: materialsFeedback(all) });
  }
  return (
    <>
      <Title sub="Decks, guides, logos, anything about how you work. We'll say what we take from each and what we leave." lead="Almost done.">Anything else we should read?</Title>
      <label className="block rounded-[24px] border border-dashed border-line p-10 text-center cursor-pointer hover:border-ink/30 transition">
        <FileUp className="mx-auto text-muted" />
        <div className="mt-3 text-[17px]">Drop files or click to add</div>
        <input type="file" multiple className="hidden" onChange={(e) => add(Array.from(e.target.files ?? []))} />
      </label>
      {!b.input.files.length && <div className="mt-3"><Toggle on={false} onClick={next}>I don&apos;t have any assets yet</Toggle></div>}
      {d.materialsFeedback.length > 0 && (
        <div className="mt-6 divide-y divide-line border-y border-line">
          {d.materialsFeedback.map((m) => (
            <div key={m.file} className="py-4 flex gap-4 justify-between text-[15px]"><span className="truncate">{m.file}</span><span className="text-muted text-right">{m.take}</span></div>
          ))}
        </div>
      )}
    </>
  );
}

/* ---------- "what we understood" ---------- */

function Understood({ b }: { b: Brief }) {
  const d = b.draft!;
  const rows: [string, ReactNode][] = [
    ["Start", { scratch: "From scratch", website: `From ${b.input.website || "your website"}`, materials: `From ${b.input.files.length} file(s)` }[b.input.source]],
    ["Name", b.input.needName ? (b.name && b.name !== "Untitled" ? b.name : <i className="text-muted">to be named</i>) : b.input.name],
    ["What you do", b.input.describe],
    ["Mood", b.input.moods.join(", ")],
    ["Style", b.input.styleRefs?.length ? `${b.input.styleRefs.length} references picked` : ""],
    ["Audience", d.chosenAudiences.map((a) => a.name).join(", ")],
    ["Close to", d.chosenReferences.map((r) => r.name).join(", ")],
    ["Values", d.values.join(" · ")],
    ["Onlyness", d.onlyness],
    ["Purpose", d.purpose],
  ];
  const filled = rows.filter(([, v]) => v);
  return (
    <div className="rounded-[28px] bg-white shadow-soft p-6">
      <div className="text-[13px] text-muted">What we understood</div>
      {filled.length === 1 && <p className="mt-4 text-[15px] text-muted">Your answers will build up here.</p>}
      <dl className="mt-4 space-y-4">
        {filled.map(([k, v]) => (
          <div key={k} className="rise">
            <dt className="text-[12px] text-muted">{k}</dt>
            <dd className="text-[15px] leading-snug mt-0.5 line-clamp-3">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
