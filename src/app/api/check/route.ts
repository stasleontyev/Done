import { z } from "zod";
import { BriefSchema } from "@/lib/brief";
import { checkContent } from "@/lib/manager";

export const maxDuration = 120;
const Body = z.object({
  brief: BriefSchema,
  content: z.string(),
  channel: z.string().optional(),
  files: z.array(z.object({ name: z.string(), mediaType: z.string(), data: z.string() })).max(6).optional(),
});

export async function POST(req: Request) {
  const p = Body.safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.message }, { status: 400 });
  return Response.json(await checkContent(p.data.brief, p.data.content, p.data.channel, p.data.files));
}
