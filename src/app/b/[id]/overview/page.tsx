"use client";
import { useParams, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ArrowLeft, Pencil } from "lucide-react";
import { Wordmark, cx } from "@/components/ui";
import { AxesBars } from "@/components/brand/NarrativeVisual";
import { PersonaCard } from "@/components/brand/PersonaCard";
import { SiteLogo, domainOf } from "@/components/brand/Logo";
import { useBrief } from "@/lib/useBrief";
import { loadBrief, saveBrief, generateUrl } from "@/lib/store";
import type { Matrix } from "@/lib/brief";

const ROUTE = { scratch: "From scratch", website: "From website", materials: "From materials" } as const;
const ROLE = { founder: "Founder", designer: "Designer", marketer: "Product or marketing" } as const;

/** The strategy, laid out for review. Nothing is drawn until the user approves it. */
export default function Overview() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { brief, update } = useBrief(id);
  if (brief === undefined) return null;
  if (!brief) return <p className="p-10">Brand not found.</p>;
  const b = brief;
  const m = b.matrix;

  const editStep = (step: string) => { update((x) => ({ ...x, draft: { ...x.draft!, step } })); router.push(`/b/${id}/onboarding`); };
  const setCell = (k: keyof Matrix, v: string) => update((x) => ({ ...x, matrix: { ...x.matrix!, [k]: k === "values" ? v.split(/[,·]/).map((s) => s.trim()).filter(Boolean) : v } }));
  // Save synchronously before navigating: the generate page reads the stored brand on mount.
  const approve = () => {
    const cur = loadBrief(id) ?? brief;
    if (cur) saveBrief({ ...cur, approved: true, status: "generating", narratives: [] });
    update((x) => ({ ...x, approved: true, status: "generating", narratives: [] }));
    router.push(generateUrl(id));
  };

  return (
    <main className="flex-1 bg-canvas min-h-screen app-ui">
      <header className="h-16 px-5 sm:px-6 flex items-center justify-between max-w-[1100px] mx-auto">
        <Wordmark />
        <span className="text-[13px] text-muted">Strategy review</span>
      </header>

      <div className="mx-auto max-w-[1100px] px-5 sm:px-6 pt-6 sm:pt-10 pb-40">
        <div className="max-w-[720px]">
          <div className="text-[13px] text-muted">Before we draw anything</div>
          <h1 className="headline text-[36px] sm:text-[52px] mt-3">Here&apos;s what we understood. <span className="soft">Is this you?</span></h1>
          <p className="mt-4 text-[16px] leading-relaxed text-muted">Read it through, fix anything that&apos;s off, then approve. Your three directions grow from exactly this.</p>
        </div>

        <div className="mt-10 grid gap-4">
          <Section n="01" title="Your company" onEdit={() => editStep("start")}>
            <div className="grid sm:grid-cols-[1fr_1.4fr] gap-6">
              <div>
                <div className="headline text-[32px] sm:text-[40px]">{b.name || "To be named"}</div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Pill>{ROUTE[b.input.source]}</Pill>
                  <Pill>{ROLE[b.input.role]}</Pill>
                  {b.input.website && <a href={`https://${domainOf(b.input.website)}`} target="_blank" rel="noopener noreferrer"><Pill>{domainOf(b.input.website)} ↗</Pill></a>}
                </div>
              </div>
              <p className="text-[17px] leading-relaxed">{b.input.describe}</p>
            </div>
          </Section>

          <Section n="02" title="How it should feel" onEdit={() => editStep("mood")}>
            <div className="flex flex-wrap gap-1.5">{b.input.moods.length ? b.input.moods.map((x) => <Pill key={x} dark>{x}</Pill>) : <span className="text-muted">No mood picked. We chose from your answers.</span>}</div>
            {!!b.input.styleRefs?.length && (
              <div className="mt-5 flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                {b.input.styleRefs.map((r) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={r.url} src={r.url} alt={r.title || "Style reference"} className="h-28 sm:h-36 w-auto rounded-[14px] object-cover shrink-0 bg-surface" />
                ))}
              </div>
            )}
          </Section>

          <Section n="03" title="Who it's for" onEdit={() => editStep("audience")}>
            <div className="grid md:grid-cols-2 gap-3">
              {b.personas.map((p) => (
                <div key={p.name} className="rounded-[24px] bg-canvas ring-1 ring-black/5 p-5 sm:p-6"><PersonaCard p={p} compact /></div>
              ))}
            </div>
          </Section>

          {!!b.draft?.chosenReferences.length && (
            <Section n="04" title="Brands you stand next to" onEdit={() => editStep("references")}>
              <div className="grid sm:grid-cols-2 gap-3">
                {b.draft.chosenReferences.map((r) => (
                  <div key={r.name} className="flex gap-4 items-start rounded-[20px] bg-canvas ring-1 ring-black/5 p-4">
                    <SiteLogo name={r.name} site={r.website} hue={r.hue} />
                    <div className="min-w-0">
                      <div className="font-medium">{r.name} <span className="text-muted font-normal text-[13px]">· {r.category}</span></div>
                      <div className="text-[14px] text-muted mt-0.5">{r.take}</div>
                      {r.website && <a href={`https://${domainOf(r.website)}`} target="_blank" rel="noopener noreferrer" className="inline-block mt-1 text-[13px] text-muted underline underline-offset-4 decoration-line hover:text-ink">{domainOf(r.website)} ↗</a>}
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {m && (
            <Section n="05" title="Commitment matrix" note="Each brand cell answers the customer cell beside it. Tap any cell to edit.">
              <div className="hidden sm:grid grid-cols-2 gap-3 mb-2 text-[12px] text-muted"><span>Your customer</span><span>Your brand</span></div>
              <div className="grid gap-3">
                {([["identity", "Identity", "Who they are", "purpose", "Purpose", "Why you exist"], ["aims", "Aims", "What they want", "onlyness", "Onlyness", "What makes you the only one"], ["mores", "Mores", "What they believe", "values", "Values", "What you stand for"]] as const).map(([ck, cl, cs, bk, bl, bs]) => (
                  <div key={ck} className="grid sm:grid-cols-2 gap-2 sm:gap-3">
                    <Cell label={cl} hint={cs} value={m[ck]} onSave={(v) => setCell(ck, v)} />
                    <Cell label={bl} hint={bs} value={bk === "values" ? m.values.join(" · ") : m[bk]} onSave={(v) => setCell(bk, v)} brand />
                  </div>
                ))}
              </div>
            </Section>
          )}

          <Section n="06" title="Where you sit">
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                {b.positioning && <p className="text-[17px] leading-relaxed">{b.positioning}</p>}
                {!!b.keywords.length && (
                  <>
                    <div className="mt-6 text-[12px] text-muted">Words and images to build from</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">{b.keywords.map((k) => <Pill key={k}>{k}</Pill>)}</div>
                  </>
                )}
              </div>
              {b.axes && <div><div className="text-[12px] text-muted mb-3">Character · drag to adjust</div><AxesBars axes={b.axes} onChange={(axes) => update((x) => ({ ...x, axes }))} /></div>}
            </div>
          </Section>
        </div>
      </div>

      <footer className="fixed bottom-0 inset-x-0 bg-canvas/95 backdrop-blur border-t border-line">
        <div className="mx-auto max-w-[1100px] px-5 sm:px-6 py-3 sm:py-4 pb-[max(12px,env(safe-area-inset-bottom))] flex items-center gap-3">
          <button onClick={() => editStep("purpose")} className="h-12 px-4 sm:px-5 rounded-pill bg-white shadow-soft text-[15px] inline-flex items-center gap-2 cursor-pointer"><ArrowLeft size={16} /> <span className="hidden sm:inline">Back to questions</span></button>
          <span className="hidden md:block flex-1 text-[14px] text-muted">Approving locks this as the base for your directions. You can still edit it later.</span>
          <button onClick={approve} className="flex-1 md:flex-none h-12 px-7 rounded-pill bg-ink text-white text-[15px] font-medium shadow-lift cursor-pointer active:scale-[.98] transition"><span className="sm:hidden">Approve strategy</span><span className="hidden sm:inline">Approve and create directions</span></button>
        </div>
      </footer>
    </main>
  );
}

function Section({ n, title, note, onEdit, children }: { n: string; title: string; note?: string; onEdit?: () => void; children: ReactNode }) {
  return (
    <section className="rounded-[28px] bg-white shadow-soft p-5 sm:p-8">
      <div className="flex items-start justify-between gap-4 mb-5 sm:mb-6">
        <div>
          <div className="text-[12px] text-muted tabular-nums">{n}</div>
          <h2 className="headline text-[24px] sm:text-[28px] mt-1">{title}</h2>
          {note && <p className="mt-1 text-[14px] text-muted">{note}</p>}
        </div>
        {onEdit && <button onClick={onEdit} className="h-9 px-3.5 rounded-pill bg-canvas ring-1 ring-black/5 text-[13px] inline-flex items-center gap-1.5 shrink-0 cursor-pointer hover:bg-surface"><Pencil size={13} /> Edit</button>}
      </div>
      {children}
    </section>
  );
}

function Pill({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return <span className={cx("inline-flex items-center px-3 h-8 rounded-pill text-[14px]", dark ? "bg-ink text-white" : "bg-canvas ring-1 ring-black/5")}>{children}</span>;
}

function Cell({ label, hint, value, onSave, brand }: { label: string; hint: string; value: string; onSave: (v: string) => void; brand?: boolean }) {
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState(value);
  return (
    <div className={cx("rounded-[20px] p-4 sm:p-5 transition", brand ? "bg-ink text-white" : "bg-canvas ring-1 ring-black/5")}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-medium">{label}</span>
        <span className={cx("text-[12px]", brand ? "text-white/50" : "text-muted")}>{hint}</span>
      </div>
      {edit ? (
        <div className="mt-2">
          <textarea autoFocus value={v} onChange={(e) => setV(e.target.value)} rows={3}
            className={cx("w-full rounded-[12px] p-3 text-[15px] leading-snug outline-none resize-none", brand ? "bg-white/10 text-white" : "bg-white")} />
          <div className="mt-2 flex gap-2">
            <button onClick={() => { onSave(v); setEdit(false); }} className={cx("h-8 px-3.5 rounded-pill text-[13px] cursor-pointer", brand ? "bg-white text-ink" : "bg-ink text-white")}>Save</button>
            <button onClick={() => { setV(value); setEdit(false); }} className="h-8 px-3 text-[13px] opacity-60 cursor-pointer">Cancel</button>
          </div>
        </div>
      ) : (
        <button onClick={() => { setV(value); setEdit(true); }} className="mt-2 block w-full text-left text-[16px] leading-snug cursor-text">{value || <span className="opacity-50">Add…</span>}</button>
      )}
    </div>
  );
}

