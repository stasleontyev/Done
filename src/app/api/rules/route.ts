import { z } from "zod";
import { BriefSchema } from "@/lib/brief";
import { rulesFor } from "@/lib/engine/run";

export const maxDuration = 120;

export async function POST(req: Request) {
  const p = z.object({ brief: BriefSchema, narrativeId: z.string() }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.message }, { status: 400 });
  return Response.json({ rules: await rulesFor(p.data.brief, p.data.narrativeId) });
}
