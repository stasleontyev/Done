import { makeImage } from "@/lib/engine/media";
import type { Brief } from "@/lib/brief";
import { hasLLM } from "@/lib/engine/llm";

export const maxDuration = 120;

/** Atmosphere photo for a narrative's moodboard. Returns a Blob URL when storage is on, otherwise a data URL. */
export async function POST(req: Request) {
  const { brief, narrativeId } = (await req.json()) as { brief: Brief; narrativeId: string };
  const n = brief.narratives.find((x) => x.id === narrativeId);
  if (!n || !hasLLM()) return Response.json({ url: null });
  const colors = n.palette.map((p) => p.name).join(", ");
  const prompt = [
    `Editorial brand photograph for "${brief.name}": ${brief.input.describe}.`,
    `Mood: ${n.emotion}. Visual direction: ${n.howWeLook}.`,
    `Colour grade leaning on ${colors}. Natural light, real place or object, shallow depth of field, quiet composition with negative space.`,
    `No text, no logos, no letters, no watermark.`,
  ].join(" ");
  try {
    const m = await makeImage(prompt, `visuals/${brief.id}-${n.id}-${Date.now()}`);
    return Response.json(m);
  } catch (e) {
    return Response.json({ url: null, error: e instanceof Error ? e.message.slice(0, 300) : String(e) });
  }
}
