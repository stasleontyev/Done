import { z } from "zod";
import { BriefSchema } from "@/lib/brief";
import { hasLLM, narratives } from "@/lib/engine/llm";

export const maxDuration = 300;

const CLAUDE = process.env.NARRATIVE_MODEL || "anthropic/claude-opus-5.5";
const GPT = process.env.COMPARE_MODEL || "openai/gpt-5.5";
const GEMINI = process.env.GEMINI_TEXT_MODEL || "google/gemini-3.1-pro-preview";

/** Writes the three directions' copy for the same approved strategy with Claude, GPT and Gemini, side by side. */
export async function POST(req: Request) {
  const p = z.object({ brief: BriefSchema, models: z.array(z.string()).max(3).optional() }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.message }, { status: 400 });
  const b = p.data.brief;
  if (!hasLLM()) return Response.json({ error: "The live engine is off here." }, { status: 503 });
  if (!b.matrix || !b.axes) return Response.json({ error: "Approve the strategy first." }, { status: 400 });
  const models = p.data.models?.length ? p.data.models : [CLAUDE, GPT, GEMINI];
  const runs = await Promise.all(models.map(async (model) => {
    const t = Date.now();
    try { const ns = await narratives(b, b.axes!, model); return { model, ms: Date.now() - t, narratives: ns }; }
    catch (e) { return { model, ms: 0, narratives: [], error: e instanceof Error ? e.message.slice(0, 300) : String(e) }; }
  }));
  return Response.json({ runs });
}
