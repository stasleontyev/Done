"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Wordmark, cx } from "@/components/ui";
import { ENGINE_STEPS, type EngineEvent, type EngineStep } from "@/lib/brief";
import { loadBrief, rehydrate, saveBrief, wire } from "@/lib/store";

type Phase = "strategy" | "directions";
const PHASE_STEPS: Record<Phase, EngineStep[]> = {
  strategy: ["research", "personas", "matrix", "positioning", "mindmap"],
  directions: ["narratives", "visuals", "quality"],
};
const COPY: Record<Phase, { lead: string; rest: string; sub: string }> = {
  strategy: { lead: "Building your strategy.", rest: "You'll review it next.", sub: "Research, your customers, the commitment matrix and your position. Nothing is final until you approve it." },
  directions: { lead: "Drawing three directions.", rest: "From your approved strategy.", sub: "Each one gets an idea, a voice, a palette, a type pair and a mark." },
};

/** Re-reads ?run= when the page is shown again (the component instance may be reused across navigations). */
function useSearchParamsRun() {
  const [key, setKey] = useState("");
  useEffect(() => { queueMicrotask(() => setKey(location.search)); });
  return key;
}

/** Runs one phase of the engine and shows calm progress. Strategy ends on the overview for approval; directions end on the directions screen. */
export default function Generate() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("strategy");
  const [state, setState] = useState<Partial<Record<EngineStep, "start" | "done">>>({});
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const runKey = useSearchParamsRun();
  const started = useRef("");

  useEffect(() => {
    // Next keeps visited pages alive in the background (cacheComponents), so a second visit to /generate would show the
    // previous run's frozen state. Each navigation carries a run id; a new id (or a retry) starts a clean run.
    const run = `${new URLSearchParams(location.search).get("run") ?? ""}:${attempt}`;
    if (started.current === run) return;
    started.current = run;
    queueMicrotask(() => { setState({}); setError(null); });
    const brief = loadBrief(id);
    if (!brief) { queueMicrotask(() => setError("Brand not found in this browser.")); return; }
    const ph: Phase = brief.approved && brief.matrix ? "directions" : "strategy";
    if (ph === "directions" && brief.narratives.length && brief.status !== "generating") { router.replace(`/b/${id}/narratives`); return; }
    if (ph === "strategy" && brief.status === "review") { router.replace(`/b/${id}/overview`); return; }
    queueMicrotask(() => setPhase(ph));
    const next = ph === "strategy" ? `/b/${id}/overview` : `/b/${id}/narratives`;
    let gotFinal = false;
    let lastByte = Date.now();
    let saved = false; // a checkpoint from THIS run reached the browser
    let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
    // Hard navigation fallback: if the client router doesn't move within 2.5 s, load the page directly.
    const go = () => { router.replace(next); setTimeout(() => { if (location.pathname.endsWith("/generate")) location.assign(next); }, 2500); };
    // Watchdog: a stream that goes silent (pings stop: function timeout, proxy, sleeping tab) never hangs the page.
    const watch = setInterval(() => {
      if (gotFinal) return clearInterval(watch);
      if (Date.now() - lastByte > 40000) { clearInterval(watch); reader?.cancel().catch(() => {}); salvage("no data for 40 s"); }
    }, 5000);

    const salvage = (e: unknown) => {
      if (gotFinal) return;
      gotFinal = true;
      clearInterval(watch);
      console.error("generate:", e);
      const cur = loadBrief(id);
      if (saved && ph === "directions" && cur?.narratives.length) { saveBrief({ ...cur, status: "narratives" }); go(); return; }
      if (saved && ph === "strategy" && cur?.matrix && cur.axes) { saveBrief({ ...cur, status: "review" }); go(); return; }
      setError(`Generation stopped: ${String(e).replace(/^(TypeError|Error): /, "").slice(0, 300)}. Your progress is saved.`);
    };

    (async () => {
      setError(null);
      const res = await fetch(`/api/engine?phase=${ph}`, { method: "POST", body: JSON.stringify(wire(ph === "directions" ? { ...brief, narratives: [] } : brief)) });
      if (!res.ok || !res.body) throw new Error(`server answered ${res.status} ${(await res.text().catch(() => "")).slice(0, 200)}`);
      reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        lastByte = Date.now();
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop()!;
        for (const line of lines) {
          if (!line.trim()) continue;
          let ev: EngineEvent;
          try { ev = JSON.parse(line) as EngineEvent; } catch { console.error("generate: bad line", line.slice(0, 200)); continue; }
          if (ev.type === "ping") continue;
          if (ev.type === "checkpoint") { try { saveBrief(rehydrate({ ...ev.brief, status: "generating" }, brief)); saved = true; } catch (e) { console.error("generate: checkpoint save", e); } continue; }
          if (ev.type === "step") setState((s) => ({ ...s, [ev.step]: ev.status }));
          else if (ev.type === "brief") { gotFinal = true; clearInterval(watch); try { saveBrief(rehydrate(ev.brief, brief)); } catch (e) { console.error("generate: final save", e); } finally { go(); } return; }
          else if (ev.type === "error") throw new Error(ev.message);
        }
      }
      if (!gotFinal) salvage("stream ended early");
    })().catch(salvage);
    return () => clearInterval(watch);
  }, [id, router, attempt, runKey]);

  const steps = PHASE_STEPS[phase];
  const c = COPY[phase];
  return (
    <main className="flex-1 bg-canvas min-h-screen app-ui">
      <header className="mx-auto max-w-[680px] px-5 sm:px-6 h-16 flex items-center"><Wordmark /></header>
      <div className="mx-auto max-w-[680px] px-5 sm:px-6 pt-8 sm:pt-14 pb-24">
        <h1 className="headline text-[34px] sm:text-[48px]">{c.lead} <span className="soft">{c.rest}</span></h1>
        <p className="mt-4 text-[16px] leading-relaxed text-muted">{c.sub}</p>

        <ol className="mt-10 rounded-[28px] bg-white shadow-soft divide-y divide-line">
          {steps.map((k) => {
            const st = state[k];
            const title = ENGINE_STEPS.find((s) => s.key === k)!.title;
            return (
              <li key={k} className="flex items-center gap-4 px-5 sm:px-6 h-16">
                {st === "done" ? <span className="size-6 rounded-full bg-ink text-white grid place-items-center shrink-0"><Check size={14} /></span>
                  : st === "start" ? <span className="size-6 grid place-items-center shrink-0"><span className="size-2.5 rounded-full bg-ink pulse-dot" /></span>
                  : <span className="size-6 rounded-full border border-line shrink-0" />}
                <span className={cx("text-[16px]", !st && "text-muted")}>{title}</span>
                {st === "start" && <span className="ml-auto text-[13px] text-muted">working…</span>}
              </li>
            );
          })}
        </ol>

        {error && (
          <div className="mt-6 rounded-[24px] bg-white shadow-soft p-6">
            <p className="text-[15px]">{error}</p>
            <button onClick={() => { setState({}); setAttempt((a) => a + 1); }} className="mt-4 h-11 px-6 rounded-pill bg-ink text-white text-[15px] cursor-pointer">Continue where it stopped</button>
          </div>
        )}
      </div>
    </main>
  );
}
