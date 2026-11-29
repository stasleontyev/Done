"use client";
import { wire } from "@/lib/store";
import { useEffect, useState } from "react";
import { Check as CheckIcon, AlertTriangle, X, Sparkles } from "lucide-react";
import type { Brief, Narrative } from "@/lib/brief";
import { checkDirection, deltaE, mergeJudge, type Check, type Level } from "@/lib/validate";

const ORDER: Level[] = ["blocker", "critical", "warn", "tip", "pass"];
const ICON: Record<Level, React.ReactNode> = {
  blocker: <X size={14} className="text-[#d33]" />, critical: <X size={14} className="text-[#d33]" />,
  warn: <AlertTriangle size={14} className="text-[#c80]" />, tip: <Sparkles size={14} className="text-muted" />, pass: <CheckIcon size={14} className="text-[#2a8a4a]" />,
};

/** Post-generation report for a direction: code checks always, the judge on demand. */
export function QualityCheck({ b, n, onJudged, className = "" }: { b: Brief; n: Narrative; onJudged?: (checks: Check[]) => void; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(false);
  const media = useMediaChecks(n);
  const code = checkDirection(b, n);
  const base = { ...code, checks: [...code.checks, ...media] };
  const judged = b.judged?.[n.id] as Check[] | undefined;
  const r = judged ? mergeJudge(base, judged) : base;
  const sorted = [...r.checks].sort((x, y) => ORDER.indexOf(x.level) - ORDER.indexOf(y.level));
  const issues = sorted.filter((c) => c.level !== "pass");
  const shown = open ? sorted : issues.slice(0, 4);

  async function judge() {
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/validate", { method: "POST", body: JSON.stringify({ brief: wire(b), narrativeId: n.id }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? res.statusText);
      onJudged?.(j.checks);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  }

  return (
    <section className={`rounded-[28px] bg-white shadow-soft p-6 sm:p-7 ${className}`}>
      <div className="flex flex-wrap items-start gap-4 justify-between">
        <div>
          <div className="text-[12px] text-muted">Quality check</div>
          <div className="mt-2 flex items-baseline gap-2"><span className="headline text-[44px] leading-none">{r.score}</span><span className="text-muted text-[14px]">/ 100</span></div>
          <div className="mt-1 text-[13px] text-muted">{r.needsHuman ? "Needs a human look before you use it." : issues.length ? `${issues.length} thing${issues.length > 1 ? "s" : ""} to refine.` : "Holds up."} {r.judged ? "Checked by code and an AI art director." : "Checked by code: colour, contrast, mark, type, words."}</div>
        </div>
        <button onClick={judge} disabled={busy} className="h-10 px-4 rounded-pill bg-canvas text-[14px] inline-flex items-center gap-2 cursor-pointer disabled:opacity-50">
          <Sparkles size={14} /> {busy ? "Reviewing…" : r.judged ? "Review again" : "Art director review"}
        </button>
      </div>
      {err && <p className="mt-3 text-[13px] text-muted">{err}</p>}
      <ul className="mt-5 space-y-2.5">
        {shown.map((c) => (
          <li key={c.id + c.msg} className="flex gap-3 text-[14px] leading-snug">
            <span className="mt-0.5 shrink-0">{ICON[c.level]}</span>
            <span><span className="text-muted">{c.area} · </span>{c.msg}{c.fix && <span className="block text-muted mt-0.5">→ {c.fix}</span>}</span>
          </li>
        ))}
      </ul>
      {sorted.length > shown.length || open ? (
        <button onClick={() => setOpen(!open)} className="mt-4 text-[13px] text-muted underline underline-offset-4 cursor-pointer">{open ? "Show issues only" : `Show all ${sorted.length} checks`}</button>
      ) : null}
    </section>
  );
}

/** Checks that need the browser: the photo's colour grade against the palette, and sound lengths. */
function useMediaChecks(n: Narrative): Check[] {
  const [out, setOut] = useState<Check[]>([]);
  useEffect(() => {
    let alive = true;
    const found: Check[] = [];
    const jobs: Promise<void>[] = [];
    if (n.photo && /^(https:|data:image)/.test(n.photo)) jobs.push(new Promise((res) => {
      const img = new Image(); img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const c = document.createElement("canvas"); c.width = c.height = 24;
          const x = c.getContext("2d")!; x.drawImage(img, 0, 0, 24, 24);
          const d = x.getImageData(0, 0, 24, 24).data; const buckets = new Map<string, number>();
          for (let i = 0; i < d.length; i += 4) { const k = [d[i], d[i + 1], d[i + 2]].map((v) => (v >> 5) << 5).map((v) => v.toString(16).padStart(2, "0")).join(""); buckets.set(k, (buckets.get(k) ?? 0) + 1); }
          const top = [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => `#${k}`);
          const far = top.map((h) => Math.min(...n.palette.map((p) => deltaE(h, p.hex)))).reduce((a, b) => a + b, 0) / top.length;
          found.push(far > 35 ? { id: "image-grade", area: "Imagery", level: "tip", msg: `The photo's main colours (${top.join(", ")}) drift from the palette.`, fix: "Regenerate Imagery and name the palette colours in the prompt.", by: "code" }
            : { id: "image-grade", area: "Imagery", level: "pass", msg: "The photo's colour grade sits close to the palette.", by: "code" });
        } catch { /* CORS-tainted canvas: skip */ }
        res();
      };
      img.onerror = () => { found.push({ id: "image-load", area: "Imagery", level: "warn", msg: "The atmosphere photo doesn't load.", by: "code" }); res(); };
      img.src = n.photo!;
    }));
    for (const s of (n.sounds ?? []).filter((x) => x.kind === "logo")) jobs.push(new Promise((res) => {
      const a = new Audio(); a.preload = "metadata";
      a.onloadedmetadata = () => { const t = a.duration; if (Number.isFinite(t) && (t < 1.5 || t > 7)) found.push({ id: `sound-len-${s.id}`, area: "Sound", level: "warn", msg: `${s.name} is ${t.toFixed(1)} s; a sound logo works at 2–6 s.`, by: "code" }); res(); };
      a.onerror = () => { found.push({ id: `sound-load-${s.id}`, area: "Sound", level: "warn", msg: `${s.name} doesn't play.`, by: "code" }); res(); };
      a.src = s.url;
    }));
    Promise.all(jobs).then(() => { if (alive) setOut(found); });
    return () => { alive = false; };
  }, [n.photo, n.sounds, n.palette]);
  return out;
}
