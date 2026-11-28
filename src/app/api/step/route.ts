import { z } from "zod";
import { BriefSchema } from "@/lib/brief";
import { runStep, STEP_KINDS } from "@/lib/engine/steps";

export const maxDuration = 120;

export async function POST(req: Request) {
  const p = z.object({ brief: BriefSchema, kind: z.enum(STEP_KINDS), regenerate: z.boolean().optional(), seed: z.string().max(400).optional() }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.message }, { status: 400 });
  try {
    return Response.json(await runStep(p.data.kind, p.data.brief, p.data.regenerate, p.data.seed));
  } catch (e) {
    console.error("step", p.data.kind, e);
    return Response.json({ error: `generation failed: ${e instanceof Error ? e.message.slice(0, 200) : ""}` }, { status: 500 });
  }
}
