"use client";
import { useParams, useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Wordmark, cx } from "@/components/ui";
import { useBrief } from "@/lib/useBrief";
import { CATALOG, PLANS, type Plan } from "@/lib/tiers";

const ITEMS: Record<Plan, string[]> = {
  basic: ["Brand platform: mission, vision, values, promise, positioning, messaging", "Voice, tagline and pitch", "Logo, colour, type, photo style", "Social, presentation and email templates", "MCP for your AI tools", "40 generations a month, 1 seat"],
  extended: ["Everything in Basic", "Manifesto, archetype, vocabulary, writing rules", "Illustrations, press kit, co-branding", "10 mockups and print layouts", "Brand manager: 100 checks a month", "150 generations a month, 3 seats"],
  full: ["Everything in Extended", "Sound logo, UI sounds, brand voice", "Jingle and background music", "Video intro, promo and motion", "300 generations and checks a month", "10 seats"],
};
const count = (p: Plan) => CATALOG.filter((i) => i.tier !== "soon" && PLANS.findIndex((x) => x.id === i.tier) <= PLANS.findIndex((x) => x.id === p)).length;

export default function Paywall() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { brief, update } = useBrief(id);
  const cur = brief?.plan;
  const pick = (p: Plan) => { update((b) => ({ ...b, plan: p })); router.push(`/b/${id}/app`); };
  return (
    <main className="flex-1 pb-20 bg-canvas min-h-screen app-ui">
      <header className="mx-auto max-w-[1100px] px-6 h-20 flex items-center"><Wordmark /></header>
      <div className="mx-auto max-w-[1100px] px-6 text-center">
        <h1 className="headline text-[48px] sm:text-[56px] mt-6">Choose a plan. <span className="soft">Change it any time.</span></h1>
        <p className="text-muted mt-3 text-[17px]">Plans differ by how many assets you get and where your brand needs to show up.</p>
        <div className="mt-12 grid md:grid-cols-3 gap-4 text-left">
          {PLANS.map((t) => {
            const hot = t.id === "extended";
            return (
              <div key={t.id} className={cx("relative rounded-card p-8 flex flex-col", hot ? "bg-ink text-white" : "bg-white shadow-soft")}>
                <div className="flex justify-between items-center"><span className="text-[20px] font-medium">{t.name}</span>{cur === t.id && <span className={cx("h-7 px-3 leading-7 rounded-pill text-[12px]", hot ? "bg-white/15" : "bg-surface")}>Current</span>}</div>
                <div className="headline text-[56px] mt-6">${t.price}<span className="text-[17px] opacity-50 font-normal tracking-normal"> / month</span></div>
                <div className={cx("text-[14px]", hot ? "text-white/60" : "text-muted")}>{count(t.id)} assets</div>
                <ul className={cx("mt-6 space-y-2.5 text-[15px] flex-1", hot ? "text-white/85" : "")}>
                  {ITEMS[t.id].map((i) => <li key={i} className="flex gap-2"><Check size={18} className="shrink-0 opacity-50" />{i}</li>)}
                </ul>
                <button onClick={() => pick(t.id)} className={cx("mt-8 h-[54px] rounded-pill text-[16px] font-medium cursor-pointer", hot ? "bg-white text-ink" : "bg-ink text-white")}>{cur === t.id ? "Keep " + t.name : "Choose " + t.name}</button>
              </div>
            );
          })}
        </div>
        <p className="mt-6 text-muted text-[14px]">Hackathon build: payment is skipped, the plan switches right away.</p>
      </div>
    </main>
  );
}
