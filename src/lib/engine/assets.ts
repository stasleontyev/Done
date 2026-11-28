import { generateImage, generateObject, gateway } from "ai";
import { put } from "@vercel/blob";
import { z } from "zod";
import type { Brief, Narrative } from "../brief";
import { FONT_CATALOG, hasLLM, sanitizeSvg } from "./llm";

const MODEL = process.env.ENGINE_MODEL || "anthropic/claude-sonnet-5.5";
const IMAGE_MODEL = process.env.IMAGE_MODEL || "bfl/flux-2-pro";

import { REGENERABLE, type Regenerable } from "../assetText";
export { REGENERABLE };

const ctx = (b: Brief, n: Narrative) => `Brand: ${b.name}. What they do: ${b.input.describe}
Matrix: ${JSON.stringify(b.matrix)}
Direction: ${n.title}. ${n.bigIdea} Emotion: ${n.emotion}. Values: ${n.values.join(", ")}.`;

const SYSTEM = "You are the design and strategy engine of Done. Follow the user's instruction exactly, stay specific to this brand, plain English, no clichés.";

export type AssetPatch = { narrative?: Partial<Narrative>; matrix?: Partial<NonNullable<Brief["matrix"]>>; rules?: Brief["rules"] };

export async function regenerateAsset(section: Regenerable, b: Brief, n: Narrative, prompt: string): Promise<AssetPatch> {
  if (!hasLLM()) return {};
  const ask = async <T extends z.ZodTypeAny>(schema: T) =>
    (await generateObject({ model: MODEL, schema, system: SYSTEM, prompt: `${ctx(b, n)}\n\nInstruction:\n${prompt}` })).object as z.infer<T>;
  switch (section) {
    case "Overview": return { narrative: await ask(z.object({ bigIdea: z.string(), tagline: z.string(), story: z.string() })) };
    case "Purpose": return { matrix: await ask(z.object({ purpose: z.string(), onlyness: z.string() })) };
    case "Voice & Tone": {
      const r = await ask(z.object({ howWeSpeak: z.string(), pairs: z.array(z.object({ ok: z.string(), bad: z.string() })).min(2).max(4), banned: z.array(z.string()).min(4).max(12) }));
      const keep = b.rules.filter((x) => x.section !== "Voice & Tone");
      return {
        narrative: { howWeSpeak: r.howWeSpeak },
        rules: [
          ...keep,
          { id: "voice-plain", section: "Voice & Tone", kind: "judgment" as const, scope: "text" as const, text: r.howWeSpeak, ok: r.pairs[0]?.ok, bad: r.pairs[0]?.bad, matrixCell: "values" as const },
          ...r.pairs.slice(1).map((p, i) => ({ id: `voice-pair-${i + 2}`, section: "Voice & Tone", kind: "judgment" as const, scope: "text" as const, text: "Say it like this, not like that.", ok: p.ok, bad: p.bad, matrixCell: "values" as const })),
          { id: "voice-banned", section: "Voice & Tone", kind: "exact" as const, scope: "text" as const, text: `Never use: ${r.banned.join(", ")}.`, matrixCell: "mores" as const },
        ],
      };
    }
    case "Logo": {
      const r = await ask(z.object({ svg: z.string().describe('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"> with shapes only'), idea: z.string() }));
      return { narrative: { markSvg: sanitizeSvg(r.svg), markIdea: r.idea } };
    }
    case "Color": {
      const r = await ask(z.object({ palette: z.array(z.object({ name: z.string(), hex: z.string(), role: z.enum(["accent", "background", "surface", "text"]) })).length(4) }));
      return { narrative: { palette: r.palette } };
    }
    case "Typography": {
      const r = await ask(z.object({ display: z.enum(FONT_CATALOG as [string, ...string[]]), text: z.enum(FONT_CATALOG as [string, ...string[]]) }));
      return { narrative: { fonts: r } };
    }
    case "Imagery": {
      const { image } = await generateImage({ model: gateway.imageModel(IMAGE_MODEL), prompt, aspectRatio: "1:1" });
      const type = image.mediaType || "image/png";
      let url = `data:${type};base64,${image.base64}`;
      if (process.env.BLOB_READ_WRITE_TOKEN) {
        try { url = (await put(`visuals/${b.id}-${n.id}-${Date.now()}.${type.split("/")[1] ?? "png"}`, Buffer.from(image.uint8Array), { access: "public", contentType: type, addRandomSuffix: false })).url; } catch { /* keep data url */ }
      }
      return { narrative: { photo: url } };
    }
  }
}
