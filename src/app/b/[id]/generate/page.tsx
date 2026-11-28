"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Button, Wordmark } from "@/components/ui";
import type { EngineEvent, Matrix, Persona } from "@/lib/brief";
import { loadBrief, saveBrief } from "@/lib/store";

type FeedItem = Extract<EngineEvent, { type: "step" }> & { done: boolean };

export default function Generate() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const started = useRef(-1);

  useEffect(() => {
    if (started.current === attempt) return;
    started.current = attempt;
    const brief = loadBrief(id);
    if (!brief) { queueMicrotask(() => setError("Brand not found in this browser.")); return; }
    if (brief.narratives.length && brief.status !== "generating") { router.replace(`/b/${id}/narratives`); return; }
    let gotFinal = false;

    // If the connection drops after the directions are written, we already have what we need.
    const salvage = (e: unknown) => {
      if (gotFinal) return;
      const cur = loadBrief(id);
      if (cur?.narratives.length) { saveBrief({ ...cur, status: "narratives" }); setFinished(true); return; }
      setError(`The connection dropped (${String(e).replace(/^TypeError: /, "")}). Your progress is saved.`);
    };

    (async () => {
      setError(null);
      const res = await fetch("/api/engine", { method: "POST", body: JSON.stringify({ ...brief, narratives: [] }) });
      if (!res.body) return setError("No stream");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop()!;
        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line) as EngineEvent;
          if (ev.type === "ping") continue;
          if (ev.type === "checkpoint") { saveBrief({ ...ev.brief, status: "generating" }); continue; }
          if (ev.type === "step") {
            setFeed((f) => {
              const i = f.findIndex((x) => x.step === ev.step);
              const item = { ...ev, done: ev.status === "done" };
              return i === -1 ? [...f, item] : f.map((x, j) => (j === i ? item : x));
            });
          } else if (ev.type === "brief") {
            gotFinal = true;
            saveBrief(ev.brief);
            setFinished(true);
          } else if (ev.type === "error") setError(ev.message);
        }
      }
      if (!gotFinal) salvage("stream ended early");
    })().catch(salvage);
  }, [id, router, attempt]);

  return (
    <main className="flex-1 pb-32 bg-canvas min-h-screen app-ui">
      <header className="mx-auto max-w-[760px] px-6 h-20 flex items-center"><Wordmark /></header>
      <div className="mx-auto max-w-[760px] px-6">
        <h1 className="headline text-[40px] sm:text-[56px] mt-6">{finished ? "Ready." : "The engine is at work"}</h1>
        <p className="text-muted mt-3 text-[17px]">You&apos;ll choose, not fill in. Here&apos;s what it&apos;s doing.</p>

        <div className="mt-10 space-y-3">
          {feed.map((it) => (
            <div key={it.step} className="rise rounded-card bg-white shadow-soft p-7">
              <div className="flex items-center gap-3">
                {it.done ? (
                  <span className="size-6 rounded-full bg-ink text-white grid place-items-center"><Check size={14} /></span>
                ) : (
                  <span className="size-6 rounded-full bg-ink pulse-dot" />
                )}
                <span className="text-[17px] font-medium">{it.title}</span>
              </div>
              {it.done && <StepBody it={it} />}
            </div>
          ))}
        </div>
        {error && (
          <div className="mt-6 rounded-[24px] bg-white shadow-soft p-6">
            <p className="text-[15px]">{error}</p>
            <button onClick={() => { setFeed([]); setAttempt((a) => a + 1); }} className="mt-4 h-11 px-6 rounded-pill bg-ink text-white text-[15px] cursor-pointer">Continue where it stopped</button>
          </div>
        )}
      </div>

      {finished && (
        <div className="fixed bottom-0 inset-x-0 pb-6 pt-10 bg-gradient-to-t from-white via-white to-white/0">
          <div className="mx-auto max-w-[760px] px-6">
            <Button size="lg" className="w-full rise" onClick={() => router.push(`/b/${id}/narratives`)}>See your 3 directions</Button>
          </div>
        </div>
      )}
    </main>
  );
}

function StepBody({ it }: { it: FeedItem }) {
  if (it.step === "personas") {
    const ps = it.data as Persona[];
    return (
      <div className="mt-5 grid sm:grid-cols-3 gap-3">
        {ps.map((p) => (
          <div key={p.name} className="rounded-[24px] bg-white p-5">
            <div className="font-semibold">{p.name}</div>
            <div className="text-muted text-[14px] mt-1">{p.who}</div>
            <div className="text-[14px] mt-3 italic">“{p.quote}”</div>
          </div>
        ))}
      </div>
    );
  }
  if (it.step === "matrix") {
    const m = it.data as Matrix;
    const cells: [string, string][] = [
      ["Identity", m.identity], ["Purpose", m.purpose], ["Aims", m.aims], ["Onlyness", m.onlyness], ["Mores", m.mores], ["Values", m.values.join(" · ")],
    ];
    return (
      <div className="mt-5 grid grid-cols-2 gap-3">
        {cells.map(([k, v]) => (
          <div key={k} className="rounded-[24px] bg-white p-5">
            <div className="text-[12px] uppercase tracking-[0.08em] text-muted">{k}</div>
            <div className="mt-1 text-[15px]">{v}</div>
          </div>
        ))}
      </div>
    );
  }
  if (it.step === "mindmap" || it.step === "narratives") {
    return (
      <div className="mt-4 flex flex-wrap gap-2">
        {(it.data as string[]).map((k) => <span key={k} className="px-4 h-9 leading-9 rounded-pill bg-white text-[15px]">{k}</span>)}
      </div>
    );
  }
  return it.detail ? <p className="mt-3 text-muted">{it.detail}</p> : null;
}
