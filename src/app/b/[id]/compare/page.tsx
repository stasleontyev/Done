"use client";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Wordmark, cx } from "@/components/ui";
import { useBrief } from "@/lib/useBrief";
import type { Narrative } from "@/lib/brief";

type Run = { model: string; ms: number; narratives: Narrative[]; error?: string };

const label = (m: string) => (m.startsWith("anthropic/") ? "Claude" : m.startsWith("openai/") ? "GPT" : m.startsWith("google/") ? "Gemini" : m.split("/")[0]) + " · " + m.split("/")[1];

/** Same approved strategy, directions copy from two models side by side. Internal page for choosing the copy model. */
export default function Compare() {
  const { id } = useParams<{ id: string }>();
  const { brief } = useBrief(id);
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [k, setK] = useState(0);
  if (brief === undefined) return null;
  if (!brief) return <p className="p-10">Brand not found.</p>;

  async function run() {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/compare", { method: "POST", body: JSON.stringify({ brief }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? r.statusText);
      setRuns(j.runs);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  }

  return (
    <main className="flex-1 bg-canvas min-h-screen app-ui">
      <header className="h-16 px-5 sm:px-6 flex items-center justify-between max-w-[1300px] mx-auto">
        <Wordmark />
        <span className="text-[13px] text-muted">Model comparison · {brief.name}</span>
      </header>
      <div className="mx-auto max-w-[1300px] px-5 sm:px-6 pt-6 pb-24">
        <h1 className="headline text-[36px] sm:text-[48px]">Same strategy, three writers. <span className="soft">Which copy is ours?</span></h1>
        <p className="mt-3 text-muted max-w-[680px]">Both models get the same matrix, personas, keywords, axes and style references, and the same instruction. Strategy stays on Claude; only the directions copy is compared.</p>
        <button onClick={run} disabled={busy || !brief.matrix} className="mt-6 h-11 px-6 rounded-pill bg-ink text-white disabled:opacity-50 cursor-pointer">{busy ? "Writing with three models… about a minute" : runs ? "Run again" : "Run comparison"}</button>
        {!brief.matrix && <p className="mt-3 text-muted">Approve the strategy for this brand first.</p>}
        {err && <p className="mt-3 text-[14px] text-muted">Failed: {err}</p>}
        {runs && (
          <>
            <div className="mt-8 inline-flex p-1 rounded-pill bg-white shadow-soft">
              {[0, 1, 2].map((i) => <button key={i} onClick={() => setK(i)} className={cx("h-9 px-4 rounded-pill text-[14px] cursor-pointer", k === i ? "bg-ink text-white" : "text-muted")}>Direction {i + 1}</button>)}
            </div>
            <div className={cx("mt-5 grid gap-4", runs.length === 2 && "md:grid-cols-2", runs.length > 2 && "lg:grid-cols-3")}>
              {runs.map((r) => {
                const n = r.narratives[k];
                return (
                  <section key={r.model} className="rounded-[28px] bg-white shadow-soft p-7">
                    <div className="flex justify-between text-[13px] text-muted"><span>{label(r.model)}</span><span>{r.ms ? `${(r.ms / 1000).toFixed(0)} s` : ""}</span></div>
                    {r.error ? <p className="mt-4 text-muted">Error: {r.error}</p> : n && (
                      <div className="mt-4 space-y-4">
                        <div><div className="headline text-[32px]">{n.title}</div><div className="text-[18px] text-muted mt-1">{n.tagline}</div></div>
                        <Row t="Big idea" v={n.bigIdea} />
                        <Row t="Story" v={n.story} />
                        <Row t="Emotion" v={n.emotion} />
                        <Row t="Values" v={n.values.join(" · ")} />
                        <Row t="Keywords" v={(n.keywords ?? []).join(" · ")} />
                        <Row t="How we sound" v={n.howWeSpeak} />
                        <Row t="How we look" v={n.howWeLook} />
                        <Row t="How we act" v={n.howWeAct} />
                        <Row t="Why it fits" v={n.why} />
                        <div className="flex gap-1.5">{n.palette.map((p) => <span key={p.hex} title={`${p.name} ${p.role}`} className="h-8 flex-1 rounded-lg ring-1 ring-black/5" style={{ background: p.hex }} />)}</div>
                        <div className="text-[13px] text-muted">{n.fonts.display} / {n.fonts.text}</div>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function Row({ t, v }: { t: string; v?: string }) {
  if (!v) return null;
  return <div><div className="text-[12px] text-muted">{t}</div><p className="text-[16px] leading-relaxed">{v}</p></div>;
}
