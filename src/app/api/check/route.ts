import { BriefSchema } from "@/lib/brief";
import { exactChecks, fixExact, type CheckResult } from "@/lib/check";
import { z } from "zod";

const Body = z.object({ brief: BriefSchema, content: z.string(), channel: z.string().optional() });

export async function POST(req: Request) {
  const p = Body.safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.message }, { status: 400 });
  const { brief, content } = p.data;
  const violations = exactChecks(brief, content);
  // TODO: LLM + vision judgment against narrative rules and the 6 matrix cells.
  const result: CheckResult = {
    score: Math.max(0, 100 - violations.length * 20),
    violations,
    fixed: violations.length ? fixExact(brief, content) : undefined,
    needsHuman: false,
    summary: violations.length ? `${violations.length} issue(s) found.` : "Sounds like us.",
  };
  return Response.json(result);
}
