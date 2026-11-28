"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AxesBars } from "@/components/brand/NarrativeVisual";
import { Snapshots, photoOk } from "@/components/brand/Snapshots";
import { GoogleFonts, Wordmark, cx } from "@/components/ui";
import { useBrief } from "@/lib/useBrief";
import { mockRules } from "@/lib/mock";
import type { Brief } from "@/lib/brief";

export default function Narratives() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { brief, update } = useBrief(id);
  const [tab, setTab] = useState(0);
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [shooting, setShooting] = useState<Record<string, boolean>>({});
  const asked = useRef(false);

  // One atmosphere photo per narrative, in parallel. Hosted URLs are saved on the brand; data URLs stay in memory.
  useEffect(() => {
    if (!brief || asked.current) return;
    asked.current = true;
    const todo = brief.narratives.filter((n) => !photoOk(n.photo));
    if (!todo.length) return;
    queueMicrotask(() => setShooting(Object.fromEntries(todo.map((n) => [n.id, true]))));
    for (const n of todo) {
      fetch("/api/visual", { method: "POST", body: JSON.stringify({ brief, narrativeId: n.id }) })
        .then((r) => r.json() as Promise<{ url: string | null }>)
        .then(({ url }) => {
          if (!url) return;
          setPhotos((p) => ({ ...p, [n.id]: url }));
          if (url.startsWith("https://")) update((b) => ({ ...b, narratives: b.narratives.map((x) => (x.id === n.id ? { ...x, photo: url } : x)) }));
        })
        .catch(() => {})
        .finally(() => setShooting((s) => ({ ...s, [n.id]: false })));
    }
  }, [brief, update]);

  if (brief === undefined) return null;
  if (!brief) return <p className="p-10">Brand not found.</p>;
  const n = brief.narratives[tab] ?? brief.narratives[0];
  const keywords = n.keywords?.length ? n.keywords : brief.keywords.slice(0, 8);

  async function choose(nid: string) {
    if (!brief) return;
    setBusy(true);
    const r = await fetch("/api/rules", { method: "POST", body: JSON.stringify({ brief, narrativeId: nid }) })
      .then((x) => x.json() as Promise<{ rules: Brief["rules"] }>)
      .catch(() => ({ rules: mockRules(brief.narratives.find((x) => x.id === nid)!) }));
    update((b) => ({ ...b, selectedNarrativeId: nid, status: "active", rules: r.rules }));
    router.push(`/b/${id}/paywall`);
  }

  return (
    <main className="flex-1 pb-20 bg-canvas min-h-screen app-ui">
      <GoogleFonts families={brief.narratives.flatMap((x) => [x.fonts.display, x.fonts.text])} />
      <header className="h-16 px-5 sm:px-6 flex sm:grid sm:grid-cols-[1fr_auto_1fr] items-center justify-between gap-3">
        <Wordmark />
        <nav className="flex gap-1 p-1 rounded-pill bg-white shadow-soft">
          {brief.narratives.map((x, i) => (
            <button key={x.id} onClick={() => setTab(i)}
              className={cx("h-9 px-3.5 sm:px-4 rounded-pill text-[14px] cursor-pointer transition whitespace-nowrap", i === tab ? "bg-ink text-white" : "text-muted hover:text-ink")}>
              <span className="hidden sm:inline">Direction </span>{i + 1}
            </button>
          ))}
        </nav>
        <div className="hidden sm:block" />
      </header>

      <div key={n.id} className="rise mx-auto max-w-[1320px] px-5 sm:px-6 pt-6 sm:pt-8">
        {/* Snapshot: the direction at a glance */}
        <div className="grid lg:grid-cols-[400px_minmax(0,1fr)] gap-10 items-start">
          <section>
            <div className="text-[13px] text-muted">Direction {tab + 1} of {brief.narratives.length} for {brief.name}</div>
            <h1 className="headline text-[38px] sm:text-[48px] mt-3">{n.title}. <span className="soft">{n.tagline}</span></h1>
            <p className="mt-5 text-[17px] leading-relaxed">{n.bigIdea}</p>

            <dl className="mt-7 space-y-5 text-[15px] leading-snug">
              <Row k="Mood"><span className="inline-block first-letter:uppercase">{n.emotion}</span></Row>
              <Row k="Keywords"><Chips items={keywords} /></Row>
              <Row k="Values"><Chips items={n.values} strong /></Row>
              <Row k="How we sound">{n.howWeSpeak}</Row>
            </dl>

            <div className="mt-8 flex gap-2">
              <button onClick={() => choose(n.id)} disabled={busy}
                className="h-12 px-8 rounded-pill bg-ink text-white text-[15px] font-medium disabled:opacity-40 cursor-pointer shadow-lift active:scale-[.98] transition">
                {busy ? "Writing your rules…" : `Choose ${n.title}`}
              </button>
              {tab < brief.narratives.length - 1 && (
                <button onClick={() => setTab(tab + 1)} className="h-12 px-5 rounded-pill bg-white shadow-soft text-[15px] cursor-pointer">Next direction</button>
              )}
            </div>
          </section>

          <div className="order-first lg:order-none"><Snapshots n={n} name={brief.name} photo={photoOk(n.photo) ? n.photo : photos[n.id]} photoLoading={shooting[n.id]} /></div>
        </div>

        {/* Detail: what the direction means */}
        <section className="mt-12 sm:mt-16 rounded-[28px] sm:rounded-card bg-white shadow-soft p-6 sm:p-8 md:p-10">
          <h2 className="headline text-[28px] sm:text-[32px]">What {n.title} means. <span className="soft">The direction in detail.</span></h2>
          <div className="mt-8 grid md:grid-cols-2 gap-x-12 gap-y-8">
            <div>
              <Label>The story</Label>
              <p className="mt-2 text-[17px] leading-relaxed">{n.story}</p>
              <Label className="mt-6">Why it fits {brief.name}</Label>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{n.why}</p>
            </div>
            <dl className="space-y-5 text-[15px] leading-snug">
              <Row k="We speak">{n.howWeSpeak}</Row>
              <Row k="We look">{n.howWeLook}</Row>
              <Row k="We act">{n.howWeAct}</Row>
            </dl>
            <div>
              <Label>Palette</Label>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {n.palette.map((p) => (
                  <div key={p.hex}>
                    <div className="aspect-[4/3] rounded-[14px] ring-1 ring-black/5" style={{ background: p.hex }} />
                    <div className="mt-2 text-[13px]">{p.name}</div>
                    <div className="text-[12px] text-muted uppercase">{p.hex} · {p.role}</div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <Label>Type</Label>
              <div className="mt-3 text-[40px] leading-none tracking-tight" style={{ fontFamily: `'${n.fonts.display}'`, fontWeight: 800 }}>{n.fonts.display}</div>
              <p className="mt-3 text-[15px]" style={{ fontFamily: `'${n.fonts.text}'` }}>{n.fonts.text} for reading. {n.bigIdea}</p>
            </div>
            <div className="md:col-span-2">
              <Label>Character</Label>
              <div className="mt-4 max-w-[640px]"><AxesBars axes={n.axes} /></div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return <div><dt className="text-[12px] text-muted">{k}</dt><dd className="mt-1">{children}</dd></div>;
}
function Label({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`text-[12px] text-muted ${className}`}>{children}</div>;
}
function Chips({ items, strong }: { items: string[]; strong?: boolean }) {
  if (!items.length) return <span className="text-muted">—</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((v) => <span key={v} className={cx("px-3 h-8 leading-8 rounded-pill text-[14px]", strong ? "bg-ink text-white" : "bg-white shadow-soft")}>{v}</span>)}
    </div>
  );
}
