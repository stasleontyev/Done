import { Bot, BookOpen, ShieldCheck } from "lucide-react";
import { LinkButton, Wordmark } from "@/components/ui";
import { Snapshots } from "@/components/brand/Snapshots";
import { GoogleFonts } from "@/components/ui";
import { mockNarratives } from "@/lib/mock";

const FEATURES = [
  { t: "Agentic onboarding", d: "One sentence, a website or a folder. The engine researches, meets your customers and writes the commitment matrix in the background.", i: Bot },
  { t: "A living guidebook", d: "Voice, logo, color, type, imagery. Every rule says why, in the language of your commitment.", i: BookOpen },
  { t: "Brand manager", d: "Paste anything. Get a verdict, the broken rule, the matrix cell behind it, and a fixed version.", i: ShieldCheck },
];

const demo = mockNarratives("Northwind")[0];

export default function HomeV2() {
  return (
    <main className="flex-1 bg-canvas min-h-screen app-ui overflow-x-hidden">
      <GoogleFonts families={[demo.fonts.display, demo.fonts.text]} />
      <header className="mx-auto max-w-[1200px] px-5 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
        <Wordmark />
        <LinkButton href="/create">Get started</LinkButton>
      </header>

      <section className="mx-auto max-w-[1200px] px-5 sm:px-6 pt-14 sm:pt-24 pb-16 sm:pb-20 text-center">
        <div className="text-[13px] text-muted">Brand as software</div>
        <h1 className="headline text-[48px] sm:text-[96px] mt-4">
          Brand is a<br /><span className="soft">commitment.</span>
        </h1>
        <p className="mt-6 sm:mt-8 text-[17px] sm:text-[19px] leading-relaxed text-muted max-w-[600px] mx-auto">
          Done turns your company into a brand your team and your agents can actually use. Strategy first, assets second, rules everywhere.
        </p>
        <div className="mt-8 sm:mt-10">
          <LinkButton href="/create" size="lg" className="shadow-lift">Get started</LinkButton>
        </div>
      </section>

      <section className="mx-auto max-w-[1000px] px-5 sm:px-6 pb-20 sm:pb-28">
        <div className="rounded-[28px] sm:rounded-card bg-white shadow-soft p-3 sm:p-4">
          <Snapshots n={demo} name="Northwind" />
        </div>
        <p className="mt-4 text-center text-[13px] text-muted">One of three directions Done drafts from a single sentence.</p>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 sm:px-6 grid md:grid-cols-3 gap-3 sm:gap-4 pb-20 sm:pb-28">
        {FEATURES.map((f) => (
          <div key={f.t} className="rounded-[28px] sm:rounded-card bg-white shadow-soft p-7 sm:p-10 min-h-[240px] sm:min-h-[300px] flex flex-col">
            <f.i size={22} strokeWidth={1.6} />
            <h3 className="headline text-[26px] sm:text-[30px] mt-auto pt-10">{f.t}</h3>
            <p className="mt-3 text-muted leading-relaxed">{f.d}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-[1200px] px-5 sm:px-6 pb-20 sm:pb-28">
        <div className="rounded-[28px] sm:rounded-card bg-ink text-white p-8 sm:p-12 md:p-16">
          <div className="text-white/50 text-[13px]">For agents</div>
          <h2 className="headline text-[36px] md:text-[64px] mt-4">Your brand, <span className="text-white/45">over MCP.</span></h2>
          <p className="mt-4 text-white/60 max-w-[560px] leading-relaxed">Claude, Cursor or any agent reads your guidelines, pulls tokens and checks its own work before it ships.</p>
          <pre className="mt-8 text-[13px] sm:text-[14px] text-white/75 overflow-x-auto whitespace-pre-wrap sm:whitespace-pre">{`get_brand_context()  get_guidelines("voice")  get_tokens("css")  check_asset(...)`}</pre>
        </div>
      </section>

      <footer className="mx-auto max-w-[1200px] px-5 sm:px-6 py-10 text-muted text-[14px] flex flex-col sm:flex-row gap-2 justify-between">
        <span>Done. Brand as software.</span>
        <span>Qontext hackathon 2026</span>
      </footer>
    </main>
  );
}
