"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { nanoid } from "nanoid";
import { FileUp, Globe, Sparkles, SlidersHorizontal, Type, Wand2, X } from "lucide-react";
import { Button, Chip, Label, Wordmark, cx } from "@/components/ui";
import type { BrandInput } from "@/lib/brief";
import { emptyBrief } from "@/lib/mock";
import { saveBrief } from "@/lib/store";

const MOODS = [
  ["☀️", "Warm"], ["⚡", "Bold"], ["🌊", "Calm"], ["🎈", "Playful"], ["💎", "Premium"],
  ["🔥", "Rebellious"], ["⚙️", "Technical"], ["🌿", "Natural"], ["◻️", "Minimal"], ["📼", "Nostalgic"],
] as const;

// Brands with open design systems: the engine reads their public guidelines as references.
const LOVED = [
  ["Linear", "#5E6AD2"], ["Stripe", "#635BFF"], ["Airbnb", "#FF385C"], ["Spotify", "#1DB954"],
  ["Mailchimp", "#FFE01B"], ["IBM", "#0F62FE"], ["Shopify", "#95BF47"], ["Notion", "#191919"],
  ["Figma", "#A259FF"], ["GitHub", "#24292F"], ["Atlassian", "#0052CC"], ["Apple", "#A2AAAD"],
] as const;

const TABS = [
  { key: "describe", label: "Describe", icon: Type },
  { key: "website", label: "Website", icon: Globe },
  { key: "files", label: "Files", icon: FileUp },
] as const;

export default function QuickCreate() {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("describe");
  const [advanced, setAdvanced] = useState(false);
  const [input, setInput] = useState<BrandInput>({
    source: "scratch", name: "", needName: false, describe: "", website: "", files: [], moods: [], brandsYouLove: [],
    role: "founder", keepAssets: false, competitors: "", styleRefs: [],
  });
  const set = (p: Partial<BrandInput>) => setInput((s) => ({ ...s, ...p }));
  const toggle = (k: "moods" | "brandsYouLove", v: string) =>
    set({ [k]: input[k].includes(v) ? input[k].filter((x) => x !== v) : [...input[k], v] });

  const canGenerate = input.describe.trim().length > 3 || !!input.website?.trim() || input.files.length > 0;

  function generate(lucky = false) {
    const id = nanoid(10);
    const brief = emptyBrief(id, lucky && !canGenerate ? { ...input, describe: "A small studio that helps founders look as good as their product." } : input);
    saveBrief(brief);
    router.push(`/b/${id}/generate`);
  }

  // Stub: replaced by an LLM call that expands a few words into a crisp description.
  function wand() {
    const base = input.describe.trim() || "We help";
    set({ describe: `${base}${base.endsWith(".") ? "" : "."} We serve early-stage teams who need to look established, and we stand out by being fast and honest.` });
  }

  return (
    <main className="flex-1 pb-40">
      <header className="mx-auto max-w-[760px] px-6 h-20 flex items-center justify-between">
        <Wordmark />
        <button onClick={() => setAdvanced(true)} className="flex items-center gap-2 text-[15px] text-muted hover:text-ink cursor-pointer">
          <SlidersHorizontal size={16} /> Advanced
        </button>
      </header>

      <div className="mx-auto max-w-[760px] px-6">
        <h1 className="display text-[56px] mt-6">Create brand</h1>

        <div className="mt-8 inline-flex p-1 rounded-pill bg-surface">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={cx("h-10 px-5 rounded-pill text-[15px] flex items-center gap-2 cursor-pointer transition", tab === t.key ? "bg-white shadow-sm" : "text-muted")}>
              <t.icon size={16} /> {t.label}
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-card bg-surface p-6">
          {tab === "describe" && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <input value={input.name} onChange={(e) => set({ name: e.target.value })} disabled={input.needName}
                  placeholder={input.needName ? "We'll suggest names" : "Company name"}
                  className="flex-1 h-12 px-5 rounded-pill bg-white outline-none text-[17px] disabled:opacity-50" />
                <Chip active={input.needName} onClick={() => set({ needName: !input.needName, name: "" })}>I need a name</Chip>
              </div>
              <div className="relative">
                <textarea value={input.describe} onChange={(e) => set({ describe: e.target.value })} rows={5}
                  placeholder="What do you do, and for whom? One sentence is enough."
                  className="w-full p-5 pr-14 rounded-[28px] bg-white outline-none text-[17px] resize-none" />
                <button onClick={wand} title="Write it for me" className="absolute right-3 bottom-4 size-10 rounded-full bg-lime grid place-items-center cursor-pointer hover:scale-105 transition">
                  <Wand2 size={18} />
                </button>
              </div>
            </div>
          )}
          {tab === "website" && (
            <div className="space-y-4">
              <input value={input.website} onChange={(e) => set({ website: e.target.value })} placeholder="https://yourcompany.com"
                className="w-full h-12 px-5 rounded-pill bg-white outline-none text-[17px]" />
              <p className="text-muted text-[15px] px-2">We read your logo, colors and fonts straight from the code.</p>
              <div className="flex gap-2">
                <Chip active={!input.keepAssets} onClick={() => set({ keepAssets: false })}>Open to a rebrand</Chip>
                <Chip active={input.keepAssets} onClick={() => set({ keepAssets: true })}>Keep my core assets</Chip>
              </div>
            </div>
          )}
          {tab === "files" && (
            <label className="block rounded-[28px] border-2 border-dashed border-line bg-white p-10 text-center cursor-pointer hover:border-ink/30">
              <FileUp className="mx-auto" />
              <div className="mt-3 text-[17px]">Drop decks, guides, logos</div>
              <div className="text-muted text-[14px]">We&apos;ll tell you what we take from each</div>
              <input type="file" multiple className="hidden"
                onChange={(e) => set({ files: [...input.files, ...Array.from(e.target.files ?? []).map((f) => ({ name: f.name, size: f.size }))] })} />
              {input.files.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2 justify-center">
                  {input.files.map((f) => <span key={f.name} className="px-3 h-8 leading-8 rounded-pill bg-surface text-[14px]">{f.name}</span>)}
                </div>
              )}
            </label>
          )}
        </div>

        <section className="mt-10">
          <Label>Mood · optional</Label>
          <div className="flex flex-wrap gap-2">
            {MOODS.map(([e, m]) => <Chip key={m} active={input.moods.includes(m)} onClick={() => toggle("moods", m)}>{e} {m}</Chip>)}
          </div>
        </section>

        <section className="mt-10">
          <Label>Brands you love · optional</Label>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-4">
            {LOVED.map(([b, c]) => {
              const on = input.brandsYouLove.includes(b);
              return (
                <button key={b} onClick={() => toggle("brandsYouLove", b)} className="flex flex-col items-center gap-2 cursor-pointer group">
                  <span className={cx("size-[72px] rounded-full grid place-items-center text-white display text-[26px] transition ring-offset-2", on ? "ring-2 ring-ink" : "group-hover:scale-105")} style={{ background: c }}>
                    {b[0]}
                  </span>
                  <span className={cx("text-[13px]", on ? "text-ink" : "text-muted")}>{b}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-gradient-to-t from-white via-white to-white/0 pt-10 pb-6">
        <div className="mx-auto max-w-[760px] px-6 flex gap-3">
          <Button size="lg" className="flex-1" disabled={!canGenerate} onClick={() => generate()}>
            <Sparkles size={18} /> Generate
          </Button>
          <Button size="lg" variant="soft" onClick={() => generate(true)} title="Skip the choices, let the agent decide">I&apos;m feeling lucky</Button>
        </div>
      </div>

      {advanced && (
        <div className="fixed inset-0 z-50 bg-black/20 flex items-end sm:items-center justify-center" onClick={() => setAdvanced(false)}>
          <div className="w-full max-w-[560px] bg-white rounded-t-[40px] sm:rounded-[40px] p-8 rise" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center">
              <h2 className="display text-[32px]">Advanced</h2>
              <button onClick={() => setAdvanced(false)} className="size-10 rounded-full bg-surface grid place-items-center cursor-pointer"><X size={18} /></button>
            </div>
            <div className="mt-6">
              <Label>Your role</Label>
              <div className="flex gap-2 flex-wrap">
                {(["founder", "designer", "marketer"] as const).map((r) => (
                  <Chip key={r} active={input.role === r} onClick={() => set({ role: r })}>{r === "marketer" ? "Product / marketing" : r[0].toUpperCase() + r.slice(1)}</Chip>
                ))}
              </div>
            </div>
            <div className="mt-6">
              <Label>Main competitors</Label>
              <input value={input.competitors} onChange={(e) => set({ competitors: e.target.value })} placeholder="Comma separated"
                className="w-full h-12 px-5 rounded-pill bg-surface outline-none" />
            </div>
            <div className="mt-8 flex gap-3">
              <Button variant="soft" onClick={() => set({ role: "founder", competitors: "" })}>Clear all</Button>
              <Button className="flex-1" onClick={() => setAdvanced(false)}>Apply</Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
