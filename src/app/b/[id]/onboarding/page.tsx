"use client";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, Check, FileUp, Pencil, Plus, RefreshCw } from "lucide-react";
import { Wordmark, cx } from "@/components/ui";
import type { Brief, Draft, Persona, Reference } from "@/lib/brief";
import { useBrief } from "@/lib/useBrief";
import { materialsFeedback } from "@/lib/materials";

/* ---------- steps ---------- */

const MOODS = [
  "Calm", "Warm", "Bold", "Playful", "Serious", "Premium", "Accessible", "Rebellious", "Technical", "Human",
  "Natural", "Urban", "Minimal", "Expressive", "Nostalgic", "Futuristic", "Honest", "Witty", "Elegant", "Raw",
  "Optimistic", "Quiet", "Energetic", "Crafted", "Precise", "Generous", "Mysterious", "Friendly", "Confident", "Curious",
];

type StepKey = "start" | "name" | "describe" | "mood" | "style" | "audience" | "references" | "values" | "onlyness" | "purpose" | "naming" | "materials";
const ALL_STEPS: { key: StepKey; label: string }[] = [
  { key: "start", label: "Start" },
  { key: "name", label: "Name" },
  { key: "describe", label: "What you do" },
  { key: "mood", label: "Mood" },
  { key: "style", label: "Style references" },
  { key: "audience", label: "Audience" },
  { key: "references", label: "Kindred brands" },
  { key: "values", label: "Values" },
  { key: "onlyness", label: "Onlyness" },
  { key: "purpose", label: "Purpose" },
  { key: "naming", label: "Name ideas" },
  { key: "materials", label: "Materials" },
];

async function step<T>(brief: Brief, kind: string, regenerate = false): Promise<T> {
  const r = await fetch("/api/step", { method: "POST", body: JSON.stringify({ brief, kind, regenerate }) });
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
  const current = (brief?.draft?.step as StepKey) ?? "start";
  const idx = Math.max(0, steps.findIndex((s) => s.key === current));

  const setDraft = useCallback((p: Partial<Draft>) => update((b) => ({ ...b, draft: { ...b.draft!, ...p } })), [update]);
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
      case "start": return brief.input.source === "scratch" || (brief.input.source === "website" ? /\./.test(brief.input.website ?? "") : brief.input.files.length > 0);
      case "name": return brief.input.needName || !!brief.input.name?.trim();
      case "describe": return brief.input.describe.trim().length > 10;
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
          {current === "name" && <NameStep b={brief} setInput={setInput} />}
          {current === "describe" && <DescribeStep b={brief} setInput={setInput} />}
          {current === "mood" && <MoodStep b={brief} setInput={setInput} />}
          {current === "style" && <StyleStep b={brief} setInput={setInput} />}
          {current === "audience" && <AudienceStep d={d} setDraft={setDraft} loading={loading} regen={() => load("audiences", true)} />}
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
          {current === "materials" && <MaterialsStep b={brief} d={d} setInput={setInput} setDraft={setDraft} />}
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
            {isLast ? "Generate directions" : "Continue"}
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
type SetDraft = (p: Partial<Draft>) => void;

function StartStep({ b, setInput, setDraft }: { b: Brief; setInput: SetInput; setDraft: SetDraft }) {
  const src = b.input.source;
  const opts = [
    { k: "scratch", t: "From scratch", d: "An idea, maybe not even a name. We'll build it with you." },
    { k: "website", t: "From your website", d: "We read your logo, colors, fonts and copy from the site." },
    { k: "materials", t: "From your materials", d: "Decks, guidelines, logos. We'll tell you what we keep." },
  ] as const;
  function add(files: File[]) {
    const all = [...b.input.files, ...files.map((f) => ({ name: f.name, size: f.size }))];
    setInput({ files: all });
    setDraft({ materialsFeedback: materialsFeedback(all) });
  }
  return (
    <>
      <Title sub="Start wherever you are. You can add the rest along the way." lead="Let’s build your brand.">Where do we start?</Title>
      <div className="grid gap-3">
        {opts.map((o) => (
          <SelectCard key={o.k} on={src === o.k} onClick={() => setInput({ source: o.k })}>
            <div className="pr-8">
              <div className="font-semibold text-[18px]">{o.t}</div>
              <div className="text-muted text-[15px] mt-1">{o.d}</div>
            </div>
            {src === o.k && o.k === "website" && (
              <div className="mt-5" onClick={(e) => e.stopPropagation()}>
                <input autoFocus value={b.input.website ?? ""} onChange={(e) => setInput({ website: e.target.value })} placeholder="yourcompany.com" className={cx(field, "text-[18px]")} />
                <div className="mt-4 flex gap-2 flex-wrap">
                  <Toggle on={!b.input.keepAssets} onClick={() => setInput({ keepAssets: false })}>Open to a rebrand</Toggle>
                  <Toggle on={b.input.keepAssets} onClick={() => setInput({ keepAssets: true })}>Keep my logo and colors</Toggle>
                </div>
              </div>
            )}
            {src === o.k && o.k === "materials" && (
              <div className="mt-5" onClick={(e) => e.stopPropagation()}>
                <label className="block rounded-[18px] border border-dashed border-line p-6 text-center cursor-pointer hover:border-ink/30 transition">
                  <FileUp className="mx-auto text-muted" size={20} />
                  <div className="mt-2 text-[15px]">Drop files or click to add</div>
                  <input type="file" multiple className="hidden" onChange={(e) => add(Array.from(e.target.files ?? []))} />
                </label>
                {b.draft!.materialsFeedback.length > 0 && (
                  <div className="mt-3 divide-y divide-line">
                    {b.draft!.materialsFeedback.map((m) => <div key={m.file} className="py-2.5 flex justify-between gap-4 text-[14px]"><span className="truncate">{m.file}</span><span className="text-muted text-right">{m.take}</span></div>)}
                  </div>
                )}
              </div>
            )}
          </SelectCard>
        ))}
      </div>
    </>
  );
}

function NameStep({ b, setInput }: { b: Brief; setInput: SetInput }) {
  return (
    <>
      <Title sub="If you don't have one yet, we'll suggest names once we know what you stand for." lead="First things first.">What&apos;s your company called?</Title>
      <input autoFocus value={b.input.needName ? "" : b.input.name ?? ""} disabled={b.input.needName}
        onChange={(e) => setInput({ name: e.target.value })} placeholder="Company name" className={cx(field, "text-[28px] disabled:opacity-40")} />
      <div className="mt-6">
        <Toggle on={b.input.needName} onClick={() => setInput({ needName: !b.input.needName, name: "" })}>I don&apos;t have a name yet</Toggle>
      </div>
    </>
  );
}

function DescribeStep({ b, setInput }: { b: Brief; setInput: SetInput }) {
  return (
    <>
      <Title sub="A sentence or two is enough. What you make, for whom, and what changes for them." lead="Tell us plainly.">What do you do?</Title>
      <textarea autoFocus value={b.input.describe} onChange={(e) => setInput({ describe: e.target.value })} rows={4}
        placeholder="We bake sourdough for offices in Berlin and deliver it before 9am…" className={cx(field, "text-[20px] resize-none leading-relaxed")} />
      <div className="mt-12 grid gap-8">
        {b.input.source !== "website" && <div>
          <div className="text-[15px] mb-2">Website <span className="text-muted">· optional</span></div>
          <input value={b.input.website ?? ""} onChange={(e) => setInput({ website: e.target.value })} placeholder="https://" className={cx(field, "text-[17px]")} />
          {!!b.input.website?.trim() && (
            <div className="mt-4 flex gap-2 flex-wrap">
              <Toggle on={!b.input.keepAssets} onClick={() => setInput({ keepAssets: false })}>Open to a rebrand</Toggle>
              <Toggle on={b.input.keepAssets} onClick={() => setInput({ keepAssets: true })}>Keep my logo and colors</Toggle>
            </div>
          )}
        </div>}
        <div>
          <div className="text-[15px] mb-3">You are</div>
          <div className="flex gap-2 flex-wrap">
            {([["founder", "Founder"], ["designer", "Designer"], ["marketer", "Product or marketing"]] as const).map(([k, l]) => (
              <Toggle key={k} on={b.input.role === k} onClick={() => setInput({ role: k })}>{l}</Toggle>
            ))}
          </div>
        </div>
      </div>
    </>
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

function StyleStep({ b, setInput }: { b: Brief; setInput: SetInput }) {
  const [refs, setRefs] = useState<StyleRef[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const liked = b.input.styleRefs ?? [];
  const isLiked = (x: StyleRef) => liked.some((l) => l.url === x.url);
  const toggle = (x: StyleRef) => setInput({ styleRefs: isLiked(x) ? liked.filter((l) => l.url !== x.url) : [...liked, x] });

  const load = async (query?: string, more = false) => {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/style-refs", { method: "POST", body: JSON.stringify({ brief: b, query, exclude: more ? refs.map((x) => x.url) : [] }) });
      const j = (await r.json()) as { refs: StyleRef[]; error?: string };
      if (!j.refs.length) setErr(j.error ? "We couldn't reach the reference library right now. Skip this step or try again." : "Nothing found. Try other words.");
      setRefs((cur) => (more ? [...cur, ...j.refs] : j.refs));
    } catch { setErr("We couldn't reach the reference library right now."); }
    setBusy(false);
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { queueMicrotask(() => load()); }, []);

  const shown = [...liked.filter((l) => !refs.some((x) => x.url === l.url)), ...refs];
  return (
    <>
      <Title lead="Your eye." sub={`Real work from designers' boards, picked for ${b.input.moods.slice(0, 3).join(", ").toLowerCase() || "your mood"}. Tap the ones that feel like you. We'll design from your picks, not from an average.`}>
        Which of these feel right?
      </Title>
      <form className="flex gap-2 mb-6" onSubmit={(e) => { e.preventDefault(); if (q.trim()) load(q.trim()); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search other words, e.g. swiss poster, warm ceramics" className="flex-1 h-12 px-5 rounded-pill bg-white shadow-soft outline-none placeholder:text-soft" />
        <button className="h-12 px-5 rounded-pill bg-white shadow-soft text-[15px] cursor-pointer">Search</button>
      </form>
      {busy && !refs.length ? <Thinking label="Collecting references…" /> : (
        <div className="columns-2 sm:columns-3 gap-3 [&>*]:mb-3">
          {shown.map((x) => {
            const on = isLiked(x);
            return (
              <button key={x.url} type="button" onClick={() => toggle(x)} className={cx("relative block w-full overflow-hidden rounded-[20px] bg-white shadow-soft cursor-pointer break-inside-avoid transition", on && "shadow-[0_0_0_2px_var(--ink)]")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={x.url} alt={x.title || "Reference"} loading="lazy" className="w-full h-auto block" onError={(e) => ((e.currentTarget.parentElement as HTMLElement).style.display = "none")} />
                <span className={cx("absolute right-3 bottom-3 size-6 rounded-full grid place-items-center transition", on ? "bg-ink text-white" : "bg-white/80 backdrop-blur")}>{on && <Check size={13} />}</span>
              </button>
            );
          })}
        </div>
      )}
      {err && <p className="mt-4 text-[15px] text-muted">{err}</p>}
      <div className="mt-6 flex items-center gap-4 text-[14px] text-muted">
        <span className="tabular-nums">{liked.length} picked</span>
        {refs.length > 0 && <Regen onClick={() => load(q.trim() || undefined, true)} loading={busy}>Show more</Regen>}
        <span className="ml-auto">Sources: Are.na</span>
      </div>
    </>
  );
}

function AudienceStep({ d, setDraft, loading, regen }: { d: Draft; setDraft: SetDraft; loading: boolean; regen: () => void }) {
  const [editing, setEditing] = useState<number | null>(null);
  const [own, setOwn] = useState("");
  const chosen = (a: Persona) => d.chosenAudiences.some((x) => x.name === a.name);
  const toggle = (a: Persona) => setDraft({ chosenAudiences: chosen(a) ? d.chosenAudiences.filter((x) => x.name !== a.name) : [...d.chosenAudiences, a] });
  const edit = (i: number, p: Partial<Persona>) => {
    const old = d.audiences[i], upd = { ...old, ...p };
    setDraft({ audiences: d.audiences.map((a, j) => (j === i ? upd : a)), chosenAudiences: d.chosenAudiences.map((a) => (a.name === old.name ? upd : a)) });
  };
  function addOwn() {
    if (!own.trim()) return;
    const a: Persona = { name: own.trim(), who: "", pain: "", quote: "", goals: [], brands: [] };
    setDraft({ audiences: [...d.audiences, a], chosenAudiences: [...d.chosenAudiences, a] });
    setOwn("");
  }
  return (
    <>
      <Title sub="We drafted these from what you told us. Keep the ones that are true, fix what's off, add who we missed." lead="People first.">Who are your customers?</Title>
      {loading && !d.audiences.length ? <Thinking label="Researching your market and the people in it…" /> : (
        <div className="grid gap-3">
          {d.audiences.map((a, i) => (
            <SelectCard key={i} on={chosen(a)} onClick={() => editing !== i && toggle(a)}>
              {editing === i ? (
                <div className="grid gap-2 pr-8" onClick={(e) => e.stopPropagation()}>
                  <input value={a.name} onChange={(e) => edit(i, { name: e.target.value })} className={cx(field, "py-1 font-semibold")} />
                  <input value={a.who} onChange={(e) => edit(i, { who: e.target.value })} placeholder="Who they are" className={cx(field, "py-1 text-[15px]")} />
                  <input value={a.pain} onChange={(e) => edit(i, { pain: e.target.value })} placeholder="Main pain" className={cx(field, "py-1 text-[15px]")} />
                  <button onClick={() => setEditing(null)} className="justify-self-start mt-2 text-[14px] underline cursor-pointer">Done</button>
                </div>
              ) : (
                <div className="pr-10">
                  <div className="font-semibold text-[17px]">{a.name}</div>
                  {a.who && <div className="text-muted text-[15px] mt-0.5">{a.who}</div>}
                  {a.pain && <div className="text-[15px] mt-3"><span className="text-muted">Pain:</span> {a.pain}</div>}
                  {a.quote && <div className="text-[15px] mt-1 italic text-muted">“{a.quote}”</div>}
                  <button onClick={(e) => { e.stopPropagation(); setEditing(i); }} className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink cursor-pointer"><Pencil size={13} /> Edit</button>
                </div>
              )}
            </SelectCard>
          ))}
          <div className="flex gap-2 items-center mt-2">
            <Plus size={16} className="text-muted" />
            <input value={own} onChange={(e) => setOwn(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addOwn()} placeholder="Add your own group" className={cx(field, "text-[15px] py-2")} />
            {own && <button onClick={addOwn} className="text-[14px] underline cursor-pointer">Add</button>}
          </div>
        </div>
      )}
      {d.audiences.length > 0 && <Regen onClick={regen} loading={loading} />}
    </>
  );
}

function ReferencesStep({ b, d, setDraft, setInput, loading, more }: { b: Brief; d: Draft; setDraft: SetDraft; setInput: SetInput; loading: boolean; more: () => void }) {
  const chosen = (r: Reference) => d.chosenReferences.some((x) => x.name === r.name);
  const toggle = (r: Reference) => setDraft({ chosenReferences: chosen(r) ? d.chosenReferences.filter((x) => x.name !== r.name) : [...d.chosenReferences, r] });
  return (
    <>
      <Title sub="Brands close in spirit to you and your customers, mostly outside your category. Pick the ones you'd like to stand next to. The note says what we'd take." lead="Kindred brands.">Who do you feel close to?</Title>
      {loading && !d.references.length ? <Thinking label="Benchmarking brands your customers already trust…" /> : (
        <div className="grid sm:grid-cols-2 gap-3">
          {d.references.map((r) => (
            <SelectCard key={r.name} on={chosen(r)} onClick={() => toggle(r)}>
              <div className="flex items-center gap-3 pr-8">
                <span className="size-9 rounded-full grid place-items-center text-[14px] font-semibold text-white shrink-0" style={{ background: r.hue }}>{r.name[0]}</span>
                <div className="min-w-0"><div className="font-semibold truncate">{r.name}</div><div className="text-[13px] text-muted truncate">{r.category}</div></div>
              </div>
              <div className="mt-4 text-[15px] leading-snug">{r.take}</div>
            </SelectCard>
          ))}
        </div>
      )}
      {d.references.length > 0 && <Regen onClick={more} loading={loading}>Show more</Regen>}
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
      {d.valueSets.length > 0 && <Regen onClick={regen} loading={loading} />}
    </>
  );
}

function PickText({ title, lead, sub, options, value, onChange, loading, regen, words }: {
  title: string; lead?: string; sub: string; options: string[]; value: string; onChange: (v: string) => void; loading: boolean; regen: () => void; words?: string[];
}) {
  return (
    <>
      <Title sub={sub} lead={lead}>{title}</Title>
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
        </div>
      )}
      {!!words?.length && (
        <div className="mt-6 flex flex-wrap gap-1.5">
          {words.map((w) => <span key={w} className="px-3 h-8 leading-8 rounded-pill bg-white shadow-soft text-[14px] text-muted">{w}</span>)}
        </div>
      )}
      {options.length > 0 && <Regen onClick={regen} loading={loading} />}
    </>
  );
}

function NamingStep({ b, d, setInput, loading, regen }: { b: Brief; d: Draft; setInput: SetInput; loading: boolean; regen: () => void }) {
  const name = b.name === "Untitled" ? "" : b.name;
  return (
    <>
      <Title sub="Now that we know what you stand for, here are names that carry it. Pick one or type your own." lead="Time for a name.">Let&apos;s name it</Title>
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
      {d.nameOptions.length > 0 && <Regen onClick={regen} loading={loading} />}
    </>
  );
}

function MaterialsStep({ b, d, setInput, setDraft }: { b: Brief; d: Draft; setInput: SetInput; setDraft: SetDraft }) {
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
