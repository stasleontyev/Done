"use client";
import { useMemo, useState } from "react";
import { Download, Search, X } from "lucide-react";
import { cx } from "@/components/ui";
import type { AssetRecord, Brief } from "@/lib/brief";
import { TYPE_LABEL, searchLibrary } from "@/lib/library";
import { H, download } from "./shared";

const fmt = (iso: string) => new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Preview({ r, big }: { r: AssetRecord; big?: boolean }) {
  const h = big ? "h-64" : "h-36";
  if (r.type === "sound" && r.url) {
    return (
      <div className={cx("rounded-[16px] bg-canvas flex flex-col justify-center gap-3 px-4", h)} onClick={(e) => e.stopPropagation()}>
        <div className="text-[13px] text-muted">{r.tags.includes("sound logo") ? "Sound logo" : r.tags.includes("brand voice") ? "Brand voice" : "UI sound"}</div>
        <audio controls preload="none" src={r.url} className="w-full h-9" />
      </div>
    );
  }
  if (r.url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={r.url} alt={r.name} className={cx("w-full object-cover rounded-[16px] bg-surface", h)} />;
  }
  if (r.type === "logo" && r.data) {
    return (
      <div className={cx("rounded-[16px] bg-canvas grid place-items-center", h)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/svg+xml;utf8,${encodeURIComponent(r.data)}`} alt={r.name} className={big ? "size-32" : "size-16"} />
      </div>
    );
  }
  if (r.type === "palette" && r.data) {
    const hexes = r.data.split("\n").map((l) => l.split(" ")[0]);
    return <div className={cx("rounded-[16px] overflow-hidden flex", h)}>{hexes.map((x) => <div key={x} className="flex-1" style={{ background: x }} />)}</div>;
  }
  if (r.type === "typography" && r.data) {
    const [d, t] = r.data.split("\n");
    return <div className={cx("rounded-[16px] bg-canvas p-5 flex flex-col justify-end", h)}><div style={{ fontFamily: `'${d}'`, fontWeight: 800 }} className={big ? "text-[56px] leading-none" : "text-[34px] leading-none"}>Aa</div><div className="text-[12px] text-muted mt-2">{d} / {t}</div></div>;
  }
  return <div className={cx("rounded-[16px] bg-canvas p-4 text-[13px] leading-snug text-ink/80 overflow-hidden whitespace-pre-line", h)}>{r.data}</div>;
}

/** Searchable storage of every generated asset and all its versions. */
export function Storage({ b }: { b: Brief }) {
  const lib = useMemo(() => [...(b.library ?? [])].sort((x, y) => y.createdAt.localeCompare(x.createdAt) || y.version - x.version), [b.library]);
  const [q, setQ] = useState("");
  const [type, setType] = useState<string>("all");
  const [dir, setDir] = useState<string>("all");
  const [latest, setLatest] = useState(false);
  const [open, setOpen] = useState<AssetRecord | null>(null);

  const types = [...new Set(lib.map((r) => r.type))];
  const dirs = [...new Set(lib.map((r) => r.direction).filter(Boolean))] as string[];
  const newest = new Map<string, number>();
  lib.forEach((r) => newest.set(r.slot, Math.max(newest.get(r.slot) ?? 0, r.version)));
  const hits = searchLibrary(lib, q)
    .filter((r) => type === "all" || r.type === type)
    .filter((r) => dir === "all" || r.direction === dir)
    .filter((r) => !latest || newest.get(r.slot) === r.version);

  function save(r: AssetRecord) {
    if (r.url) { window.open(r.url, "_blank", "noopener"); return; }
    const ext = r.type === "logo" ? "svg" : "txt";
    download(`${r.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-v${r.version}.${ext}`, r.data ?? "", r.type === "logo" ? "image/svg+xml" : "text/plain");
  }

  return (
    <>
      <H sub="Every asset the engine made for you, with all versions. Search by name, type, tag, direction or the prompt that made it. Agents search the same storage over MCP.">Storage</H>

      <div className="rounded-[28px] bg-white shadow-soft p-4 sm:p-5">
        <div className="flex items-center gap-3 h-12 px-4 rounded-pill bg-canvas ring-1 ring-black/5">
          <Search size={17} className="text-muted shrink-0" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: logo, warm palette, voice v2, portrait berlin…" className="flex-1 min-w-0 bg-transparent outline-none text-[15px]" />
          {q && <button onClick={() => setQ("")} className="text-muted cursor-pointer"><X size={16} /></button>}
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {["all", ...types].map((t) => (
            <button key={t} onClick={() => setType(t)} className={cx("h-8 px-3 rounded-pill text-[13px] cursor-pointer", type === t ? "bg-ink text-white" : "bg-canvas ring-1 ring-black/5")}>
              {t === "all" ? "All types" : TYPE_LABEL[t as AssetRecord["type"]]}
            </button>
          ))}
          <span className="w-px bg-line mx-1" />
          {["all", ...dirs].map((d) => (
            <button key={d} onClick={() => setDir(d)} className={cx("h-8 px-3 rounded-pill text-[13px] cursor-pointer", dir === d ? "bg-ink text-white" : "bg-canvas ring-1 ring-black/5")}>
              {d === "all" ? "All directions" : d}
            </button>
          ))}
          <button onClick={() => setLatest(!latest)} className={cx("h-8 px-3 rounded-pill text-[13px] cursor-pointer ml-auto", latest ? "bg-ink text-white" : "bg-canvas ring-1 ring-black/5")}>Latest versions only</button>
        </div>
      </div>

      <div className="mt-4 text-[13px] text-muted">{hits.length} of {lib.length} assets</div>
      {lib.length === 0 ? (
        <div className="mt-4 rounded-[28px] border border-dashed border-line p-12 text-center text-muted">Nothing stored yet. Assets appear here as soon as the engine makes them.</div>
      ) : (
        <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {hits.map((r) => (
            <button key={r.id} onClick={() => setOpen(r)} className="text-left rounded-[24px] bg-white shadow-soft p-3 hover:shadow-lift transition cursor-pointer">
              <Preview r={r} />
              <div className="px-1.5 pt-3 pb-1">
                <div className="flex items-center gap-2">
                  <span className="text-[12px] text-muted">{TYPE_LABEL[r.type]}</span>
                  <span className="text-[11px] px-1.5 h-5 leading-5 rounded-full bg-canvas ring-1 ring-black/5 tabular-nums">v{r.version}</span>
                  {newest.get(r.slot) === r.version && r.version > 1 && <span className="text-[11px] text-muted">latest</span>}
                </div>
                <div className="mt-1 font-medium text-[15px] leading-snug line-clamp-2">{r.name}</div>
                <div className="mt-2 flex flex-wrap gap-1">{r.tags.slice(0, 4).map((t) => <span key={t} className="text-[11px] px-2 h-5 leading-5 rounded-full bg-canvas text-muted">{t}</span>)}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 bg-black/30 flex justify-end" onClick={() => setOpen(null)}>
          <aside className="w-full max-w-[480px] h-full bg-white overflow-y-auto p-6 sm:p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[12px] text-muted">{TYPE_LABEL[open.type]} · v{open.version}</div>
                <h3 className="headline text-[26px] mt-1">{open.name}</h3>
              </div>
              <button onClick={() => setOpen(null)} className="size-9 rounded-full bg-canvas grid place-items-center cursor-pointer"><X size={16} /></button>
            </div>
            <div className="mt-5"><Preview r={open} big /></div>
            <dl className="mt-6 grid grid-cols-[110px_1fr] gap-y-2.5 text-[14px]">
              <dt className="text-muted">Type</dt><dd>{TYPE_LABEL[open.type]}</dd>
              {open.direction && <><dt className="text-muted">Direction</dt><dd>{open.direction}</dd></>}
              <dt className="text-muted">Version</dt><dd>{open.version} of {newest.get(open.slot)}</dd>
              <dt className="text-muted">Created</dt><dd>{fmt(open.createdAt)}</dd>
              <dt className="text-muted">Source</dt><dd className="capitalize">{open.source}</dd>
              <dt className="text-muted">ID</dt><dd className="font-mono text-[12px] break-all">{open.id}</dd>
              <dt className="text-muted">Tags</dt><dd className="flex flex-wrap gap-1">{open.tags.map((t) => <button key={t} onClick={() => { setQ(t); setOpen(null); }} className="text-[12px] px-2 h-6 rounded-full bg-canvas ring-1 ring-black/5 cursor-pointer">{t}</button>)}</dd>
            </dl>
            {open.prompt && (
              <div className="mt-6">
                <div className="text-[12px] text-muted mb-1.5">Prompt</div>
                <p className="rounded-[14px] bg-canvas p-4 text-[13px] leading-relaxed font-mono">{open.prompt}</p>
              </div>
            )}
            {open.data && open.type !== "logo" && (
              <div className="mt-6">
                <div className="text-[12px] text-muted mb-1.5">Content</div>
                <p className="text-[14px] leading-relaxed whitespace-pre-line">{open.data}</p>
              </div>
            )}
            <button onClick={() => save(open)} className="mt-8 h-11 px-5 rounded-pill bg-ink text-white text-[15px] inline-flex items-center gap-2 cursor-pointer"><Download size={16} /> {open.url ? "Open file" : "Download"}</button>
          </aside>
        </div>
      )}
    </>
  );
}
