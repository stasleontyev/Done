import { generateObject } from "ai";
import { z } from "zod";
import { BriefSchema } from "@/lib/brief";
import { hasLLM } from "@/lib/engine/llm";
import { checkContent } from "@/lib/manager";

export const maxDuration = 120;
const MODEL = process.env.ENGINE_MODEL || "anthropic/claude-sonnet-5.5";

/**
 * Demo case "brand in action": a generic agent drafts a LinkedIn post and a card color without brand context,
 * then the brand manager catches what drifted and returns the fixed, on-brand version.
 */
export async function POST(req: Request) {
  const p = z.object({ brief: BriefSchema, topic: z.string() }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.message }, { status: 400 });
  const { brief, topic } = p.data;

  let draft = `🚀 Excited to announce: ${topic}! Our revolutionary, game-changing platform will unleash synergies for teams everywhere. Don't miss out! #innovation #growth\n\nCard background: #FF3B30`;
  if (hasLLM()) {
    const { object } = await generateObject({
      model: MODEL,
      schema: z.object({ post: z.string(), cardColor: z.string().describe("hex") }),
      system: "You are a generic social media agent with no brand guidelines. Write the kind of upbeat LinkedIn post most AI tools write: emojis, hype words, hashtags. Pick a bold card background color.",
      prompt: `Company: ${brief.name}. ${brief.input.describe}\nWrite a LinkedIn post about: ${topic}`,
    });
    draft = `${object.post}\n\nCard background: ${object.cardColor}`;
  }
  const check = await checkContent(brief, draft, "linkedin");
  return Response.json({ draft, check });
}
