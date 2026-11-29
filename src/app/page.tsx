import Link from "next/link";
import { assetCount } from "@/lib/tiers";
import type { ReactNode } from "react";
import { Wordmark, GoogleFonts } from "@/components/ui";
import { Gallery } from "@/components/landing/Gallery";
import { FONTS } from "@/components/landing/samples";
import { Pricing } from "@/components/landing/Product";
import { Logos } from "@/components/landing/Logos";

// Sales landing. Type and spacing measured from savee.com at 1512px:
// H1 100/1.0, H2 68/1.03, body 20/1.45 #404040, page #f3f3f3, 54px pill buttons, 16px gallery gutters.
// Previous versions: /v3, /v2, /v1.

const INK = "text-[#0a0a0a]";
const SUB = "text-[17px] sm:text-[20px] leading-[1.45] text-[#404040] [text-wrap:pretty]";

function Btn({ href, children, soft }: { href: string; children: ReactNode; soft?: boolean }) {
  const cls = `h-[54px] px-7 rounded-full inline-flex items-center justify-center text-[16px] font-medium transition active:scale-[.98] ${soft ? "bg-[#dadada] text-[#0a0a0a] hover:bg-[#cfcfcf]" : "bg-[#0a0a0a] text-white hover:bg-black"}`;
  return href.startsWith("#") ? <a href={href} className={cls}>{children}</a> : <Link href={href} className={cls}>{children}</Link>;
}

/** A real product screen, captured from the app (public/landing). */
function Screen({ src, alt }: { src: string; alt: string }) {
  return (
    <figure className="rounded-[18px] sm:rounded-[22px] overflow-hidden bg-white ring-1 ring-black/[.06] shadow-[0_1px_2px_rgba(0,0,0,.04),0_24px_64px_rgba(0,0,0,.08)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`landing/${src}`} alt={alt} width={2560} height={1600} decoding="async" className="block w-full h-auto" />
    </figure>
  );
}

function H2({ children, soft, center = true }: { children: ReactNode; soft?: ReactNode; center?: boolean }) {
  return (
    <h2 className={`headline text-[40px] sm:text-[68px] leading-[1.03] tracking-[-0.04em] ${INK} [text-wrap:balance] ${center ? "text-center max-w-[1000px] mx-auto" : ""}`}>
      {children}{soft && <> <span className="grad-soft">{soft}</span></>}
    </h2>
  );
}

const MATRIX = [
  ["Identity", "Who your customers are", "Purpose", "Why the company exists"],
  ["Aims", "What they want to achieve", "Onlyness", "What only you do"],
  ["Mores", "How they belong", "Values", "How you behave"],
];

const STEPS = [
  { n: "1", t: "Answer ten questions", d: "About your customers, what you believe and what only you do. Every question has suggestions if you get stuck.", v: <Screen src="onboarding.jpg" alt="Onboarding: company name and what you do" /> },
  { n: "2", t: "Approve the strategy", d: "Done turns your answers into a Brand Commitment Matrix: six statements that every later decision is checked against. Nothing is drawn until you approve it.", v: <Screen src="strategy.jpg" alt="Strategy review before anything is drawn" /> },
  { n: "3", t: "Pick one of three directions", d: "Same strategy, three different ideas, each with its own logo, palette, type and tone of voice. Choose one, or mix parts of them.", v: <Screen src="directions.jpg" alt="Three directions, First Light shown" /> },
  { n: "4", t: "Get the guidebook", d: "Every asset in one place, with the reason it exists and the prompt that made it. Change a word, regenerate, and keep every version.", v: <Screen src="guidebook.jpg" alt="Guidebook: brand platform assets" /> },
];

const COMPARE = [
  { who: "Branding agency", price: "$15k to $50k", time: "2 to 4 months", get: "A strategy deck and a PDF guideline. Every new asset is another invoice." },
  { who: "Logo maker", price: "$20 to $100", time: "10 minutes", get: "A logo and two fonts. No strategy, no voice, and it looks like everyone else's." },
  { who: "Done", price: "From $39 a month", time: "12 minutes", get: "Strategy, full identity and a guidebook that checks every new asset against your brand.", us: true },
];

const CHECKS = [
  ["Contrast", "Every text and background pair passes WCAG AA and APCA."],
  ["Colour", "Palette colours stay apart (ΔE) and still read for colour-blind people."],
  ["Logo", "The SVG is audited: no gradients, no hairlines, no detail that vanishes at 16 px."],
  ["Words", "Copy is checked against 40 generic AI phrases and your own banned words."],
  ["Channels", "Posts fit the limits of LinkedIn, X, Instagram, Threads and Bluesky."],
  ["Art director", "Gemini reviews voice, strategy fit and images, then explains each fix."],
];

const FAQ = [
  ["Is this a logo generator?", `No. A logo is one of ${assetCount("basic")} to ${assetCount("full")} assets, and it comes last. Done starts with strategy: who you serve, what you believe, what only you do. The logo, colours, type and words are then designed to say that, and each one shows the reason it exists.`],
  ["What is free?", "Onboarding, the strategy and three directions are free and need no card. You pay when you choose a direction and want the full identity and guidebook."],
  ["Which AI models make the assets?", "Text and strategy use Gemini, Claude and GPT. You can compare them side by side. Images use Nano Banana with Flux as a fallback, sound uses ElevenLabs and the brand voice uses Gradium."],
  ["Can my team use it?", "Yes. Seats share one company's guidebook: 1 seat on Basic, 3 on Extended, 10 on Full. Everyone works from the same rules and the same files."],
  ["How do my AI tools follow the brand?", "Done exposes your guidebook over MCP. Claude, Cursor and other MCP clients read the rules and call check_asset on what they make, so a post or a landing page is checked before it ships."],
  ["What if I don't like a direction?", "Edit the strategy or any answer and generate again. Every asset can be regenerated on its own with your notes, and every version is kept."],
  ["Can I export everything?", "Yes. SVG and PNG for the logo and images, MP3 for sound, design tokens for code, and the whole guidebook as Markdown."],
];

export default function Home() {
  return (
    <main className={`flex-1 bg-[#f3f3f3] min-h-screen app-ui overflow-x-hidden ${INK}`}>
      <GoogleFonts families={FONTS} />

      <header className="px-5 sm:px-[33px] h-[66px] flex items-center justify-between text-[16px]">
        <div className="flex items-center gap-9">
          <Wordmark />
          <nav className="hidden md:flex gap-8 text-[#404040]">
            <a href="#how" className="hover:text-[#0a0a0a]">How it works</a>
            <a href="#agents" className="hover:text-[#0a0a0a]">For agents</a>
            <a href="#quality" className="hover:text-[#0a0a0a]">Quality</a>
            <a href="#pricing" className="hover:text-[#0a0a0a]">Pricing</a>
            <a href="#faq" className="hover:text-[#0a0a0a]">FAQ</a>
          </nav>
        </div>
        <div className="flex items-center gap-6">
          <Link href="/create" className="h-10 px-5 rounded-full bg-[#0a0a0a] text-white inline-flex items-center text-[15px] font-medium">Start free</Link>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-16 sm:pt-[120px] text-center px-5">
        <a href="#agents" className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-white text-[14px] text-[#404040] mb-8 sm:mb-10 hover:text-[#0a0a0a]"><span className="size-1.5 rounded-full bg-[#0a0a0a]" />Brand as software: your guidebook, readable by AI agents over MCP</a>
        <h1 className="headline text-[48px] sm:text-[100px] leading-[1.0] sm:leading-[1.0] tracking-[-0.045em] [text-wrap:balance] max-w-[1200px] mx-auto">
          A brand you can explain, <span className="grad-soft">built in 12 minutes.</span>
        </h1>
        <p className={`mt-7 sm:mt-10 max-w-[640px] mx-auto ${SUB}`}>
          Answer ten questions about your company. Done writes the strategy, designs three directions and builds a guidebook your team and AI tools follow.
        </p>
        <div className="mt-8 sm:mt-9 flex flex-col sm:flex-row justify-center gap-3 max-w-[360px] sm:max-w-none mx-auto">
          <Btn href="/create">Start free</Btn>
        </div>
        <p className="mt-5 text-[14px] text-[#737373]">Strategy and three directions are free. No card needed.</p>
      </section>

      <section className="mt-16 sm:mt-[110px] px-3 sm:px-[33px]">
        <div className="relative max-h-[620px] sm:max-h-[820px] overflow-hidden">
          <Gallery />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#f3f3f3] to-transparent" />
        </div>
        <p className="mt-1 text-center text-[14px] text-[#737373]">Sample directions generated by Done for made-up companies.</p>
      </section>

      {/* Meaning: brand as a commitment */}
      <section className="pt-28 sm:pt-[180px] px-5">
        <H2 soft="It's what you commit to.">A brand is not how you look.</H2>
        <p className={`mt-6 text-center max-w-[620px] mx-auto ${SUB}`}>Done starts from your values, the way a brand strategist would. Your logo, colours, type and voice all follow from six statements you approve.</p>
        <div className="mt-14 sm:mt-20 max-w-[1200px] mx-auto rounded-[32px] bg-white overflow-hidden">
          <div className="grid grid-cols-2 text-[15px] text-[#737373] border-b border-black/[.07]">
            <div className="px-6 sm:px-10 py-5">Your customers</div>
            <div className="px-6 sm:px-10 py-5 border-l border-black/[.07]">Your company</div>
          </div>
          {MATRIX.map(([a, ad, b, bd]) => (
            <div key={a} className="grid grid-cols-2 border-b last:border-0 border-black/[.07]">
              <div className="px-6 sm:px-10 py-7 sm:py-9"><div className="headline text-[24px] sm:text-[32px] leading-[1.1]">{a}</div><div className="mt-1 text-[16px] sm:text-[17px] text-[#404040]">{ad}</div></div>
              <div className="px-6 sm:px-10 py-7 sm:py-9 border-l border-black/[.07]"><div className="headline text-[24px] sm:text-[32px] leading-[1.1]">{b}</div><div className="mt-1 text-[16px] sm:text-[17px] text-[#404040]">{bd}</div></div>
            </div>
          ))}
        </div>
        <p className="mt-5 text-center text-[14px] text-[#737373]">Marty Neumeier&apos;s Brand Commitment Matrix. Nothing is drawn until you approve it.</p>
      </section>

      {/* Problem */}
      <section className="pt-28 sm:pt-[180px] px-5">
        <H2 soft="Done is the third.">Founders have had two options.</H2>
        <p className={`mt-6 text-center max-w-[620px] mx-auto ${SUB}`}>An agency builds a real brand but costs months and a funding round. A logo maker is cheap and fast but gives you a picture, not a brand.</p>
        <div className="mt-14 sm:mt-20 max-w-[1200px] mx-auto grid md:grid-cols-3 rounded-[32px] bg-white overflow-hidden">
          {COMPARE.map((c) => (
            <div key={c.who} className={`p-8 sm:p-10 flex flex-col ${c.us ? "" : "border-b md:border-b-0 md:border-r border-black/[.07]"}`}>
              <div className="text-[20px] font-medium">{c.who}</div>
              <div className="mt-10 headline text-[32px] sm:text-[38px] leading-[1.1]">{c.price}</div>
              <div className={`mt-1 text-[17px] text-[#737373]`}>{c.time}</div>
              <p className={`mt-8 text-[17px] leading-[1.45] text-[#404040]`}>{c.get}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="pt-28 sm:pt-[180px] px-5 scroll-mt-6">
        <H2 soft="About 12 minutes.">How it works.</H2>
        <div className="mt-14 sm:mt-24 max-w-[1200px] mx-auto space-y-20 sm:space-y-32">
          {STEPS.map((s) => (
            <div key={s.n} className="grid lg:grid-cols-[1fr_2fr] gap-8 lg:gap-14 items-center">
              <div>
                <div className="size-11 rounded-full bg-white grid place-items-center text-[16px] font-medium">{s.n}</div>
                <h3 className="mt-6 headline text-[32px] sm:text-[44px] leading-[1.08] tracking-[-0.035em]">{s.t}</h3>
                <p className={`mt-5 max-w-[420px] ${SUB}`}>{s.d}</p>
              </div>
              <div>{s.v}</div>
            </div>
          ))}
        </div>
        <div className="mt-24 sm:mt-32"><Logos /></div>
      </section>

      {/* Agents */}
      <section id="agents" className="scroll-mt-6 pt-28 sm:pt-[180px] px-5">
        <div className="max-w-[1200px] mx-auto grid lg:grid-cols-2 gap-10 lg:gap-20 items-center">
          <div>
            <H2 center={false} soft="the same rules.">Give your AI tools</H2>
            <p className={`mt-6 max-w-[480px] ${SUB}`}>Most new content will be made by AI. Connect Claude, Cursor or any MCP client and it reads your guidebook, then checks its own work before it ships.</p>
            <div className="mt-9"><Btn href="/create">Start free</Btn></div>
          </div>
          <div className="rounded-[32px] bg-white p-7 sm:p-9 font-mono text-[13px] sm:text-[14px] leading-[1.7] text-[#404040]">
            <div className="text-[#a3a3a3]">{"// claude_desktop_config.json"}</div>
            <div>{"{ \"mcpServers\": { \"done\": {"}</div>
            <div className="pl-5">{"\"url\": \"https://<your-done>/api/mcp/<brand>\""}</div>
            <div>{"} } }"}</div>
            <div className="mt-6 text-[#a3a3a3]">{"// tools your agent gets"}</div>
            {[["get_brand_context", "strategy and matrix"], ["get_guidelines", "voice, logo, colour, type rules"], ["get_tokens", "palette and type as code"], ["get_assets", "logo, images, templates"], ["check_asset", "score, broken rule, fix"]].map(([a, b]) => (
              <div key={a}><span className="text-[#0a0a0a]">{a}</span> <span className="text-[#a3a3a3]">· {b}</span></div>
            ))}
          </div>
        </div>
      </section>

      {/* Quality */}
      <section id="quality" className="pt-28 sm:pt-[180px] px-5 scroll-mt-6">
        <H2 soft="Before you see it.">Every asset is checked.</H2>
        <p className={`mt-6 text-center max-w-[620px] mx-auto ${SUB}`}>Generated work fails in predictable ways: low contrast, muddy colours, logos that break when small, copy that sounds like every other AI. Done tests for each one and fixes what it can.</p>
        <div className="mt-14 sm:mt-20 max-w-[1200px] mx-auto grid lg:grid-cols-[1.1fr_1fr] gap-4">
          <dl className="lg:pr-10 divide-y divide-black/[.08] border-y border-black/[.08] self-center">
            {CHECKS.map(([t, d]) => (
              <div key={t} className="py-5 grid grid-cols-[120px_1fr] sm:grid-cols-[150px_1fr] gap-4">
                <dt className="text-[17px] font-medium">{t}</dt>
                <dd className="text-[16px] leading-[1.45] text-[#404040]">{d}</dd>
              </div>
            ))}
          </dl>
          <div className="rounded-[32px] bg-[#0a0a0a] text-white p-8 sm:p-10 flex flex-col">
            <div className="text-white/50 text-[15px]">Brand manager · LinkedIn post</div>
            <div className="mt-8 flex items-baseline gap-3"><span className="headline text-[96px] leading-none">72</span><span className="text-white/50 text-[20px]">/ 100</span></div>
            <div className="mt-8 space-y-4 text-[16px] leading-[1.45]">
              <div className="flex gap-3"><span className="text-[#ff8a7a]">✕</span><span>&ldquo;Unleash your potential&rdquo; is a generic AI phrase. <span className="text-white/50">Breaks Mores: taste is an advantage.</span></span></div>
              <div className="flex gap-3"><span className="text-[#ff8a7a]">✕</span><span>#7C3AED is not in the palette. <span className="text-white/50">Closest brand colour: Dawn.</span></span></div>
              <div className="flex gap-3"><span className="text-[#9be29b]">✓</span><span>Fonts, logo use, contrast, length</span></div>
            </div>
            <div className="mt-auto pt-10">
              <div className="text-white/50 text-[14px]">Suggested fix</div>
              <div className="mt-2 text-[20px] leading-[1.4]">&ldquo;Get paid on time. Plan the year with a clear head.&rdquo;</div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="pt-28 sm:pt-[180px] px-5 scroll-mt-6">
        <H2 soft="Pay when you pick a direction.">Start free.</H2>
        <p className={`mt-6 text-center max-w-[620px] mx-auto ${SUB}`}>Strategy and three directions cost nothing. Plans differ by how many assets you get and where your brand needs to show up.</p>
        <div className="mt-12 sm:mt-16 max-w-[1200px] mx-auto"><Pricing /></div>
        <p className="mt-6 text-center text-[14px] text-[#737373]">Need more? 1,000 extra generation credits for $25.</p>
      </section>

      {/* FAQ */}
      <section id="faq" className="pt-28 sm:pt-[180px] px-5 scroll-mt-6">
        <H2>Questions.</H2>
        <div className="mt-12 sm:mt-16 max-w-[820px] mx-auto space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group rounded-[24px] bg-white px-7 sm:px-8 [&_summary::-webkit-details-marker]:hidden">
              <summary className="py-6 cursor-pointer list-none flex justify-between items-center gap-6 text-[18px] sm:text-[20px] font-medium">
                {q}<span className="text-[#a3a3a3] text-[24px] transition group-open:rotate-45">+</span>
              </summary>
              <p className="pb-7 -mt-1 text-[16px] sm:text-[17px] leading-[1.5] text-[#404040] max-w-[680px]">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Close */}
      <section className="pt-28 sm:pt-[200px] pb-28 sm:pb-[200px] px-5 text-center">
        <H2 soft="Three directions in 12 minutes.">Start with one sentence.</H2>
        <p className={`mt-6 max-w-[560px] mx-auto ${SUB}`}>Tell Done what you make and who it&apos;s for. The strategy and three directions are free.</p>
        <div className="mt-9"><Btn href="/create">Start free</Btn></div>
      </section>

      <footer className="border-t border-black/10">
        <div className="px-5 sm:px-[33px] py-12 grid grid-cols-2 sm:grid-cols-4 gap-8 text-[15px]">
          <div className="col-span-2"><Wordmark /><p className="mt-2 text-[#737373]">Brand strategy and identity for founders.</p></div>
          <div className="space-y-2"><div className="text-[#737373]">Product</div><a href="#how" className="block">How it works</a><a href="#quality" className="block">Quality</a><a href="#pricing" className="block">Pricing</a></div>
          <div className="space-y-2"><div className="text-[#737373]">Start</div><Link href="/create" className="block">Create a brand</Link><Link href="/quick" className="block">Quick start</Link></div>
        </div>
      </footer>
    </main>
  );
}
