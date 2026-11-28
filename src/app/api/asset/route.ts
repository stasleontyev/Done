import { z } from "zod";
import { BriefSchema } from "@/lib/brief";
import { REGENERABLE, regenerateAsset } from "@/lib/engine/assets";

export const maxDuration = 120;

export async function POST(req: Request) {
  const p = z.object({ brief: BriefSchema, narrativeId: z.string(), section: z.enum(REGENERABLE), prompt: z.string().max(4000) }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.message }, { status: 400 });
  const n = p.data.brief.narratives.find((x) => x.id === p.data.narrativeId);
  if (!n) return Response.json({ error: "direction not found" }, { status: 404 });
  try {
    return Response.json(await regenerateAsset(p.data.section, p.data.brief, n, p.data.prompt));
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message.slice(0, 300) : String(e) }, { status: 500 });
  }
}
