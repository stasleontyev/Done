import { fetchRefs, imageFrom, makeImage, storeFile } from "@/lib/engine/media";
import { PHOTO_CRAFT } from "@/lib/engine/craft";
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
    `Subject: a real place, object or moment from this brand's world (${(n.keywords ?? []).slice(0, 5).join(", ")}). Colour grade leaning on ${colors}. Quiet composition with negative space.`,
    PHOTO_CRAFT,
    `No text, no logos, no letters, no watermark.`,
  ].join("\n");
  try {
    // Photo-style likes from onboarding steer light, grade and subject; without them the prompt alone decides.
    const liked = await fetchRefs((brief.input.styleRefs ?? []).filter((r) => r.kind === "photo").map((r) => r.url), 3);
    if (liked.length) {
      const img = await imageFrom(`${prompt}\nThe attached photographs are the founder's chosen photo style: match their light, colour grade, framing and realism; never copy their subjects.`, liked, "4:3");
      return Response.json({ url: await storeFile(`visuals/${brief.id}-${n.id}-${Date.now()}`, img.bytes, img.type), model: img.model });
    }
    const m = await makeImage(prompt, `visuals/${brief.id}-${n.id}-${Date.now()}`);
    return Response.json(m);
  } catch (e) {
    return Response.json({ url: null, error: e instanceof Error ? e.message.slice(0, 300) : String(e) });
  }
}
