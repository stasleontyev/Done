"use client";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button, Wordmark } from "@/components/ui";
import { AxesBars, NarrativeVisual } from "@/components/brand/NarrativeVisual";
import { useBrief } from "@/lib/useBrief";
import { mockRules } from "@/lib/mock";
import type { Brief } from "@/lib/brief";

export default function Narratives() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { brief, update } = useBrief(id);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  if (brief === undefined) return null;
  if (!brief) return <p className="p-10">Brand not found.</p>;

  async function choose(nid: string) {
    if (!brief) return;
    setBusy(nid);
    const r = await fetch("/api/rules", { method: "POST", body: JSON.stringify({ brief, narrativeId: nid }) })
      .then((x) => x.json() as Promise<{ rules: Brief["rules"] }>)
      .catch(() => ({ rules: mockRules(brief.narratives.find((n) => n.id === nid)!) }));
    update((b) => ({ ...b, selectedNarrativeId: nid, status: "active", rules: r.rules }));
    router.push(`/b/${id}/paywall`);
  }

  return (
    <main className="flex-1 pb-20 bg-canvas min-h-screen app-ui">
      <header className="mx-auto max-w-[1200px] px-6 h-20 flex items-center"><Wordmark /></header>
      <div className="mx-auto max-w-[1200px] px-6">
        <h1 className="headline text-[56px] mt-6">Three ways to be {brief.name}</h1>
        <p className="text-muted mt-3 text-[17px] max-w-[640px]">Each one grows from the same commitment. Pick the one that feels like a promise you can keep.</p>

        <div className="mt-10 grid lg:grid-cols-3 gap-4">
          {brief.narratives.map((n, i) => (
            <article key={n.id} className="rise rounded-card bg-white shadow-soft p-6 flex flex-col" style={{ animationDelay: `${i * 120}ms` }}>
              <NarrativeVisual n={n} name={brief.name} />
              <div className="px-2 pt-6 flex-1 flex flex-col">
                <h2 className="headline text-[36px]">{n.title}</h2>
                <p className="mt-2 text-[17px]">{n.bigIdea}</p>
                <p className="mt-2 text-muted text-[15px]">Emotion: {n.emotion}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {n.values.map((v) => <span key={v} className="px-3 h-8 leading-8 rounded-pill bg-white text-[14px]">{v}</span>)}
                </div>
                <div className="mt-6"><AxesBars axes={n.axes} /></div>
                {open === n.id && (
                  <div className="mt-6 space-y-3 text-[15px] rise">
                    <p>{n.story}</p>
                    <p><b>We speak:</b> {n.howWeSpeak}</p>
                    <p><b>We look:</b> {n.howWeLook}</p>
                    <p><b>We act:</b> {n.howWeAct}</p>
                    <p className="text-muted"><b>Why:</b> {n.why}</p>
                  </div>
                )}
                <div className="mt-auto pt-8 flex gap-2">
                  <Button className="flex-1" disabled={!!busy} onClick={() => choose(n.id)}>{busy === n.id ? "Writing your rules…" : "Choose"}</Button>
                  <Button variant="ghost" onClick={() => setOpen(open === n.id ? null : n.id)}>{open === n.id ? "Less" : "More"}</Button>
                  <Button variant="ghost" title="Regenerate this one" aria-label="Regenerate"><RefreshCw size={16} /></Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
