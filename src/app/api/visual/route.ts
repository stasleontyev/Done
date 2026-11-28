import { generateImage, gateway } from "ai";
import { put } from "@vercel/blob";
import type { Brief } from "@/lib/brief";
import { hasLLM } from "@/lib/engine/llm";

const IMAGE_MODEL = process.env.IMAGE_MODEL || "bfl/flux-2-pro";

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
    const { image } = await generateImage({ model: gateway.imageModel(IMAGE_MODEL), prompt, aspectRatio: "1:1" });
    const type = image.mediaType || "image/png";
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      try {
        const b = await put(`visuals/${brief.id}-${n.id}-${Date.now()}.${type.split("/")[1] ?? "png"}`, Buffer.from(image.uint8Array), { access: "public", contentType: type, addRandomSuffix: false });
        return Response.json({ url: b.url });
      } catch { /* private store: fall back to data URL */ }
    }
    return Response.json({ url: `data:${type};base64,${image.base64}` });
  } catch (e) {
    return Response.json({ url: null, error: e instanceof Error ? e.message.slice(0, 300) : String(e) });
  }
}
