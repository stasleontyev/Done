"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AxesBars, BrandMark, paletteOf } from "@/components/brand/NarrativeVisual";
import { Snapshots, photoOk } from "@/components/brand/Snapshots";
import { GoogleFonts, Wordmark, cx } from "@/components/ui";
import { useBrief } from "@/lib/useBrief";
import { QualityCheck } from "@/components/brand/QualityCheck";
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
  const drew = useRef(false);
  const [visual, setVisual] = useState<Record<string, "mark" | "mockups" | "done" | string>>({});

  // Visuals per direction, in parallel: Nano Banana Pro marks (judged by Gemini), then lifelike mockups that use the chosen mark.
  useEffect(() => {
    if (!brief || drew.current) return;
    drew.current = true;
    const todo = brief.narratives.filter((n) => !n.mockups?.length);
    for (const n0 of todo) {
      (async () => {
        let n = n0;
        const post = async (path: string, nn: typeof n) => {
          const r = await fetch(path, { method: "POST", body: JSON.stringify({ brief: { ...brief, library: undefined, judged: undefined, narratives: brief.narratives.map((x) => (x.id === nn.id ? nn : x)) }, narrativeId: nn.id }) });
          const j = await r.json();
          if (!r.ok || j.error) throw new Error(j.error ?? r.statusText);
          return j;
        };
        const save = (patch: Partial<typeof n>) => { n = { ...n, ...patch }; update((b) => ({ ...b, narratives: b.narratives.map((x) => (x.id === n.id ? { ...x, ...patch } : x)) })); };
        try {
          if (!n.markUrl) {
            setVisual((v) => ({ ...v, [n.id]: "mark" }));
            const m = await post("/api/mark", n);
            save({ ...(m.markUrl ? { markUrl: m.markUrl } : {}), ...(m.markSvg ? { markSvg: m.markSvg } : {}), markCandidates: m.candidates, madeFrom: m.madeFrom });
          }
          setVisual((v) => ({ ...v, [n.id]: "mockups" }));
          const k = await post("/api/mockups", n);
          save({ mockups: k.mockups, madeFrom: k.madeFrom });
          setVisual((v) => ({ ...v, [n.id]: "done" }));
        } catch (e) { setVisual((v) => ({ ...v, [n.id]: `error: ${e instanceof Error ? e.message : e}` })); }
      })();
    }
  }, [brief, update]);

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

  const c = paletteOf(n);
  return (
    <main className="flex-1 bg-canvas min-h-screen app-ui">
      <GoogleFonts families={brief.narratives.flatMap((x) => [x.fonts.display, x.fonts.text])} />
      <header className="h-16 px-5 sm:px-6 flex items-center justify-between max-w-[1240px] mx-auto">
        <Wordmark />
        <span className="text-[13px] text-muted">Directions</span>
      </header>

      <div className="mx-auto max-w-[1240px] px-5 sm:px-6 pt-6 sm:pt-10 pb-36">
        <div className="text-[13px] text-muted">Three directions for {brief.name}, from your approved strategy</div>
        <p className="mt-2 text-[15px] leading-relaxed text-muted max-w-[640px]">
          These are directions, not the finished brand: a first look at the idea, voice and visual world. Choose the one that feels right and you get the full set of assets in your guidebook: logo files, colour and type tokens, voice rules, components and imagery, each one editable and regenerable.
        </p>
        {/* Same switcher as the first onboarding screen */}
        <div className="mt-4 inline-flex max-w-full p-1 rounded-pill bg-white shadow-soft overflow-x-auto">
          {brief.narratives.map((x, i) => (
            <button key={x.id} onClick={() => setTab(i)}
              className={cx("h-10 px-3.5 sm:px-5 rounded-pill text-[14px] sm:text-[15px] whitespace-nowrap cursor-pointer transition", i === tab ? "bg-ink text-white" : "text-muted hover:text-ink")}>
              <span className="tabular-nums">{i + 1}</span><span className="hidden sm:inline"> · {x.title}</span>
            </button>
          ))}
        </div>

        <div key={n.id} className="rise">
          <h1 className="headline text-[38px] sm:text-[64px] mt-8 max-w-[960px]">{n.title}. <span className="soft">{n.tagline}</span></h1>

          <div className="mt-8"><Snapshots n={n} name={brief.name} photo={photoOk(n.photo) ? n.photo : photos[n.id]} photoLoading={shooting[n.id]} status={visual[n.id]} /></div>

          <div className="mt-4 grid md:grid-cols-3 gap-3 sm:gap-4">
            <Block title="The idea" className="md:col-span-2">
              <p className="text-[22px] sm:text-[26px] leading-snug tracking-tight">{n.bigIdea}</p>
              <p className="mt-4 text-[16px] leading-relaxed text-muted">{n.story}</p>
            </Block>
            <Block title="Mood">
              <p className="text-[22px] sm:text-[26px] leading-snug tracking-tight first-letter:uppercase">{n.emotion}</p>
            </Block>

            <Block title="Keywords"><Chips items={keywords} /></Block>
            <Block title="Values"><Chips items={n.values} strong /></Block>
            <Block title="Why it fits"><p className="text-[15px] leading-relaxed">{n.why}</p></Block>

            <Block title="How we sound" className="md:col-span-2">
              <p className="text-[19px] leading-snug">{n.howWeSpeak}</p>
              <div className="mt-6 grid sm:grid-cols-2 gap-5 text-[15px] leading-relaxed">
                <div><div className="text-[12px] text-muted mb-1">How we look</div>{n.howWeLook}</div>
                <div><div className="text-[12px] text-muted mb-1">How we act</div>{n.howWeAct}</div>
              </div>
            </Block>
            <Block title="Mark" className="!p-0 overflow-hidden">
              <div className="h-full min-h-[200px] grid place-items-center p-8" style={{ background: c.bg }}>
                <div className="flex flex-col items-center gap-3">
                  <BrandMark n={n} name={brief.name} size={88} />
                  {n.markIdea && <p className="text-[13px] text-center max-w-[220px]" style={{ color: c.text, opacity: 0.7 }}>{n.markIdea}</p>}
                </div>
              </div>
            </Block>
            {!!n.markCandidates?.length && (
              <Block title={`Logo candidates · the art director picked ${n.markCandidates.some((x) => x.chosen) && n.markUrl ? "one" : "none, keeping the draft"}`} className="md:col-span-3">
                <div className="grid grid-cols-3 gap-3">
                  {n.markCandidates.map((m) => (
                    <figure key={m.url} className={cx("rounded-[20px] overflow-hidden bg-white ring-1", m.chosen && n.markUrl ? "ring-ink ring-2" : "ring-black/5")}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.url} alt="Logo candidate" className="w-full aspect-square object-contain p-4" />
                      <figcaption className="px-4 pb-4 text-[13px]"><b className="tabular-nums">{m.score}/10</b> <span className="text-muted">{m.note}</span></figcaption>
                    </figure>
                  ))}
                </div>
              </Block>
            )}
            {!!n.madeFrom?.length && (
              <Block title="Made from" className="md:col-span-3"><Chips items={n.madeFrom} /></Block>
            )}

            <Block title="Palette" className="md:col-span-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {n.palette.map((p) => (
                  <div key={p.hex}>
                    <div className="aspect-[4/3] rounded-[16px] ring-1 ring-black/5" style={{ background: p.hex }} />
                    <div className="mt-2 text-[14px]">{p.name}</div>
                    <div className="text-[12px] text-muted uppercase">{p.hex} · {p.role}</div>
                  </div>
                ))}
              </div>
            </Block>
            <Block title="Type">
              <div className="text-[44px] leading-none tracking-tight" style={{ fontFamily: `'${n.fonts.display}'`, fontWeight: 800 }}>Aa</div>
              <div className="mt-3 text-[18px]" style={{ fontFamily: `'${n.fonts.display}'`, fontWeight: 700 }}>{n.fonts.display}</div>
              <p className="mt-1 text-[14px] text-muted" style={{ fontFamily: `'${n.fonts.text}'` }}>{n.fonts.text} for reading. The quick brown fox jumps over the lazy dog.</p>
            </Block>

            <Block title="Character" className="md:col-span-3">
              <div className="max-w-[720px]"><AxesBars axes={n.axes} /></div>
            </Block>
            <QualityCheck b={brief} n={n} className="md:col-span-3" onJudged={(checks) => update((x) => ({ ...x, judged: { ...(x.judged ?? {}), [n.id]: checks } }))} />
          </div>
        </div>
      </div>

      <footer className="fixed bottom-0 inset-x-0 bg-canvas/95 backdrop-blur border-t border-line">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-6 py-3 sm:py-4 pb-[max(12px,env(safe-area-inset-bottom))] flex items-center gap-3">
          <span className="hidden md:block flex-1 text-[14px] text-muted">Direction {tab + 1} of {brief.narratives.length}. Choosing writes your guidebook and rules from it.</span>
          {tab < brief.narratives.length - 1 && (
            <button onClick={() => { setTab(tab + 1); window.scrollTo(0, 0); }} className="h-12 px-5 rounded-pill bg-white shadow-soft text-[15px] cursor-pointer whitespace-nowrap">Next</button>
          )}
          <button onClick={() => choose(n.id)} disabled={busy}
            className="flex-1 md:flex-none h-12 px-7 rounded-pill bg-ink text-white text-[15px] font-medium disabled:opacity-40 cursor-pointer shadow-lift active:scale-[.98] transition truncate">
            {busy ? "Writing your rules…" : `Choose ${n.title}`}
          </button>
        </div>
      </footer>
    </main>
  );
}

function Block({ title, className = "", children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`rounded-[28px] bg-white shadow-soft p-6 sm:p-7 flex flex-col ${className}`}>
      <div className={`text-[12px] text-muted mb-4 ${className.includes("!p-0") ? "px-6 pt-6 sm:px-7 sm:pt-7" : ""}`}>{title}</div>
      {children}
    </section>
  );
}

function Chips({ items, strong }: { items: string[]; strong?: boolean }) {
  if (!items.length) return <span className="text-muted">—</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((v) => <span key={v} className={cx("px-3 h-8 leading-8 rounded-pill text-[14px]", strong ? "bg-ink text-white" : "bg-white shadow-soft")}>{v}</span>)}
    </div>
  );
}
