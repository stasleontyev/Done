import Link from "next/link";
import type { ReactNode } from "react";
import { LinkButton, Wordmark, GoogleFonts } from "@/components/ui";
import { HeroTitle } from "@/components/landing/Rotator";
import { Gallery } from "@/components/landing/Gallery";
import { DirectionsDemo } from "@/components/landing/DirectionsDemo";
import { FONTS } from "@/components/landing/samples";

// Landing, Savee-style: a heading and one line per section, the product carries the rest. Previous versions: /v2, /v1.

const CTA = "Get this done";

function Head({ title, soft, sub, children }: { title: string; soft: string; sub: string; children?: ReactNode }) {
  return (
    <div className="text-center max-w-[980px] mx-auto px-5">
      <h2 className="headline text-[34px] sm:text-[56px] [text-wrap:balance]">{title} <span className="soft">{soft}</span></h2>
      <p className="mt-4 text-[16px] sm:text-[18px] leading-relaxed text-muted max-w-[520px] mx-auto">{sub}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

const MATRIX = [
  ["Identity", "Freelancers who run a one-person company"],
  ["Purpose", "Make money feel calm"],
  ["Aims", "Get paid on time, plan a year ahead"],
  ["Onlyness", "The only bank that plans with you, not for you"],
  ["Mores", "Taste is an advantage"],
  ["Values", "Clarity · Warmth · Honesty"],
];

const PLANS = [
  { name: "Explore", for: "See who you are", price: "$0", items: ["Guided onboarding", "Strategy and matrix", "Three directions"] },
  { name: "Brand", for: "For founders", price: "$39", per: "/ mo", items: ["Complete identity", "Living guidebook", "Brand manager", "MCP and exports"], tag: "Popular" },
  { name: "Team", for: "One brand, your whole team", price: "$99", per: "/ mo", items: ["Everything in Brand", "Seats and roles", "Shared storage and history"] },
];

export default function HomeV3() {
  return (
    <main className="flex-1 bg-canvas min-h-screen app-ui overflow-x-hidden">
      <GoogleFonts families={FONTS} />

      <header className="mx-auto max-w-[1280px] px-5 sm:px-8 h-16 flex items-center justify-between text-[14px]">
        <div className="flex items-center gap-7">
          <Wordmark />
          <a href="#how" className="hidden sm:inline text-muted hover:text-ink">How it works</a>
          <a href="#agents" className="hidden sm:inline text-muted hover:text-ink">For agents</a>
          <a href="#pricing" className="hidden sm:inline text-muted hover:text-ink">Pricing</a>
        </div>
        <Link href="/create" className="text-muted hover:text-ink">Start</Link>
      </header>

      {/* Hero */}
      <section className="pt-16 sm:pt-28 pb-14 sm:pb-20 text-center px-5">
        <HeroTitle />
        <p className="mt-6 text-[16px] sm:text-[18px] text-muted">Strategy, identity and guidelines, built from what you believe.</p>
        <div className="mt-8 flex justify-center gap-2">
          <LinkButton href="/create">{CTA}</LinkButton>
          <a href="#how" className="h-11 px-5 rounded-pill bg-surface text-ink text-[15px] font-medium inline-flex items-center hover:bg-line">How it works</a>
        </div>
      </section>

      <section className="px-3 sm:px-8 max-w-[1440px] mx-auto">
        <div className="relative max-h-[640px] sm:max-h-[780px] overflow-hidden">
          <Gallery />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-canvas to-transparent" />
        </div>
        <p className="mt-2 text-center text-[13px] text-muted">Sample directions drafted by Done</p>
      </section>

      {/* Strategy */}
      <section id="how" className="pt-28 sm:pt-40 scroll-mt-10">
        <Head title="Strategy first." soft="Pixels second." sub="A few honest questions about your customers and your company. Nothing gets drawn until you approve the answer." />
        <div className="mt-12 max-w-[920px] mx-auto px-5">
          <div className="grid grid-cols-2 gap-2.5">
            {MATRIX.map(([k, v], i) => (
              <div key={k} className="rounded-[22px] p-5 sm:p-7 min-h-[120px] sm:min-h-[150px] flex flex-col bg-white shadow-soft">
                <span className="text-[12px] text-muted flex items-center gap-2"><span className={`size-1.5 rounded-full ${i % 2 ? "bg-ink" : "bg-soft"}`} />{k}</span>
                <span className="mt-auto text-[16px] sm:text-[22px] leading-snug tracking-tight">{v}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 text-center text-[13px] text-muted"><span>Your customers</span><span>Your company</span></div>
        </div>
      </section>

      {/* Directions */}
      <section className="pt-28 sm:pt-40">
        <Head title="Three directions." soft="One shared belief." sub="Each with its own idea, voice and moodboard. Pick the one that feels like you." />
        <div className="mt-12 max-w-[1000px] mx-auto px-3 sm:px-5"><DirectionsDemo /></div>
      </section>

      {/* Agents */}
      <section id="agents" className="pt-28 sm:pt-40 max-w-[1100px] mx-auto px-5 grid md:grid-cols-2 gap-10 md:gap-16 items-center scroll-mt-10">
        <div>
          <h2 className="headline text-[34px] sm:text-[52px]">Give your agents<br /><span className="soft">a brand.</span></h2>
          <p className="mt-4 text-[16px] sm:text-[18px] leading-relaxed text-muted max-w-[420px]">Claude, Cursor and any MCP tool read your guidelines and check their work before it ships.</p>
          <div className="mt-6"><LinkButton href="/create">Connect MCP</LinkButton></div>
        </div>
        <div className="rounded-[28px] bg-ink text-white p-6 sm:p-8 font-mono text-[12px] sm:text-[13px] leading-relaxed shadow-lift">
          <div className="text-white/40">› check_asset(&quot;LinkedIn post&quot;)</div>
          <div className="mt-5 flex items-baseline gap-3"><span className="font-sans headline text-[56px]">72</span><span className="text-white/50 font-sans">/ 100</span></div>
          <div className="mt-4 space-y-2">
            <div><span className="text-[#ff8a7a]">✕</span> “Unleash your potential” <span className="text-white/40">· voice-banned · Mores</span></div>
            <div><span className="text-[#ff8a7a]">✕</span> #7C3AED is not in the palette <span className="text-white/40">· color · Values</span></div>
            <div><span className="text-[#9be29b]">✓</span> Type, logo, contrast</div>
          </div>
          <div className="mt-5 pt-5 border-t border-white/10 text-white/70">Fixed: “Get paid on time. Plan the year with a clear head.”</div>
        </div>
      </section>

      {/* Guidebook */}
      <section className="pt-28 sm:pt-40">
        <Head title="Not a PDF." soft="A living brand." sub="Every asset shows why it exists and the prompt that made it. Change a word, regenerate, keep every version." />
        <div className="mt-12 max-w-[1100px] mx-auto px-5 grid sm:grid-cols-3 gap-3">
          {[
            ["Guidebook", "Logo, colour, type, voice, imagery."],
            ["Brand manager", "Score, broken rule, the fix."],
            ["Sound", "A sound logo and interface sounds."],
          ].map(([t, d], i) => (
            <div key={t} className="rounded-[28px] bg-white shadow-soft p-6 min-h-[260px] flex flex-col">
              <div className="flex-1 grid place-items-center">
                {i === 0 && <div className="inline-flex p-1 rounded-pill bg-canvas text-[13px]"><span className="px-3 h-8 leading-8 rounded-pill bg-ink text-white">Asset</span><span className="px-3 h-8 leading-8 text-muted">Description</span><span className="px-3 h-8 leading-8 text-muted">Prompt</span></div>}
                {i === 1 && <div className="text-center"><div className="headline text-[64px]">94</div><div className="text-[13px] text-muted">On brand</div></div>}
                {i === 2 && <div className="flex items-end gap-[3px] h-14 w-[70%]">{Array.from({ length: 28 }, (_, k) => <span key={k} className="flex-1 rounded-full bg-ink" style={{ height: `${20 + Math.abs(Math.sin(k * 0.8)) * 80}%` }} />)}</div>}
              </div>
              <div className="mt-6 text-[17px] font-medium">{t}</div>
              <div className="text-[14px] text-muted">{d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="pt-28 sm:pt-40 scroll-mt-10">
        <Head title="Start free." soft="Grow later." sub="No agency fees. No months of waiting." />
        <div className="mt-12 max-w-[1100px] mx-auto px-5 grid md:grid-cols-3 gap-3">
          {PLANS.map((p) => (
            <div key={p.name} className="rounded-[28px] bg-white shadow-soft p-7 sm:p-8 flex flex-col">
              <div className="flex items-start justify-between"><div><div className="text-[18px] font-medium">{p.name}</div><div className="text-[14px] text-muted">{p.for}</div></div>{p.tag && <span className="h-7 px-3 leading-7 rounded-pill bg-ink text-white text-[12px]">{p.tag}</span>}</div>
              <div className="mt-8 flex items-baseline gap-1.5"><span className="headline text-[48px]">{p.price}</span>{p.per && <span className="text-muted">{p.per}</span>}</div>
              <ul className="mt-6 space-y-2 text-[15px] text-muted">{p.items.map((x) => <li key={x}>✓ <span className="ml-1">{x}</span></li>)}</ul>
              <div className="mt-auto pt-8"><LinkButton href="/create">{CTA}</LinkButton></div>
            </div>
          ))}
        </div>
        <p className="mt-5 text-center text-[13px] text-muted">Every plan is open while Done is in preview.</p>
      </section>

      {/* Close */}
      <section className="pt-32 sm:pt-44 pb-28 sm:pb-40">
        <Head title="A company to build?" soft="Let's get your brand done." sub="Start with one sentence.">
          <LinkButton href="/create" size="lg" className="shadow-lift">{CTA}</LinkButton>
        </Head>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-12 grid grid-cols-2 sm:grid-cols-4 gap-8 text-[14px]">
          <div className="col-span-2"><Wordmark /><p className="mt-2 text-muted">Brand as a commitment.</p></div>
          <div className="space-y-2"><div className="text-muted">Product</div><a href="#how" className="block">How it works</a><a href="#agents" className="block">For agents</a><a href="#pricing" className="block">Pricing</a></div>
          <div className="space-y-2"><div className="text-muted">Start</div><Link href="/create" className="block">Create a brand</Link><Link href="/quick" className="block">Quick start</Link></div>
        </div>
      </footer>
    </main>
  );
}
