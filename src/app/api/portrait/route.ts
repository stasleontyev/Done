import { makeImage } from "@/lib/engine/media";
import type { Persona } from "@/lib/brief";
import { hasLLM } from "@/lib/engine/llm";

export const maxDuration = 120;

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
    const m = await makeImage(prompt, `portraits/${id ?? "p"}-${Date.now()}`);
    return Response.json(m);
  } catch (e) {
    return Response.json({ url: null, error: e instanceof Error ? e.message.slice(0, 200) : String(e) });
  }
}
