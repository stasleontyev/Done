// In-browser stand-ins for the API routes, on the same stub logic the server uses without keys.
import type { Brief } from "@/lib/brief";
import { runEngine } from "@/lib/engine/run";
import { exactChecks, fixExact, type CheckResult } from "@/lib/check";
import { mockRules } from "@/lib/mock";
import { runStep } from "@/lib/engine/steps";

const check = (b: Brief, content: string): CheckResult => {
  const v = exactChecks(b, content);
  return { score: Math.max(0, 100 - v.length * 20), violations: v, fixed: v.length ? fixExact(b, content) : undefined, needsHuman: false, summary: v.length ? `${v.length} issue(s) found.` : "Sounds like us." };
};
const json = (x: unknown) => new Response(JSON.stringify(x), { headers: { "content-type": "application/json" } });

const realFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.pathname : input.url;
  if (!url.startsWith("/api/")) return realFetch(input, init);
  const body = init?.body ? JSON.parse(String(init.body)) : null;
  if (url.startsWith("/api/engine")) {
    const phase = (new URL(url, "http://x").searchParams.get("phase") ?? "all") as "strategy" | "directions" | "all";
    const enc = new TextEncoder();
    return new Response(new ReadableStream({
      async start(c) { for await (const ev of runEngine(body, phase)) c.enqueue(enc.encode(JSON.stringify(ev) + "\n")); c.close(); },
    }));
  }
  if (url === "/api/step") { await new Promise((r) => setTimeout(r, 900)); return json(await runStep(body.kind, body.brief, body.regenerate, body.seed)); }
  if (url === "/api/check-repo") return json({ ...check(body.brief, "Unleash the power of our revolutionary bakery. color: #FF3B30"), files: ["README.md", "app/globals.css", "app/page.tsx"] });
  if (url === "/api/check") return json(check(body.brief, body.content));
  if (url === "/api/style-refs") {
    await new Promise((r) => setTimeout(r, 900));
    const cols = ["#d9d4cc", "#1b1b1b", "#c8553d", "#e9e4da", "#2f4b3a", "#f2c14e", "#8fa3b8", "#efe9e1", "#3c2f2f", "#b7c4a4", "#f4f1ec", "#5b6cff"];
    const words = ["Grid", "Paper", "Serif", "Light", "Ceramic", "Poster", "Mono", "Stone", "Linen", "Signal", "Quiet", "Field"];
    const refs = cols.map((c, i) => {
      const h = [400, 520, 340, 460][i % 4];
      const fg = ["#1b1b1b", "#3c2f2f", "#2f4b3a", "#e9e4da"].includes(c) ? "#f4f1ec" : "#1b1b1b";
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='${h}'><rect width='400' height='${h}' fill='${c}'/><text x='28' y='${h - 32}' font-family='Georgia' font-size='44' fill='${fg}'>${words[i]}</text></svg>`;
      return { url: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`, title: words[i], source: "preview" };
    });
    return json({ refs });
  }
  if (url === "/api/asset") { await new Promise((r) => setTimeout(r, 800)); return json({}); }
  if (url === "/api/catalog") {
    await new Promise((r) => setTimeout(r, 900));
    return json({ md: `## Mission\n\n**${body.brief.name} helps freelancers get paid on time and plan the year with a clear head.**\n\n- **Who:** people who run a one-person company\n- **What:** one calm screen for invoices, taxes and plans\n- **Why:** money worries take the room that good work needs\n\n_Preview text. The live app writes this from your strategy._`, model: "preview", at: new Date().toISOString() });
  }
  if (url === "/api/mark") { await new Promise((r) => setTimeout(r, 1500)); return json({ candidates: [], madeFrom: ["3 liked logos", "Values: Clarity, Warmth, Honesty", "Mood: calm"] }); }
  if (url === "/api/mockups") { await new Promise((r) => setTimeout(r, 1500)); return json({ mockups: [], madeFrom: ["3 liked logos", "Values: Clarity, Warmth, Honesty", "Mood: calm"] }); }
  if (url === "/api/portrait") return json({ url: null });
  if (url === "/api/visual") { await new Promise((r) => setTimeout(r, 1200)); return json({ url: null }); }
  if (url === "/api/rules") return json({ rules: mockRules(body.brief.narratives.find((n: { id: string }) => n.id === body.narrativeId)) });
  if (url === "/api/tools/post") {
    const draft = `🚀 Excited to announce: ${body.topic}! Our revolutionary, game-changing platform will unleash synergies for teams everywhere. Don't miss out! #innovation #growth\n\nCard background: #FF3B30`;
    return json({ draft, check: check(body.brief, draft) });
  }
  if (url.startsWith("/api/brands/")) return init?.method === "PUT" ? json({ ok: true }) : json({ error: "preview" });
  return json({ error: "not in preview" });
};
