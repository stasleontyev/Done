import { generateObject } from "ai";
import { GEMINI_RETRIES, gemini, geminiDirect } from "@/lib/engine/gemini";
import { z } from "zod";
import { canonText } from "@/lib/engine/canon";
import { BriefSchema } from "@/lib/brief";
import { hasLLM } from "@/lib/engine/llm";
import { checkDirection } from "@/lib/validate";

export const maxDuration = 120;

// Judge for what code can't measure: voice, cliché, fit with the strategy, and the atmosphere photo (vision).
// Gemini (hackathon partner) by default; colours and contrast are never left to the model.
const JUDGE = process.env.JUDGE_MODEL || "google/gemini-3.1-pro-preview";

const Out = z.object({
  checks: z.array(z.object({
    id: z.string(),
    area: z.enum(["Voice", "Strategy", "Logo", "Imagery", "Design"]),
    level: z.enum(["pass", "tip", "warn", "critical", "blocker"]),
    msg: z.string().describe("One sentence, specific, quoting the exact words or element"),
    fix: z.string().optional().describe("A concrete rewrite or change"),
  })).min(4).max(10),
});

const RUBRIC = `You are a senior brand director reviewing one brand direction before a client sees it. Be strict and specific.
Score each item; use "pass" only when it truly holds. Use "critical" for things a client would reject.
1. Voice (stop-slop rubric): directness, rhythm, trust, authenticity, density. Flag machine-sounding lines, empty adjectives, clichés of the category. Quote them and rewrite.
2. Voice fit: do tagline, big idea and story actually sound like "How we sound"?
3. Strategy: does the direction grow from the matrix (purpose, onlyness, values) or could it belong to any company in the category?
4. Distinctness: is the idea, metaphor and mark idea ownable, or a category cliché (e.g. rockets for startups, leaves for eco)?
5. Imagery (only if an image is attached): any text, letters, watermark, logos, distorted hands or faces, AI artefacts? Does it carry the direction's mood and palette?
6. Design canon: does the palette, type and logo idea follow the canon below and the principles the direction claims? Name the principle id it breaks.
Keep ids short (judge-voice, judge-fit, judge-strategy, judge-cliche, judge-image, judge-canon).

${canonText(["general", "logo", "type", "colour"])}`;

export async function POST(req: Request) {
  const p = z.object({ brief: BriefSchema, narrativeId: z.string() }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.message }, { status: 400 });
  const b = p.data.brief;
  const n = b.narratives.find((x) => x.id === p.data.narrativeId);
  if (!n) return Response.json({ error: "direction not found" }, { status: 404 });
  if (!hasLLM()) return Response.json({ error: "The judge needs the live engine. It works on the deployed app." }, { status: 503 });
  const code = checkDirection(b, n);
  const text = `${RUBRIC}

Brand: ${b.name}. ${b.input.describe}
Matrix: ${JSON.stringify(b.matrix)}
Direction "${n.title}"
Tagline: ${n.tagline}
Big idea: ${n.bigIdea}
Story: ${n.story}
Emotion: ${n.emotion}. Values: ${n.values.join(", ")}. Keywords: ${(n.keywords ?? []).join(", ")}
How we sound: ${n.howWeSpeak}
How we look: ${n.howWeLook}
How we act: ${n.howWeAct}
Mark idea: ${n.markIdea ?? "-"} (logo type: ${n.archetype ?? "-"})
Design philosophy: ${n.philosophy ?? "-"}. Claimed principles: ${(n.principles ?? []).map((x) => `${x.id} (${x.how})`).join("; ") || "-"}
Palette: ${n.palette.map((x) => `${x.name} ${x.hex} ${x.role}`).join(", ")}. Fonts: ${n.fonts.display} / ${n.fonts.text}
Already measured by code (don't repeat): ${code.checks.map((c) => `${c.level}: ${c.msg}`).join(" | ")}`;
  const photo = n.photo?.startsWith("https://") ? n.photo : undefined;
  const messages = [{ role: "user" as const, content: [...(photo ? [{ type: "image" as const, image: new URL(photo) }] : []), { type: "text" as const, text }] }];
  try {
    // Gemini directly (AI Studio key) when set, else the gateway; if the direct call fails, one more try via the gateway.
    const run = (model: Parameters<typeof generateObject>[0]["model"]) => generateObject({ model, schema: Out, messages, maxRetries: GEMINI_RETRIES });
    const via = geminiDirect() ? "ai studio" : "gateway";
    const { object } = await run(gemini(JUDGE)).catch((e) => { if (!geminiDirect()) throw e; return run(JUDGE); });
    return Response.json({ checks: object.checks, model: `${JUDGE} (${via})` });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message.slice(0, 300) : String(e), model: JUDGE }, { status: 500 });
  }
}
