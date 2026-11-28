import { generateImage, gateway } from "ai";
import { put } from "@vercel/blob";
import type { Persona } from "@/lib/brief";
import { hasLLM } from "@/lib/engine/llm";

const IMAGE_MODEL = process.env.IMAGE_MODEL || "bfl/flux-2-pro";

/** Editorial portrait for a persona card. Blob URL when storage is on, otherwise a data URL; null without a model. */
export async function POST(req: Request) {
  const { persona, id } = (await req.json()) as { persona: Persona; id?: string };
  if (!hasLLM()) return Response.json({ url: null });
  const prompt = [
    `Candid editorial portrait photograph of ${persona.person ?? "a person"}, ${persona.age ? `${persona.age} years old, ` : ""}${persona.occupation ?? persona.who}${persona.location ? `, in ${persona.location}` : ""}.`,
    `Natural window light, soft neutral background, shoulders up, looking slightly off camera, real skin texture, 50mm lens, calm and confident.`,
    `No text, no logos, no watermark.`,
  ].join(" ");
  try {
    const { image } = await generateImage({ model: gateway.imageModel(IMAGE_MODEL), prompt, aspectRatio: "1:1" });
    const type = image.mediaType || "image/png";
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      try {
        const b = await put(`portraits/${id ?? "p"}-${Date.now()}.${type.split("/")[1] ?? "png"}`, Buffer.from(image.uint8Array), { access: "public", contentType: type, addRandomSuffix: false });
        return Response.json({ url: b.url });
      } catch { /* fall through */ }
    }
    return Response.json({ url: `data:${type};base64,${image.base64}` });
  } catch (e) {
    return Response.json({ url: null, error: e instanceof Error ? e.message.slice(0, 200) : String(e) });
  }
}
