"use client";
import { useState } from "react";
import { FileUp, GitBranch, Type, X } from "lucide-react";
import { Button, cx } from "@/components/ui";
import type { Brief } from "@/lib/brief";
import type { CheckResult } from "@/lib/check";
import { H } from "./shared";

type Source = "text" | "files" | "repo";
type Att = { name: string; mediaType: string; data: string; size: number };
type Run = { id: number; label: string; at: string; result: CheckResult & { files?: string[] } };

const SOURCES = [
  { k: "text", t: "Paste text", icon: Type, d: "A post, headline, email or page copy" },
  { k: "files", t: "Upload files", icon: FileUp, d: "Images, PDFs, decks: up to 6" },
  { k: "repo", t: "Connect a repo", icon: GitBranch, d: "We read copy and styles from a public GitHub repo" },
] as const;

const STEPS = [
  ["Exact checks", "Colors against your palette, banned words, fonts, logo use."],
  ["Judgment", "Tone, word choice and visual fit, against your narrative and rules."],
  ["Why", "Every issue points to the rule and the matrix cell it protects."],
  ["Fix", "A corrected version. If rules conflict, it asks a human instead."],
];

const readAsDataURL = (f: File) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(f); });

export function Manager({ b }: { b: Brief }) {
  const [src, setSrc] = useState<Source>("text");
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Att[]>([]);
  const [repo, setRepo] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [runs, setRuns] = useState<Run[]>([]);
  const [open, setOpen] = useState<number | null>(null);

  async function addFiles(list: File[]) {
    const atts = await Promise.all(list.slice(0, 6 - files.length).map(async (f) => ({ name: f.name, mediaType: f.type || "application/octet-stream", data: await readAsDataURL(f), size: f.size })));
    setFiles([...files, ...atts]);
  }

  async function run() {
    setBusy(true); setErr(null);
    try {
      const r = src === "repo"
        ? await fetch("/api/check-repo", { method: "POST", body: JSON.stringify({ brief: b, repo }) })
        : await fetch("/api/check", { method: "POST", body: JSON.stringify({ brief: b, content: src === "text" ? text : files.map((f) => f.name).join(", "), files: src === "files" ? files.map((f) => ({ name: f.name, mediaType: f.mediaType, data: f.data })) : undefined }) });
      const result = await r.json();
      if (!r.ok) throw new Error(result.error || "Check failed");
      const label = src === "repo" ? repo : src === "files" ? files.map((f) => f.name).join(", ") : text.slice(0, 60);
      const id = Date.now();
      setRuns([{ id, label, at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), result }, ...runs]);
      setOpen(id);
    } catch (e) { setErr(e instanceof Error ? e.message : "Check failed"); }
    setBusy(false);
  }

  const ready = src === "text" ? text.trim().length > 3 : src === "files" ? files.length > 0 : /\//.test(repo);

  return (
    <>
      <H sub="Give it anything your team or your agents made. It tells you if it sounds and looks like you, why not, and how to fix it.">Brand manager</H>

      <div className="grid sm:grid-cols-4 gap-3 mb-10">
        {STEPS.map(([t, d], i) => (
          <div key={t} className="rounded-[20px] bg-surface p-5">
            <div className="text-[13px] text-muted">{i + 1}</div>
            <div className="font-semibold mt-2">{t}</div>
            <div className="text-[14px] text-muted mt-1">{d}</div>
          </div>
        ))}
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        {SOURCES.map((s) => (
          <button key={s.k} onClick={() => setSrc(s.k)} className={cx("text-left rounded-[20px] border p-5 transition cursor-pointer", src === s.k ? "border-ink shadow-[0_0_0_1px_var(--ink)]" : "border-line hover:border-ink/30")}>
            <s.icon size={18} />
            <div className="font-semibold mt-3">{s.t}</div>
            <div className="text-[14px] text-muted">{s.d}</div>
          </button>
        ))}
      </div>

      <div className="mt-4">
        {src === "text" && (
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} placeholder="Paste a LinkedIn post, a landing headline, a CSS snippet with colors…"
            className="w-full p-6 rounded-[24px] bg-white shadow-soft focus:border-ink outline-none text-[17px] resize-none" />
        )}
        {src === "files" && (
          <div className="rounded-[24px] border border-dashed border-line p-6">
            <label className="block text-center cursor-pointer py-4">
              <FileUp className="mx-auto text-muted" />
              <div className="mt-2">Drop files or click to add</div>
              <div className="text-[13px] text-muted">PNG, JPG, PDF</div>
              <input type="file" multiple accept="image/*,application/pdf" className="hidden" onChange={(e) => addFiles(Array.from(e.target.files ?? []))} />
            </label>
            {files.length > 0 && (
              <div className="mt-4 grid sm:grid-cols-3 gap-3">
                {files.map((f, i) => (
                  <div key={i} className="relative rounded-[16px] border border-line overflow-hidden">
                    {f.mediaType.startsWith("image/")
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={f.data} alt={f.name} className="h-28 w-full object-cover" />
                      : <div className="h-28 grid place-items-center bg-surface text-[13px] text-muted">PDF</div>}
                    <div className="p-2 text-[12px] truncate">{f.name}</div>
                    <button onClick={() => setFiles(files.filter((_, j) => j !== i))} className="absolute top-2 right-2 size-7 rounded-full bg-white/90 grid place-items-center cursor-pointer"><X size={14} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {src === "repo" && (
          <div className="rounded-[24px] bg-white shadow-soft p-6">
            <input value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="github.com/owner/repo" className="w-full bg-transparent border-b border-line focus:border-ink outline-none py-3 text-[17px]" />
            <p className="mt-3 text-[14px] text-muted">We read the README, styles, theme and page files. For private repos and checks on every pull request, connect GitHub in Integrations.</p>
          </div>
        )}
      </div>
      <div className="mt-4 flex items-center gap-4">
        <Button onClick={run} disabled={!ready || busy}>{busy ? "Checking…" : "Check against the brand"}</Button>
        {err && <span className="text-[14px] text-red-600">{err}</span>}
      </div>

      {runs.length > 0 && (
        <div className="mt-12">
          <div className="text-[13px] text-muted mb-3">Checks</div>
          <div className="space-y-3">
            {runs.map((r) => (
              <div key={r.id} className="rounded-[24px] bg-white shadow-soft">
                <button onClick={() => setOpen(open === r.id ? null : r.id)} className="w-full p-5 flex items-center gap-5 text-left cursor-pointer">
                  <span className="headline text-[32px] w-14">{r.result.score}</span>
                  <span className="flex-1 min-w-0"><span className="block truncate">{r.label}</span><span className="block text-[13px] text-muted">{r.result.summary}</span></span>
                  {r.result.needsHuman && <span className="px-3 h-7 leading-7 rounded-pill bg-surface text-[12px]">Needs a human</span>}
                  <span className="text-[13px] text-muted">{r.at}</span>
                </button>
                {open === r.id && (
                  <div className="px-5 pb-5 space-y-2 rise">
                    {r.result.files && <div className="text-[13px] text-muted">Read: {r.result.files.join(", ")}</div>}
                    {r.result.violations.map((v, i) => (
                      <div key={i} className="rounded-[18px] bg-surface p-4 flex gap-3">
                        <span className={cx("mt-1.5 size-2 rounded-full shrink-0", v.severity === "error" ? "bg-ink" : "bg-muted")} />
                        <div>
                          <div className="text-[12px] text-muted">Rule {v.ruleId} · protects {v.matrixCell}</div>
                          <div className="text-[15px] mt-0.5">{v.message}</div>
                        </div>
                      </div>
                    ))}
                    {r.result.violations.length === 0 && <div className="text-[15px] text-muted">No issues. Ship it.</div>}
                    {r.result.fixed && (
                      <div className="rounded-[18px] border border-line p-4">
                        <div className="text-[12px] text-muted mb-1">Fixed version</div>
                        <p className="text-[15px] whitespace-pre-line">{r.result.fixed}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
