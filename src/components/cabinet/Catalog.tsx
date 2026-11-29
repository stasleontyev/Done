"use client";
import { LockControl, isLocked, useRole } from "./Lock";
import { SPECS } from "@/lib/engine/specs";
import { wire } from "@/lib/store";
import { useState, type ReactNode } from "react";
import { ArrowLeft, Bell, Lock, RefreshCw } from "lucide-react";
import { cx } from "@/components/ui";
import type { Brief, Narrative } from "@/lib/brief";
import { CATALOG, GROUPS, nextPlanFor, planName, statusOf, type CatalogItem, type Group, type Plan } from "@/lib/tiers";
import { H } from "./shared";

/** Tiny markdown renderer for generated text assets: headings, lists, bold, paragraphs. */
export function Md({ text }: { text: string }) {
  const inline = (s: string): ReactNode[] => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p));
  const out: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => { if (list.length) out.push(<ul key={out.length} className="list-disc pl-5 space-y-1.5 my-3">{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>); list = []; };
  for (const raw of text.split("\n")) {
    const l = raw.trim();
    const li = l.match(/^([-*]|\d+\.)\s+(.*)/);
    if (li) { list.push(li[2]); continue; }
    flush();
    if (!l) continue;
    const h = l.match(/^(#{1,4})\s+(.*)/);
    if (h) out.push(<div key={out.length} className={cx("font-medium mt-6 first:mt-0 mb-2", h[1].length <= 2 ? "headline text-[26px]" : "text-[18px]")}>{inline(h[2])}</div>);
    else out.push(<p key={out.length} className="my-3">{inline(l)}</p>);
  }
  flush();
  return <div className="text-[16px] leading-[1.6] max-w-[720px]">{out}</div>;
}

const GROUP_SUB: Record<Group, string> = {
  "Brand platform": "Why the company exists and what it promises. Every other asset points back here.",
  "Verbal identity": "How the brand talks, and the words it never uses.",
  "Visual identity": "Logo, colour, type and imagery.",
  Applications: "Where the brand shows up. Slots follow your business profile: SaaS.",
  Partners: "Everything others need to show your brand correctly.",
  "Sound and video": "How the brand sounds and moves.",
  "Coming soon": "On our list. They join a plan when the quality is good enough.",
};

type Props = {
  b: Brief; group?: Group; plan: Plan;
  onOpen: (item: CatalogItem) => void; onUpgrade: (p: Plan) => void; onNotify: (id: string) => void;
};

/** All catalog assets of a group (or every group), each open, locked or soon. */
export function Catalog({ b, group, plan, onOpen, onUpgrade, onNotify }: Props) {
  const groups = group ? [group] : GROUPS;
  const all = CATALOG.filter((i) => i.tier !== "soon");
  const open = all.filter((i) => statusOf(i, plan) === "open").length;
  return (
    <>
      <H sub={group ? GROUP_SUB[group] : `${open} of ${all.length} assets are in your ${planName(plan)} plan. Locked ones show an example from a demo brand.`}>{group ?? "All assets"}</H>
      <div className="space-y-12">
        {groups.map((g) => {
          const items = CATALOG.filter((i) => i.group === g);
          return (
            <section key={g}>
              {!group && <div className="mb-4 flex items-baseline gap-3"><span className="text-[20px] font-medium">{g}</span><span className="text-[14px] text-muted">{items.length}</span></div>}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.map((i) => <Card key={i.id} b={b} item={i} plan={plan} onOpen={onOpen} onUpgrade={onUpgrade} onNotify={onNotify} />)}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}

function Card({ b, item, plan, onOpen, onUpgrade, onNotify }: Omit<Props, "group"> & { item: CatalogItem }) {
  const st = statusOf(item, plan);
  const done = item.kind === "section" || !!b.extras?.[item.id];
  if (st === "soon") {
    const on = b.notify?.includes(item.id);
    return (
      <div className="rounded-[24px] border border-dashed border-black/15 p-6 flex flex-col min-h-[150px]">
        <div className="flex justify-between items-start gap-3"><span className="text-[17px] font-medium">{item.name}</span><span className="h-6 px-2.5 leading-6 rounded-pill bg-surface text-[12px] text-muted shrink-0">Soon</span></div>
        <p className="mt-2 text-[14px] text-muted leading-snug">{item.what}{item.soonTier && ` Joins ${planName(item.soonTier)}.`}</p>
        <button onClick={() => onNotify(item.id)} disabled={on} className="mt-auto pt-5 self-start text-[14px] inline-flex items-center gap-2 cursor-pointer disabled:cursor-default disabled:text-muted">
          <Bell size={14} /> {on ? "We'll let you know" : "Notify me"}
        </button>
      </div>
    );
  }
  if (st === "locked") {
    const to = nextPlanFor(item)!;
    return (
      <div className="rounded-[24px] bg-[#ececec] p-6 flex flex-col min-h-[150px]">
        <div className="flex justify-between items-start gap-3"><span className="text-[17px] font-medium text-ink/60">{item.name}</span><span className="h-6 px-2.5 rounded-pill bg-white/70 text-[12px] text-muted shrink-0 inline-flex items-center gap-1"><Lock size={11} />{planName(to)}</span></div>
        <p className="mt-2 text-[14px] text-muted leading-snug">{item.what}</p>
        {item.example && <p className="mt-3 text-[13px] text-ink/45 italic leading-snug line-clamp-2">Example: {item.example}</p>}
        <button onClick={() => onUpgrade(to)} className="mt-auto pt-5 self-start text-[14px] font-medium cursor-pointer hover:underline underline-offset-4">Upgrade to {planName(to)}</button>
      </div>
    );
  }
  return (
    <button onClick={() => onOpen(item)} className="text-left rounded-[24px] bg-white shadow-soft p-6 flex flex-col min-h-[150px] cursor-pointer hover:shadow-lift transition">
      <div className="flex justify-between items-start gap-3">
        <span className="text-[17px] font-medium">{item.name}</span>
        <span className={cx("h-6 px-2.5 leading-6 rounded-pill text-[12px] shrink-0", item.kind === "planned" ? "bg-surface text-muted" : done ? "bg-ink text-white" : "bg-surface text-ink")}>
          {item.kind === "planned" ? "In your plan, shipping next" : done ? "Ready" : "Generate"}
        </span>
      </div>
      <p className="mt-2 text-[14px] text-muted leading-snug">{item.what}</p>
      {item.kind === "image" && b.extras?.[item.id]?.url && <img src={b.extras[item.id].url} alt="" className="mt-4 rounded-[14px] aspect-[16/9] object-cover w-full" />}
    </button>
  );
}

/** One on-demand catalog asset: generate, read, regenerate with notes. */
export function ExtraAsset({ b, n, item, onSave, onBack, onLock }: { onLock?: (key: string, locked: boolean) => void; b: Brief; n: Narrative; item: CatalogItem; onSave: (v: { md?: string; url?: string; urls?: { url: string; label: string }[]; at: string; model?: string }) => void; onBack: () => void }) {
  const cur = b.extras?.[item.id];
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [role] = useRole(b);
  const blocked = isLocked(b, `extra:${item.id}`) && role !== "admin";
  async function gen() {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/catalog", { method: "POST", body: JSON.stringify({ brief: wire(b), narrativeId: n.id, itemId: item.id, note: note || undefined }) });
      const j = (await r.json()) as { md?: string; url?: string; urls?: { url: string; label: string }[]; at?: string; model?: string; error?: string };
      if (!r.ok || j.error) throw new Error(j.error ?? "failed");
      onSave({ md: j.md, url: j.url ?? undefined, urls: j.urls, at: j.at ?? new Date().toISOString(), model: j.model });
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  }
  return (
    <div>
      <button onClick={onBack} className="mb-6 text-[14px] text-muted inline-flex items-center gap-2 cursor-pointer hover:text-ink"><ArrowLeft size={14} /> {item.group}</button>
      <H sub={item.what}>{item.name}</H>
      {item.kind === "planned" ? (
        <div className="rounded-[28px] border border-dashed border-line p-12 text-center text-muted">This asset is in your plan. Its generator ships next; you&apos;ll find it here without doing anything.</div>
      ) : (
        <>
          <div className="rounded-[28px] bg-white shadow-soft p-7">
            {cur?.md && <Md text={cur.md} />}
            {SPECS[item.id] && <p className="mb-5 text-[13px] text-muted">Spec: {SPECS[item.id].note}</p>}
            {busy && SPECS[item.id] && <div className={cx("grid gap-3 mb-5", SPECS[item.id].frames.length > 2 ? "grid-cols-3" : "grid-cols-2")}>{SPECS[item.id].frames.map((f) => <div key={f.label} className="rounded-[14px] bg-[#e7e7e5] animate-pulse" style={{ aspectRatio: `${f.w} / ${f.h}` }} />)}</div>}
            {!busy && cur?.urls?.length ? (
              <div className={cx("grid gap-3 items-start", cur.urls.length > 2 ? "grid-cols-3" : "grid-cols-2")}>
                {cur.urls.map((u) => (
                  <a key={u.url} href={u.url} target="_blank" rel="noopener noreferrer" className="block">
                    <img src={u.url} alt={u.label} className="rounded-[14px] w-full ring-1 ring-black/5" />
                    <span className="mt-1.5 block text-[12px] text-muted">{u.label} · open full size ↗</span>
                  </a>
                ))}
              </div>
            ) : cur?.url && item.kind === "image" && !busy && <img src={cur.url} alt={item.name} className="rounded-[18px] w-full" />}
            {cur?.url && item.kind === "sound" && <audio controls src={cur.url} className="w-full" />}
            {cur?.url && item.kind === "video" && /\.svg($|\?)|^data:image\/svg/.test(cur.url) && <img src={cur.url} alt={item.name} className="rounded-[18px] w-full" />}
            {cur?.url && item.kind === "video" && !/\.svg($|\?)|^data:image\/svg/.test(cur.url) && <video controls autoPlay muted loop playsInline src={cur.url} className="rounded-[18px] w-full" />}
            {!cur && !busy && <p className="text-muted text-[16px]">Not generated yet. Done writes it from your approved strategy and the {n.title} direction.</p>}
            {busy && <p className="text-muted text-[16px] inline-flex items-center gap-2"><RefreshCw size={15} className="animate-spin" /> {item.kind === "video" ? "Animating your logo, up to a minute…" : "Generating, usually 10 to 40 seconds…"}</p>}
            {cur?.model && <p className="mt-5 text-[12px] text-muted">{cur.model} · {new Date(cur.at).toLocaleString()}</p>}
          </div>
          <div className="mt-4 rounded-[28px] bg-white shadow-soft p-7">
            <div className="text-[13px] text-muted mb-3">{cur ? "What should change?" : "Anything to keep in mind? Optional."}</div>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder={cur ? "Shorter, warmer, mention invoices…" : "e.g. we launch in Germany first"}
              className="w-full rounded-[18px] bg-canvas ring-1 ring-black/5 p-4 text-[15px] outline-none focus:ring-ink/30 resize-y" />
            <div className="mt-4 flex items-center gap-3 flex-wrap">
              <button onClick={gen} disabled={busy || blocked} className="h-11 px-6 rounded-pill bg-ink text-white text-[15px] inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed">
                <RefreshCw size={15} className={busy ? "animate-spin" : ""} /> {cur ? "Regenerate" : "Generate"}
              </button>
              {onLock && cur && <LockControl b={b} assetKey={`extra:${item.id}`} onLock={onLock} />}
            </div>
            {err && <p className="mt-3 text-[14px] text-muted">Couldn&apos;t generate: {err}</p>}
          </div>
        </>
      )}
    </div>
  );
}
