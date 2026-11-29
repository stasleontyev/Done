import { z } from "zod";
import { BriefSchema } from "@/lib/brief";
import { hasLLM } from "@/lib/engine/llm";
import { makeMockups, madeFrom } from "@/lib/engine/visual";

export const maxDuration = 300;

/** Per direction, called from the directions page so each image job gets its own time budget. */
export async function POST(req: Request) {
  const p = z.object({ brief: BriefSchema, narrativeId: z.string() }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.message }, { status: 400 });
  const n = p.data.brief.narratives.find((x) => x.id === p.data.narrativeId);
  if (!n) return Response.json({ error: "direction not found" }, { status: 404 });
  if (!hasLLM()) return Response.json({ error: "The live engine is not available here." }, { status: 503 });
  try {
    return Response.json({ ...(await makeMockups(p.data.brief, n)), madeFrom: madeFrom(p.data.brief, n) });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message.slice(0, 400) : String(e) }, { status: 500 });
  }
}
