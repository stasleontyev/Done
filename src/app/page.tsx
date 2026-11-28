import type { ReactNode } from "react";
import { LinkButton, Wordmark, GoogleFonts } from "@/components/ui";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");
import { Snapshots } from "@/components/brand/Snapshots";
import { BrandMark } from "@/components/brand/NarrativeVisual";
import { Rotator } from "@/components/landing/Rotator";
import { mockNarratives } from "@/lib/mock";
import type { Narrative } from "@/lib/brief";

const paletteOf = (n: Narrative) => {
  const by = (r: string) => n.palette.find((p) => p.role === r)?.hex;
  return { bg: by("background") ?? "#fff", text: by("text") ?? "#000" };
};

// Landing copy: /mnt/project-files website copy (ChatGPT draft, edited). Old versions live at /v2 and /v1.

const CTA = "Get this done";
const ROTATE = ["a commitment.", "a mission.", "a belief.", "a point of view.", "a personality.", "a voice.", "a promise.", "an experience.", "software."];
const DEMO_NAME = "Northwind";
const directions = mockNarratives(DEMO_NAME);

const MATRIX = [
  ["Identity", "Who they are", "Purpose", "Why we exist"],
  ["Aims", "What they want", "Onlyness", "What makes us distinct"],
  ["Mores", "How they belong", "Values", "How we behave"],
] as const;

const VOICES = [
  ["Thoughtful & calm", "Make room for what matters."],
  ["Bold & curious", "Good things rarely follow the rules."],
  ["Clear & precise", "Less noise. Better decisions."],
  ["Open & optimistic", "There's a little good in every beginning."],
] as const;

const STEPS = [
  ["Describe", "Tell us what you're building. A sentence is enough, or bring your website and materials."],
  ["Explore", "Discover your audience, kindred brands and values, one meaningful choice at a time."],
  ["Approve", "Review your strategy before anything gets designed."],
  ["Choose", "Explore three creative directions and pick the one that feels right."],
  ["Use", "Bring your identity to life and put it to work, with your team and your agents."],
] as const;

const IDENTITY = [
  ["Purpose & values", "The beliefs behind your brand and the principles that guide it."],
  ["Voice & tone", "A distinctive way of communicating that feels natural to your company."],
  ["Logo & identity", "A recognisable signature that captures your character."],
  ["Colour", "A palette with intentional roles and contrast checks."],
  ["Typography", "A visual voice for everything you have to say."],
  ["Imagery", "A consistent photographic language and a distinct way of seeing."],
  ["Sound identity", "A sound logo and interface sounds with the same personality."],
] as const;

const AUDIENCES = [
  ["Founders", "Give your idea an identity before you have a dedicated brand team."],
  ["Designers & marketers", "Give every creative decision a foundation you can stand behind."],
  ["Product teams", "Give people and agents a shared understanding of your brand."],
  ["Studios & agencies", "Bring strategy, creative direction and guidelines into one connected process."],
] as const;

const STATEMENT = ["Brand strategy", "Mission & values", "Tone of voice", "Visual identity", "Brand guidelines", "Ready for your agents"];

const PLANS = [
  { name: "Explore", price: "$0", note: "to start", items: ["Guided onboarding", "Research and strategy", "Three creative directions"], cta: CTA },
  { name: "Brand", price: "$39", note: "per month", items: ["Everything in Explore", "Complete identity and living guidebook", "Editable prompts, storage and versions", "Brand manager", "MCP for your agents and exports"], cta: CTA, featured: true },
  { name: "Studio", price: "$99", note: "per month", items: ["Everything in Brand", "Higher generation allowances", "Team roles, coming soon"], cta: "Explore Studio" },
];

function Section({ id, kicker, title, soft, sub, children, className }: { id?: string; kicker?: string; title: string; soft?: string; sub?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <section id={id} className={cx("mx-auto max-w-[1200px] px-5 sm:px-6 py-16 sm:py-24 scroll-mt-16", className)}>
      <div className="max-w-[760px]">
        {kicker && <div className="text-[13px] text-muted">{kicker}</div>}
        <h2 className="headline text-[36px] sm:text-[56px] mt-3">{title} {soft && <span className="soft">{soft}</span>}</h2>
        {sub && <p className="mt-5 text-[17px] sm:text-[19px] leading-relaxed text-muted">{sub}</p>}
      </div>
      {children && <div className="mt-10 sm:mt-14">{children}</div>}
    </section>
  );
}

export default function Home() {
  return (
    <main className="flex-1 bg-canvas min-h-screen app-ui overflow-x-hidden">
      <GoogleFonts families={directions.flatMap((n) => [n.fonts.display, n.fonts.text])} />

      <header className="sticky top-0 z-20 bg-canvas/85 backdrop-blur">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-6 h-16 flex items-center justify-between">
          <Wordmark />
          <nav className="flex items-center gap-5 sm:gap-7 text-[14px]">
            <a href="#how" className="hidden sm:inline text-muted hover:text-ink">How it works</a>
            <a href="#pricing" className="hidden sm:inline text-muted hover:text-ink">Pricing</a>
            <LinkButton href="/create">{CTA}</LinkButton>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-[1200px] px-5 sm:px-6 pt-16 sm:pt-28 pb-12 text-center">
        <h1 className="headline text-[46px] sm:text-[96px]">
          Brand as<br /><Rotator words={ROTATE} />
        </h1>
        <p className="mt-6 sm:mt-8 text-[17px] sm:text-[20px] leading-relaxed text-muted max-w-[620px] mx-auto">
          Build your brand from the inside out. From mission and values to tone of voice, visual identity and everything in between.
        </p>
        <div className="mt-8 sm:mt-10"><LinkButton href="/create" size="lg" className="shadow-lift">{CTA}</LinkButton></div>
        <p className="mt-4 text-[14px] text-muted">No agency fees. No months of waiting.</p>
      </section>

      {/* Gallery of directions */}
      <section className="pb-16 sm:pb-24">
        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory px-5 sm:px-[max(24px,calc((100vw-1200px)/2+24px))] pb-4 [scrollbar-width:none]">
          {directions.map((n) => (
            <figure key={n.id} className="snap-center shrink-0 w-[86vw] sm:w-[620px] rounded-[28px] bg-white shadow-soft p-3">
              <Snapshots n={n} name={DEMO_NAME} />
              <figcaption className="px-3 pt-3 pb-1 flex justify-between text-[13px]"><span>{n.title}</span><span className="text-muted">{n.tagline}</span></figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-2 text-center text-[13px] text-muted">Three directions Done drafted for a sample brief: calm banking for freelancers.</p>
      </section>

      <Section kicker="What branding means" title="A brand is not just how you look." soft="It's who you are."
        sub="Branding turns your company's beliefs, values and personality into something people can see, hear, feel and recognise." />

      <Section kicker="Why Done" title="Months of branding." soft="In an evening."
        sub="Done brings the thinking, research and creative process of professional branding into one place. You bring the vision. We help you bring it to life.">
        <LinkButton href="/create" size="lg">{CTA}</LinkButton>
      </Section>

      {/* Methodology */}
      <Section kicker="Methodology" title="Not just good-looking." soft="Meaningful."
        sub="Our approach is built around Marty Neumeier's Brand Commitment Matrix. It connects what your company believes with what your customers care about. Every creative decision begins here.">
        <div className="rounded-[28px] bg-white shadow-soft overflow-hidden">
          <div className="grid grid-cols-2 text-[13px] text-muted border-b border-line">
            <div className="p-5 sm:px-8">Your customers</div><div className="p-5 sm:px-8 border-l border-line">Your company</div>
          </div>
          {MATRIX.map(([a, ad, b, bd]) => (
            <div key={a} className="grid grid-cols-2 border-b border-line last:border-0">
              <div className="p-5 sm:p-8"><div className="headline text-[22px] sm:text-[30px]">{a}</div><div className="text-muted mt-1">{ad}</div></div>
              <div className="p-5 sm:p-8 border-l border-line"><div className="headline text-[22px] sm:text-[30px]">{b}</div><div className="text-muted mt-1">{bd}</div></div>
            </div>
          ))}
        </div>
      </Section>

      {/* Voice */}
      <Section kicker="Voice and personality" title="It's not just what you say." soft="It's how you say it."
        sub="Find a voice that reflects your values and feels natural to the people you want to reach. From your website to a conversation with a customer, sound like yourself.">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {VOICES.map(([k, line], i) => {
            const n = directions[i % directions.length];
            const c = paletteOf(n);
            return (
              <div key={k} className="rounded-[28px] p-7 min-h-[220px] flex flex-col" style={{ background: i % 2 ? "#fff" : c.bg, color: c.text }}>
                <div className="text-[13px] opacity-60">{k}</div>
                <p className="mt-auto text-[26px] leading-[1.1] tracking-tight" style={{ fontFamily: n.fonts.display, fontWeight: 600 }}>{line}</p>
              </div>
            );
          })}
        </div>
      </Section>

      {/* How it works */}
      <Section id="how" kicker="How it works" title="Discover your brand." soft="One meaningful choice at a time."
        sub="Start with an idea, a website or the materials you already have. Done brings the research, questions and possibilities; you bring your perspective.">
        <ol className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="rounded-[28px] bg-white shadow-soft p-7 min-h-[230px] flex flex-col">
              <span className="text-[13px] text-muted tabular-nums">0{i + 1}</span>
              <h3 className="headline text-[28px] mt-auto pt-8">{t}</h3>
              <p className="mt-2 text-[15px] text-muted leading-relaxed">{d}</p>
            </li>
          ))}
        </ol>
        <p className="mt-5 text-[14px] text-muted">About 10 minutes of guided onboarding.</p>
      </Section>

      {/* Directions */}
      <Section kicker="Creative directions" title="Three different expressions." soft="One shared belief."
        sub="Explore three creative interpretations of your strategy, each with its own narrative, moodboard and visual language. Choose the one that tells your story best.">
        <div className="grid md:grid-cols-3 gap-3">
          {directions.map((n) => {
            const c = paletteOf(n);
            return (
              <div key={n.id} className="rounded-[28px] overflow-hidden bg-white shadow-soft">
                <div className="aspect-[4/3] grid place-items-center" style={{ background: c.bg }}><BrandMark n={n} name={DEMO_NAME} size={72} /></div>
                <div className="p-6">
                  <div className="headline text-[26px]">{n.title}</div>
                  <p className="text-muted mt-1">{n.tagline}</p>
                  <div className="mt-4 flex gap-1.5">{n.palette.map((p) => <span key={p.hex} className="h-6 flex-1 rounded-md ring-1 ring-black/5" style={{ background: p.hex }} />)}</div>
                  <div className="mt-3 text-[13px] text-muted">{n.fonts.display} / {n.fonts.text}</div>
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      {/* Identity */}
      <Section kicker="Complete identity" title="From what you believe" soft="to everything you make."
        sub="Your chosen direction becomes a complete brand identity. Every word, colour, typeface and creative decision has a reason to be there.">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {IDENTITY.map(([t, d]) => (
            <div key={t} className="rounded-[28px] bg-white shadow-soft p-7 min-h-[170px] flex flex-col">
              <h3 className="headline text-[22px]">{t}</h3>
              <p className="mt-2 text-[15px] text-muted leading-relaxed">{d}</p>
            </div>
          ))}
          <div className="rounded-[28px] border border-dashed border-line p-7 min-h-[170px] flex flex-col">
            <h3 className="headline text-[22px] text-muted">Icons, motion, components</h3>
            <p className="mt-2 text-[15px] text-muted">Coming soon.</p>
          </div>
        </div>
      </Section>

      <Section kicker="Brand home" title="A brand isn't something" soft="you finish."
        sub="Your strategy, identity, assets and guidelines live together in a living guidebook. Understand the reason behind each asset, edit its prompt, regenerate it and revisit earlier versions as your company evolves." />

      {/* Agents */}
      <section id="agents" className="mx-auto max-w-[1200px] px-5 sm:px-6 py-10 sm:py-16 scroll-mt-16">
        <div className="rounded-[28px] sm:rounded-card bg-ink text-white p-8 sm:p-14 md:p-20">
          <div className="text-white/50 text-[13px]">Brand manager and agents</div>
          <h2 className="headline text-[36px] md:text-[64px] mt-4 max-w-[820px]">More things to make. <span className="text-white/45">One way to be you.</span></h2>
          <p className="mt-5 text-white/60 max-w-[600px] text-[17px] leading-relaxed">Give your team and AI agents a shared understanding of your brand: not just your colours and fonts, but your personality and values. Check new work, understand what feels off and keep your brand recognisable as you grow.</p>
          <p className="mt-8 text-[13px] text-white/45">Works with compatible AI tools through MCP.</p>
        </div>
      </section>

      {/* Audiences */}
      <Section kicker="Who it's for" title="For people building something" soft="they believe in."
        sub="Whether you're starting from scratch or bringing clarity to an existing identity, Done meets you where you are.">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {AUDIENCES.map(([t, d]) => (
            <div key={t} className="rounded-[28px] bg-white shadow-soft p-7 min-h-[200px] flex flex-col">
              <h3 className="headline text-[24px]">{t}</h3>
              <p className="mt-auto pt-6 text-[15px] text-muted leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Statement */}
      <section className="mx-auto max-w-[1200px] px-5 sm:px-6 py-16 sm:py-24">
        <ul className="space-y-1 sm:space-y-2">
          {STATEMENT.map((s) => <li key={s} className="headline text-[34px] sm:text-[72px]">{s}. <span className="soft">Done.</span></li>)}
        </ul>
      </section>

      {/* Pricing */}
      <Section id="pricing" kicker="Pricing" title="Good branding." soft="Within reach."
        sub="Thoughtful branding shouldn&apos;t be reserved for companies with big budgets. Start by exploring who you are, then choose the plan that gives your brand room to grow.">
        <div className="grid md:grid-cols-3 gap-3">
          {PLANS.map((p) => (
            <div key={p.name} className={cx("rounded-[28px] p-8 flex flex-col", p.featured ? "bg-ink text-white" : "bg-white shadow-soft")}>
              <div className={cx("text-[14px]", p.featured ? "text-white/60" : "text-muted")}>{p.name}</div>
              <div className="mt-4 flex items-baseline gap-2"><span className="headline text-[52px]">{p.price}</span><span className={p.featured ? "text-white/60" : "text-muted"}>{p.note}</span></div>
              <ul className={cx("mt-6 space-y-2 text-[15px]", p.featured ? "text-white/80" : "text-muted")}>{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
              <div className="mt-auto pt-8"><LinkButton href="/create" variant={p.featured ? "soft" : "primary"} className={cx("w-full justify-center", p.featured && "!bg-white !text-ink")}>{p.cta}</LinkButton></div>
            </div>
          ))}
        </div>
        <p className="mt-5 text-[13px] text-muted">Prices are early and may change. Payments are not active yet: every plan is open while we&apos;re in preview.</p>
      </Section>

      {/* Manifesto */}
      <section id="manifesto" className="mx-auto max-w-[900px] px-5 sm:px-6 py-16 sm:py-28 text-center scroll-mt-16">
        <div className="text-[13px] text-muted">Manifesto</div>
        <h2 className="headline text-[40px] sm:text-[72px] mt-4">Brand is a commitment.</h2>
        <p className="mt-8 text-[19px] sm:text-[24px] leading-relaxed">To the people you serve. To the things you believe in. To the kind of company you want to become.</p>
        <p className="mt-6 text-[17px] sm:text-[19px] leading-relaxed text-muted">Every word, every colour and every experience is an opportunity to express that commitment. Because the best brands don&apos;t just look good. They mean something.</p>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-[1200px] px-5 sm:px-6 pb-20 sm:pb-28">
        <div className="rounded-[28px] sm:rounded-card bg-white shadow-soft px-6 py-16 sm:py-24 text-center">
          <h2 className="headline text-[36px] sm:text-[64px] max-w-[900px] mx-auto">You&apos;ve got a company to build. <span className="soft">Let&apos;s get your brand done.</span></h2>
          <p className="mt-5 text-muted text-[17px] max-w-[560px] mx-auto">From your first idea to a complete brand with meaning, character and a voice of its own.</p>
          <div className="mt-8"><LinkButton href="/create" size="lg" className="shadow-lift">{CTA}</LinkButton></div>
          <p className="mt-4 text-[14px] text-muted">Start for free.</p>
        </div>
      </section>

      <footer className="mx-auto max-w-[1200px] px-5 sm:px-6 py-10 text-muted text-[14px] flex flex-col sm:flex-row gap-4 justify-between">
        <span>Done. Brand as software.</span>
        <nav className="flex flex-wrap gap-5">
          <a href="#how" className="hover:text-ink">How it works</a>
          <a href="#pricing" className="hover:text-ink">Pricing</a>
          <a href="#agents" className="hover:text-ink">For agents</a>
          <a href="#manifesto" className="hover:text-ink">Manifesto</a>
        </nav>
      </footer>
    </main>
  );
}
