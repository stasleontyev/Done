"use client";
import { wire } from "@/lib/store";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AxesBars, paletteOf } from "@/components/brand/NarrativeVisual";
import { Snapshots, photoOk } from "@/components/brand/Snapshots";
import { GoogleFonts, Wordmark, cx } from "@/components/ui";
import { useBrief } from "@/lib/useBrief";
import { QualityCheck } from "@/components/brand/QualityCheck";
import { mockRules } from "@/lib/mock";
import type { Brief } from "@/lib/brief";
import { Md } from "@/components/cabinet/Catalog";
import { principleById } from "@/lib/engine/canon";
import { ARCHETYPES } from "@/lib/engine/craft";

export default function Narratives() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { brief, update } = useBrief(id);
  const [tab, setTab] = useState(0);
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [shooting, setShooting] = useState<Record<string, boolean>>({});
  // Keyed by the current set of directions: the page instance can outlive one generation run.
  const asked = useRef("");
  const drew = useRef("");
  const [visual, setVisual] = useState<Record<string, "mark" | "mockups" | "done" | string>>({});

  // Visuals only for the direction being viewed (each costs ~10 image calls): logo marks judged by Gemini, then mockups with the logo.
  useEffect(() => {
    const cur = brief?.narratives[tab];
    if (!brief || !cur) return;
    const key = `${cur.id}:${cur.title}`;
    if (drew.current.split("|").includes(key)) return;
    drew.current = `${drew.current}|${key}`;
    const todo = cur.mockups?.length ? [] : [cur];
    for (const n0 of todo) {
      (async () => {
        let n = n0;
        const post = async (path: string, nn: typeof n) => {
          const r = await fetch(path, { method: "POST", body: JSON.stringify({ brief: wire({ ...brief, narratives: brief.narratives.map((x) => (x.id === nn.id ? nn : x)) }), narrativeId: nn.id }) });
          const j = await r.json();
          if (!r.ok || j.error) throw new Error(j.error ?? r.statusText);
          return j;
        };
        const save = (patch: Partial<typeof n>) => { n = { ...n, ...patch }; update((b) => ({ ...b, narratives: b.narratives.map((x) => (x.id === n.id ? { ...x, ...patch } : x)) })); };
        try {
          if (!n.lockupSvg) {
            setVisual((v) => ({ ...v, [n.id]: "mark" }));
            const m = await post("/api/mark", n);
            save({ ...(m.markUrl ? { markUrl: m.markUrl } : {}), ...(m.markSvg ? { markSvg: m.markSvg } : {}), ...(m.wordmarkSvg ? { wordmarkSvg: m.wordmarkSvg } : {}), ...(m.lockupSvg ? { lockupSvg: m.lockupSvg } : {}), markCandidates: m.candidates, madeFrom: m.madeFrom });
          }
          setVisual((v) => ({ ...v, [n.id]: "mockups" }));
          const k = await post("/api/mockups", n);
          save({ mockups: k.mockups, madeFrom: k.madeFrom });
          setVisual((v) => ({ ...v, [n.id]: "done" }));
        } catch (e) { setVisual((v) => ({ ...v, [n.id]: `error: ${e instanceof Error ? e.message : e}` })); }
      })();
    }
  }, [brief, update, tab]);

  // One atmosphere photo per narrative, in parallel. Hosted URLs are saved on the brand; data URLs stay in memory.
  useEffect(() => {
    const runId = brief?.narratives.map((x) => `${x.id}:${x.title}`).join("|") ?? "";
    if (!brief || asked.current === runId) return;
    asked.current = runId;
    const todo = brief.narratives.filter((n) => !photoOk(n.photo));
    if (!todo.length) return;
    queueMicrotask(() => setShooting(Object.fromEntries(todo.map((n) => [n.id, true]))));
    for (const n of todo) {
      fetch("/api/visual", { method: "POST", body: JSON.stringify({ brief: wire(brief), narrativeId: n.id }) })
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
    const r = await fetch("/api/rules", { method: "POST", body: JSON.stringify({ brief: wire(brief), narrativeId: nid }) })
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
        <p className="mt-2 text-[15px] leading-relaxed text-muted max-w-[640px]">A first look at the idea, voice and visual world. Choose one and the full guidebook is built from it; every piece stays editable.</p>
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

          <div className="mt-12 sm:mt-16">
            <Section label="The idea">
              <p className="text-[24px] sm:text-[32px] leading-[1.2] tracking-[-0.02em] max-w-[820px]">{n.bigIdea}</p>
              <p className="mt-5 text-[17px] leading-[1.6] text-[#404040] max-w-[720px]">{n.story}</p>
              <p className="mt-5 text-[15px] leading-[1.5] text-muted max-w-[720px]"><span className="text-ink">Why it fits: </span>{n.why}</p>
            </Section>

            {(n.philosophy || !!n.principles?.length) && (
              <Section label="Design principles">
                {n.philosophy && <p className="text-[22px] sm:text-[26px] leading-[1.3] tracking-[-0.01em] max-w-[820px]">{n.philosophy}</p>}
                <ul className="mt-5 grid sm:grid-cols-2 gap-x-8 gap-y-4 max-w-[960px]">
                  {(n.principles ?? []).map((p) => {
                    const c0 = principleById(p.id);
                    return (
                      <li key={p.id} className="text-[15px] leading-[1.5]">
                        <div className="text-ink">{c0?.name ?? p.id}<span className="text-muted"> · {c0?.source ?? "Canon"}</span></div>
                        <div className="text-[#404040]">{p.how}</div>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            )}

            <Section label="Logo">
              <div className="text-[13px] text-muted mb-3">{ARCHETYPES.find((a) => a.id === n.archetype)?.label ?? "Logo"}</div>
              <div className="grid sm:grid-cols-2 gap-3 max-w-[960px]">
                <div className="aspect-[16/9] rounded-[24px] grid place-items-center ring-1 ring-black/5 p-10" style={{ background: c.bg }}>
                  {n.lockupSvg
                    ? <div className="w-full max-w-[420px] [&_svg]:w-full [&_svg]:h-auto" dangerouslySetInnerHTML={{ __html: n.lockupSvg }} />
                    : <div className="w-[60%] h-[28%] rounded-[12px] bg-black/10 animate-pulse" />}
                </div>
                <div className="aspect-[16/9] rounded-[24px] grid place-items-center p-10" style={{ background: c.text }}>
                  {n.lockupSvg
                    ? <div className="w-full max-w-[420px] [&_svg]:w-full [&_svg]:h-auto" dangerouslySetInnerHTML={{ __html: n.lockupSvg.replaceAll(`fill="${c.text}"`, 'fill="#ffffff"') }} />
                    : <div className="w-[60%] h-[28%] rounded-[12px] bg-black/10 animate-pulse" />}
                </div>
              </div>
              {n.markIdea && <p className="mt-6 text-[19px] leading-[1.45] max-w-[820px]">{n.markIdea}</p>}
              {!!n.markCandidates?.length && (
                <>
                  <div className="mt-6 text-[13px] text-muted">Mark candidates, graded by the art director against the logo canon {n.markUrl ? "· the best one is in the logo" : "· none passed, the wordmark stands alone"}</div>
                  <div className="mt-3 grid grid-cols-3 gap-2.5 max-w-[720px]">
                    {n.markCandidates.map((m) => (
                      <figure key={m.url}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.url} alt="Logo candidate" className={cx("w-full aspect-square object-contain p-3 rounded-[16px] bg-white ring-1", m.chosen && n.markUrl ? "ring-2 ring-ink" : "ring-black/5")} />
                        <figcaption className="mt-2 text-[12px] leading-snug"><b className="tabular-nums">{m.score}/10</b> <span className="text-muted">{m.note}</span></figcaption>
                      </figure>
                    ))}
                  </div>
                </>
              )}
            </Section>

            <Section label="Colour">
              <div className="flex rounded-[20px] overflow-hidden h-[140px] sm:h-[180px] ring-1 ring-black/5">
                {n.palette.map((p, i) => (
                  <div key={p.hex} className={cx("flex flex-col justify-end p-3 sm:p-4 text-[12px] sm:text-[13px]", i === 0 ? "flex-[2]" : "flex-1")} style={{ background: p.hex, color: p.role === "text" || p.role === "accent" ? "#fff" : "#111" }}>
                    <span className="font-medium">{p.name}</span><span className="opacity-70 uppercase">{p.hex} · {p.role}</span>
                  </div>
                ))}
              </div>
            </Section>

            <Section label="Type">
              <div className="grid sm:grid-cols-2 gap-8 items-end">
                <div>
                  <div className="text-[72px] sm:text-[96px] leading-[0.9] tracking-[-0.03em]" style={{ fontFamily: `'${n.fonts.display}'`, fontWeight: 700 }}>Aa</div>
                  <div className="mt-3 text-[15px] text-muted">{n.retail?.display ? <><a href={n.retail.display.url} target="_blank" rel="noopener noreferrer" className="text-ink underline underline-offset-4 decoration-line">{n.retail.display.name}</a> by {n.retail.display.foundry} for headlines<span className="block text-[13px]">Previewed in {n.fonts.display}, a close free match. Buy the licence from the foundry.</span></> : <>{n.fonts.display} for headlines</>}</div>
                </div>
                <div>
                  <p className="text-[19px] leading-[1.5]" style={{ fontFamily: `'${n.fonts.text}'` }}>{n.tagline} {n.bigIdea}</p>
                  <div className="mt-3 text-[15px] text-muted">{n.retail?.text ? <><a href={n.retail.text.url} target="_blank" rel="noopener noreferrer" className="text-ink underline underline-offset-4 decoration-line">{n.retail.text.name}</a> by {n.retail.text.foundry} for reading<span className="block text-[13px]">Previewed in {n.fonts.text}.</span></> : <>{n.fonts.text} for reading</>}</div>
                </div>
              </div>
            </Section>

            <Section label="Voice">
              <p className="text-[22px] sm:text-[26px] leading-[1.3] tracking-[-0.01em] max-w-[820px]">{n.howWeSpeak}</p>
              <div className="mt-6 grid sm:grid-cols-2 gap-6 text-[16px] leading-[1.55] text-[#404040] max-w-[880px]">
                <div><div className="text-[13px] text-muted mb-1.5">How we look</div>{n.howWeLook}</div>
                <div><div className="text-[13px] text-muted mb-1.5">How we act</div>{n.howWeAct}</div>
              </div>
              <div className="mt-6 text-[15px] text-[#404040]"><span className="text-muted">Mood </span>{n.emotion} <span className="text-muted ml-4">Values </span>{n.values.join(", ")} <span className="text-muted ml-4">Words </span>{keywords.join(", ")}</div>
            </Section>

            <Section label="Character">
              <div className="max-w-[720px]"><AxesBars axes={n.axes} /></div>
            </Section>

            {n.designBrief && (
              <Section label="Design brief">
                <div className="max-w-[760px] text-[15px] leading-[1.6]"><Md text={n.designBrief} /></div>
              </Section>
            )}

            {!!n.madeFrom?.length && (
              <Section label="Made from">
                <Chips items={n.madeFrom} />
                <p className="mt-3 text-[14px] text-muted">Everything above was generated from these inputs and your approved strategy. Change your picks or the strategy and generate again.</p>
              </Section>
            )}

            <div className="mt-10"><QualityCheck b={brief} n={n} onJudged={(checks) => update((x) => ({ ...x, judged: { ...(x.judged ?? {}), [n.id]: checks } }))} /></div>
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

/** Editorial row: a label column and the content, separated by a hairline. */
function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="grid md:grid-cols-[180px_minmax(0,1fr)] gap-3 md:gap-10 py-9 sm:py-12 border-t border-black/[.08]">
      <div className="text-[14px] text-muted md:pt-1.5">{label}</div>
      <div>{children}</div>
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
