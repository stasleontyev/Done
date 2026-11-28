import { LinkButton, Wordmark } from "@/components/ui";

const FEATURES = [
  { t: "Agentic onboarding", d: "One sentence, a website or a folder. The engine researches, meets your customers and writes the commitment matrix in the background.", c: "bg-lime" },
  { t: "A living guidebook", d: "Voice, logo, color, type, imagery. Every rule says why, in the language of your commitment.", c: "bg-sky" },
  { t: "Brand manager", d: "Paste anything. Get a verdict, the broken rule, the matrix cell behind it, and a fixed version.", c: "bg-violet" },
];

export default function HomeV1() {
  return (
    <main className="flex-1">
      <header className="mx-auto max-w-[1200px] px-6 h-20 flex items-center justify-between">
        <Wordmark />
        <LinkButton href="/create">Get started</LinkButton>
      </header>

      <section className="mx-auto max-w-[1200px] px-6 pt-20 pb-28 text-center">
        <h1 className="display text-[64px] sm:text-[112px]">
          Brand is a<br />commitment.
        </h1>
        <p className="mt-8 text-[20px] text-muted max-w-[620px] mx-auto">
          Done turns your company into a brand your team and your agents can actually use. Strategy first, assets second, rules everywhere.
        </p>
        <div className="mt-10">
          <LinkButton href="/create" size="lg">Get started</LinkButton>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-6 grid md:grid-cols-3 gap-4 pb-28">
        {FEATURES.map((f) => (
          <div key={f.t} className="rounded-card bg-surface p-10 min-h-[320px] flex flex-col">
            <span className={`size-10 rounded-full ${f.c}`} />
            <h3 className="display text-[32px] mt-auto">{f.t}</h3>
            <p className="mt-3 text-muted">{f.d}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-[1200px] px-6 pb-28">
        <div className="rounded-card bg-ink text-white p-12 md:p-16">
          <div className="text-white/50 text-[13px] uppercase tracking-[0.08em]">For agents</div>
          <h2 className="display text-[44px] md:text-[64px] mt-4">Your brand, over MCP.</h2>
          <p className="mt-4 text-white/60 max-w-[560px]">Claude, Cursor or any agent reads your guidelines, pulls tokens and checks its own work before it ships.</p>
          <pre className="mt-8 text-[14px] text-lime overflow-x-auto">{`get_brand_context()  get_guidelines("voice")  get_tokens("css")  check_asset(...)`}</pre>
        </div>
      </section>

      <footer className="mx-auto max-w-[1200px] px-6 py-10 text-muted text-[14px] flex justify-between">
        <span>Done. Brand as software.</span>
        <span>Qontext hackathon 2026</span>
      </footer>
    </main>
  );
}
