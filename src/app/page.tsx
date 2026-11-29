import Link from "next/link";
import type { ReactNode } from "react";
import { assetCount } from "@/lib/tiers";
import { Wordmark } from "@/components/ui";
import { Plans } from "@/components/landing/Plans";

// Landing v5. Reference lock: /mnt/project-files/landing-v5/reference-lock.md
// Primary: Vercel (light #fafafa field, Geist, small capsules, demo + proof rail, one dark inset).
// Borrowed: brand.ai two-tone chapter heads and mono captions. Previous: /v4 (Savee), /v3, /v2, /v1.

const MUTED = "text-[#8f8f8f]";
const COPY = "text-[#4d4d4d]";
const WRAP = "mx-auto max-w-[1248px] px-5 sm:px-8";

function Cta({ href, children, ghost, dark }: { href: string; children: ReactNode; ghost?: boolean; dark?: boolean }) {
  const base = "h-10 px-4 rounded-full inline-flex items-center justify-center text-[15px] font-medium transition-colors";
  const look = dark
    ? ghost ? "text-[#ededed] shadow-[0_0_0_1px_#2e2e2e] hover:bg-white/5" : "bg-[#ededed] text-[#0a0a0a] hover:bg-white"
    : ghost ? "bg-white text-[#171717] shadow-[0_0_0_1px_#ebebeb] hover:shadow-[0_0_0_1px_#c9c9c9]" : "bg-[#171717] text-white hover:bg-black";
  const cls = `${base} ${look}`;
  return href.startsWith("#") ? <a href={href} className={cls}>{children}</a> : <Link href={href} className={cls}>{children}</Link>;
}

/** Two-tone chapter head: ink statement, muted continuation, same size and weight. */
function H2({ ink, soft, className = "" }: { ink: ReactNode; soft?: ReactNode; className?: string }) {
  return (
    <h2 className={`headline text-[36px] sm:text-[52px] leading-[1.04] tracking-[-0.045em] [text-wrap:balance] ${className}`}>
      {ink}{soft && <> <span className="text-[#a3a3a3]">{soft}</span></>}
    </h2>
  );
}

function Label({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return <div className={`font-[family-name:var(--font-geist-mono),ui-monospace,monospace] text-[12px] tracking-[0.01em] ${dark ? "text-[#a1a1a1]" : MUTED}`}>{children}</div>;
}

/** A real product screen in a light floating window, fading into the canvas. */
function Window({ src, alt, caption, fade = true, className = "" }: { src: string; alt: string; caption?: string; fade?: boolean; className?: string }) {
  return (
    <figure className={className}>
      <div className="relative rounded-[12px] bg-white overflow-hidden shadow-[0_0_0_1px_rgba(0,0,0,.08),0_2px_2px_rgba(0,0,0,.04),0_8px_16px_-4px_rgba(0,0,0,.04)]">
        <div className="h-8 flex items-center gap-1.5 px-3 border-b border-black/[.06]">
          {[0, 1, 2].map((i) => <span key={i} className="size-2 rounded-full bg-[#e6e6e6]" />)}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/landing/${src}`} alt={alt} width={2560} height={1600} decoding="async" loading="lazy" className="block w-full h-auto" />
        {fade && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%] bg-gradient-to-t from-[#fafafa] to-transparent" />}
      </div>
      {caption && <figcaption className="mt-3"><Label>{caption}</Label></figcaption>}
    </figure>
  );
}

const STEPS = [
  { n: "01", t: "Answer ten questions", d: "Who you serve, what you believe, what only you do. Start from a sentence, your website or a folder of files. Every question comes with suggestions.", src: "onboarding.jpg", cap: "Onboarding · about 15 minutes" },
  { n: "02", t: "Approve the strategy", d: "Done writes a Brand Commitment Matrix: six statements every later decision is checked against. Nothing is drawn until you approve it.", src: "strategy.jpg", cap: "Strategy review · before anything is drawn" },
  { n: "03", t: "Pick one of three directions", d: "One strategy, three ideas. Each has its own logo, palette, type and voice. Choose one, or take parts from each.", src: "directions.jpg", cap: "Directions · Northwind demo brand" },
  { n: "04", t: "Run the brand from the guidebook", d: "Every asset in one place with the reason it exists and the prompt that made it. Edit, regenerate, keep every version.", src: "logo.jpg", cap: "Guidebook · logo page" },
];

const COMPARE = [
  { who: "Branding agency", price: "$15k to $50k", time: "2 to 4 months", get: "Real strategy, delivered as a PDF. Every new asset is another invoice." },
  { who: "Logo maker", price: "$20 to $100", time: "10 minutes", get: "A logo and two fonts. No strategy, no voice, nothing your tools can follow." },
  { who: "Done", price: "From $39 a month", time: "One evening", get: "Strategy, identity and a guidebook that checks every new asset against your brand.", us: true },
];

const CHECKS = [
  ["Contrast", "Every text and background pair passes WCAG AA and APCA."],
  ["Colour", "Palette colours stay distinct (ΔE) and hold for colour-blind readers."],
  ["Logo", "The SVG is audited for gradients, hairlines and detail lost at 16 px."],
  ["Words", "Copy is checked against 40 generic AI phrases and your banned words."],
  ["Channels", "Posts fit the limits of LinkedIn, X, Instagram, Threads and Bluesky."],
  ["Art direction", "A model reviews voice, strategy fit and images, and explains each fix."],
];

const TOOLS = [
  ["get_brand_context", "strategy and commitment matrix"],
  ["get_guidelines", "voice, logo, colour and type rules"],
  ["get_tokens", "palette and type as code"],
  ["get_assets", "logo, images, templates"],
  ["check_asset", "score, broken rule, suggested fix"],
];

const FAQ = [
  ["Is this a logo generator?", `No. The logo is one of ${assetCount("basic")} to ${assetCount("full")} assets, and it comes last. Done starts with strategy: who you serve, what you believe, what only you do. The logo, colours, type and words are then designed to say that, and each one shows the reason it exists.`],
  ["What is free?", "Onboarding, the strategy and three directions. No card needed. You pay when you choose a direction and want the full identity and guidebook."],
  ["What does “brand as software” mean?", "Your brand stops being a PDF. It becomes structured data with rules: tokens, voice, assets and the reasons behind them. People read it in the guidebook, AI tools read it over MCP, and both can check their work against it."],
  ["How do my AI tools follow the brand?", "Add the Done MCP server to Claude, Cursor or any MCP client. The agent reads your rules and tokens, and calls check_asset on what it makes, so a post or a landing page is checked before it ships."],
  ["Which models make the assets?", "Strategy and copy use Gemini and Claude, images use Nano Banana with Flux as a fallback, and sound uses ElevenLabs. Every asset keeps the prompt that made it."],
  ["Can my team use it?", "Yes. Seats share one company guidebook: 1 seat on Basic, 3 on Extended, 10 on Full."],
  ["Can I export everything?", "SVG and PNG for the logo and images, MP3 for sound, design tokens for code, and the whole guidebook as Markdown."],
];

export default function Home() {
  return (
    <main className="flex-1 min-h-screen bg-[#fafafa] text-[#171717] app-ui overflow-x-hidden">
      <header className="sticky top-0 z-50 bg-[#fafafa]/85 backdrop-blur-md border-b border-black/[.06]">
        <div className={`${WRAP} h-16 flex items-center justify-between text-[14px]`}>
          <div className="flex items-center gap-8">
            <Wordmark />
            <nav className={`hidden md:flex gap-6 ${COPY}`}>
              {[["#how", "How it works"], ["#agents", "For agents"], ["#quality", "Quality"], ["#pricing", "Pricing"], ["#faq", "FAQ"]].map(([h, t]) => (
                <a key={h} href={h} className="hover:text-[#171717] transition-colors">{t}</a>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/quick" className="hidden sm:inline-flex h-8 px-3 items-center rounded-[6px] bg-white shadow-[0_0_0_1px_#ebebeb] font-medium">Quick start</Link>
            <Link href="/create" className="h-8 px-3 inline-flex items-center rounded-[6px] bg-[#171717] text-white font-medium">Start free</Link>
          </div>
        </div>
      </header>

      {/* Promise: left statement, right utility rail, then the product */}
      <section className={`${WRAP} pt-16 sm:pt-[112px]`}>
        <div className="grid lg:grid-cols-[1fr_300px] gap-10 lg:gap-16 items-end">
          <div>
            <Label>Brand as software</Label>
            <h1 className="mt-5 headline text-[44px] sm:text-[72px] leading-[1] tracking-[-0.05em] [text-wrap:balance] max-w-[760px]">
              A brand your team and your agents can run on.
            </h1>
            <p className={`mt-6 max-w-[520px] text-[17px] sm:text-[18px] leading-[1.55] ${COPY} [text-wrap:pretty]`}>
              Answer ten questions. Done writes the strategy, designs three directions and builds a guidebook that people read and AI tools follow.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Cta href="/create">Start free</Cta>
              <Cta href="#how" ghost>See how it works</Cta>
            </div>
          </div>
          <ul className={`text-[15px] leading-[1.5] ${COPY} divide-y divide-black/[.07] border-y border-black/[.07]`}>
            <li className="py-3"><span className="text-[#171717]">Strategy before pixels.</span> Nothing is drawn until you approve it.</li>
            <li className="py-3"><span className="text-[#171717]">Every asset explains itself.</span> The reason and the prompt stay attached.</li>
            <li className="py-3"><span className="text-[#171717]">Agents check their work.</span> Over MCP, before it ships.</li>
          </ul>
        </div>
        <Window className="mt-14 sm:mt-20" src="guidebook.jpg" alt="Done guidebook: brand platform assets for the Northwind demo brand" caption="Guidebook · Northwind, a demo brand made in Done" />
      </section>

      {/* Problem */}
      <section className={`${WRAP} pt-28 sm:pt-[200px]`}>
        <div className="grid lg:grid-cols-[1fr_1fr] gap-6 lg:gap-16 items-end">
          <H2 ink="Agents make more of your brand every week." soft="Nobody gave them the rules." />
          <p className={`text-[17px] sm:text-[18px] leading-[1.55] ${COPY} max-w-[500px] [text-wrap:pretty]`}>
            AI tools write your posts, decks and pages. A PDF guideline is read by nobody, and by no agent, so every new asset drifts a little further. Until now founders had two options.
          </p>
        </div>
        <div className="mt-12 sm:mt-16 grid md:grid-cols-3 rounded-[2px] shadow-[0_0_0_1px_#e6e6e6]">
          {COMPARE.map((c) => (
            <div key={c.who} className={`p-7 sm:p-8 flex flex-col ${c.us ? "bg-white" : ""} border-b md:border-b-0 md:border-r last:border-0 border-[#e6e6e6]`}>
              <div className="flex items-center justify-between"><span className="text-[15px] font-medium">{c.who}</span>{c.us && <Label>Third option</Label>}</div>
              <div className="mt-10 headline text-[32px] leading-[1.05] tracking-[-0.04em]">{c.price}</div>
              <div className={`mt-1 text-[15px] ${MUTED}`}>{c.time}</div>
              <p className={`mt-6 text-[15px] leading-[1.5] ${COPY}`}>{c.get}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works: broad screen beside a narrow proof rail, alternating */}
      <section id="how" className={`${WRAP} pt-28 sm:pt-[200px] scroll-mt-20`}>
        <div className="grid lg:grid-cols-[1fr_1fr] gap-6 lg:gap-16 items-end">
          <H2 ink="How it works." soft="One evening, four steps." />
          <p className={`text-[17px] sm:text-[18px] leading-[1.55] ${COPY} max-w-[500px]`}>The method of a senior brand strategist, run by an agent. It does the research and drafts. You make the choices.</p>
        </div>
        <div className="mt-16 sm:mt-24 space-y-20 sm:space-y-32">
          {STEPS.map((s, i) => (
            <div key={s.n} className="grid lg:grid-cols-12 gap-8 lg:gap-6 items-center">
              <Window src={s.src} alt={s.t} caption={s.cap} className={`lg:col-span-8 ${i % 2 ? "lg:order-2" : ""}`} />
              <div className={`lg:col-span-4 ${i % 2 ? "lg:order-1 lg:pr-10" : "lg:pl-10"}`}>
                <Label>{s.n}</Label>
                <h3 className="mt-3 headline text-[26px] sm:text-[28px] leading-[1.15] tracking-[-0.035em]">{s.t}</h3>
                <p className={`mt-3 text-[16px] leading-[1.55] ${COPY} [text-wrap:pretty]`}>{s.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Agents: the one contained dark chapter */}
      <section id="agents" className={`${WRAP} pt-28 sm:pt-[200px] scroll-mt-20`}>
        <div className="rounded-[2px] bg-[#0a0a0a] text-[#ededed] shadow-[0_0_0_1px_#2e2e2e] px-6 py-14 sm:px-14 sm:py-[96px] grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div>
            <Label dark>Model Context Protocol</Label>
            <h2 className="mt-4 headline text-[36px] sm:text-[52px] leading-[1.04] tracking-[-0.045em] [text-wrap:balance]">
              Your brand, as an API. <span className="text-[#6b6b6b]">Any agent can read it.</span>
            </h2>
            <p className="mt-6 max-w-[460px] text-[17px] leading-[1.55] text-[#a1a1a1] [text-wrap:pretty]">
              Connect Claude, Cursor or any MCP client. The agent pulls your rules, tokens and files, then checks its own output before it ships.
            </p>
            <div className="mt-8"><Cta href="/create" dark>Start free</Cta></div>
          </div>
          <div className="rounded-[8px] bg-[#111] shadow-[0_0_0_1px_#2e2e2e] overflow-hidden font-[family-name:var(--font-geist-mono),ui-monospace,monospace] text-[12.5px] sm:text-[13px] leading-[1.8]">
            <div className="h-10 px-4 flex items-center justify-between border-b border-[#2e2e2e] text-[#7d7d7d]"><span>claude_desktop_config.json</span><span>MCP</span></div>
            <div className="px-4 sm:px-5 py-4 text-[#a1a1a1] overflow-x-auto whitespace-pre">{`{
  "mcpServers": {
    "done": { "url": "https://done.ceo/api/mcp/northwind" }
  }
}`}</div>
            <div className="border-t border-[#2e2e2e] px-4 sm:px-5 py-4">
              <div className="text-[#6b6b6b]">{"// tools your agent gets"}</div>
              {TOOLS.map(([a, b]) => (
                <div key={a} className="sm:flex sm:gap-3 pb-1.5 sm:pb-0"><div className="text-[#ededed]">{a}</div><div className="text-[#6b6b6b]">{b}</div></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Quality: one live check, six structural panels */}
      <section id="quality" className={`${WRAP} pt-28 sm:pt-[200px] scroll-mt-20`}>
        <div className="grid lg:grid-cols-[1fr_1fr] gap-6 lg:gap-16 items-end">
          <H2 ink="Every asset is checked." soft="Before you see it." />
          <p className={`text-[17px] sm:text-[18px] leading-[1.55] ${COPY} max-w-[500px] [text-wrap:pretty]`}>Generated work fails in predictable ways. The brand manager tests for each one, names the rule that broke and returns a fix.</p>
        </div>
        <div className="mt-12 sm:mt-16 grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-[12px] bg-white p-6 sm:p-8 shadow-[0_0_0_1px_rgba(0,0,0,.08),0_8px_16px_-4px_rgba(0,0,0,.04)] flex flex-col">
            <div className="flex items-center justify-between"><Label>Brand manager · LinkedIn post by an agent</Label></div>
            <div className="mt-8 flex items-baseline gap-2"><span className="headline text-[80px] leading-none tracking-[-0.05em]">72</span><span className={`text-[18px] ${MUTED}`}>/ 100</span></div>
            <ul className="mt-8 space-y-4 text-[15px] leading-[1.5]">
              <li className="grid grid-cols-[20px_1fr]"><span className="text-[#d93036]">✕</span><span>&ldquo;Unleash your potential&rdquo; is a generic AI phrase. <span className={MUTED}>Breaks Mores: taste is an advantage.</span></span></li>
              <li className="grid grid-cols-[20px_1fr]"><span className="text-[#d93036]">✕</span><span>#7C3AED is not in the palette. <span className={MUTED}>Closest brand colour: Dawn.</span></span></li>
              <li className="grid grid-cols-[20px_1fr]"><span className="text-[#297a3a]">✓</span><span>Fonts, logo use, contrast, length.</span></li>
            </ul>
            <div className="mt-auto pt-10 border-t border-black/[.06]">
              <div className="pt-5"><Label>Suggested fix</Label></div>
              <div className="mt-2 text-[18px] leading-[1.45]">&ldquo;Get paid on time. Plan the year with a clear head.&rdquo;</div>
            </div>
          </div>
          <div className="lg:col-span-7 grid sm:grid-cols-2 rounded-[2px] shadow-[0_0_0_1px_#e6e6e6]">
            {CHECKS.map(([t, d], i) => (
              <div key={t} className={`p-6 sm:p-7 border-[#e6e6e6] ${i < 4 ? "border-b" : i === 4 ? "border-b sm:border-b-0" : ""} ${i % 2 === 0 ? "sm:border-r" : ""}`}>
                <Label>{String(i + 1).padStart(2, "0")}</Label>
                <div className="mt-6 text-[17px] font-medium tracking-[-0.01em]">{t}</div>
                <p className={`mt-1.5 text-[15px] leading-[1.5] ${COPY}`}>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className={`${WRAP} pt-28 sm:pt-[200px] scroll-mt-20`}>
        <div className="grid lg:grid-cols-[1fr_1fr] gap-6 lg:gap-16 items-end">
          <H2 ink="Start free." soft="Pay when you pick a direction." />
          <p className={`text-[17px] sm:text-[18px] leading-[1.55] ${COPY} max-w-[500px]`}>Strategy and three directions cost nothing. Plans differ by how many assets you get and where your brand needs to show up.</p>
        </div>
        <div className="mt-12 sm:mt-16"><Plans /></div>
        <p className={`mt-5 text-[14px] ${MUTED}`}>Need more? 1,000 extra generation credits for $25.</p>
      </section>

      {/* FAQ */}
      <section id="faq" className={`${WRAP} pt-28 sm:pt-[200px] scroll-mt-20`}>
        <div className="grid lg:grid-cols-[1fr_2fr] gap-10 lg:gap-16">
          <H2 ink="Questions." soft="Plain answers." />
          <div className="border-t border-black/[.08]">
            {FAQ.map(([q, a], i) => (
              <details key={q} open={i === 0} className="group border-b border-black/[.08] [&_summary::-webkit-details-marker]:hidden">
                <summary className="py-5 cursor-pointer list-none grid grid-cols-[40px_1fr_20px] gap-2 items-baseline text-[17px] sm:text-[19px] leading-[1.45]">
                  <span className={`font-[family-name:var(--font-geist-mono),ui-monospace,monospace] text-[13px] ${MUTED}`}>{String(i + 1).padStart(2, "0")}</span>
                  <span>{q}</span>
                  <span className={`${MUTED} text-[18px] transition-transform group-open:rotate-45`}>+</span>
                </summary>
                <p className={`pl-[48px] pr-7 pb-6 -mt-1 text-[15px] sm:text-[16px] leading-[1.6] ${COPY} max-w-[680px]`}>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Close */}
      <section className="px-5 pt-36 pb-36 sm:pt-[260px] sm:pb-[260px] text-center">
        <h2 className="headline text-[40px] sm:text-[56px] leading-[1.02] tracking-[-0.045em] [text-wrap:balance]">Your brand, ready tonight.</h2>
        <p className={`mt-5 text-[17px] ${COPY}`}>Strategy and three directions are free. No card needed.</p>
        <div className="mt-8 flex justify-center gap-3"><Cta href="/create">Start free</Cta><Cta href="/quick" ghost>Quick start</Cta></div>
      </section>

      <footer className="border-t border-black/[.06]">
        <div className={`${WRAP} py-10 grid grid-cols-2 sm:grid-cols-4 gap-8 text-[14px]`}>
          <div className="col-span-2"><Wordmark /><p className={`mt-2 ${COPY}`}>Brand strategy, identity and rules your agents follow.</p></div>
          <div className="space-y-2"><div className="font-medium">Product</div>{[["#how", "How it works"], ["#agents", "For agents"], ["#quality", "Quality"], ["#pricing", "Pricing"]].map(([h, t]) => <a key={h} href={h} className={`block ${COPY} hover:text-[#171717]`}>{t}</a>)}</div>
          <div className="space-y-2"><div className="font-medium">Start</div><Link href="/create" className={`block ${COPY} hover:text-[#171717]`}>Create a brand</Link><Link href="/quick" className={`block ${COPY} hover:text-[#171717]`}>Quick start</Link></div>
        </div>
        <div className={`${WRAP} pb-10`}><Label>Built at Big Berlin Hack 2026 · Qontext track</Label></div>
      </footer>
    </main>
  );
}
