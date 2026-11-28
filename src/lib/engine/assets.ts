import { generateObject } from "ai";
import { makeBrandVoice, makeImage, makeSound } from "./media";
import { z } from "zod";
import type { Brief, Narrative } from "../brief";
import { FONT_CATALOG, hasLLM, sanitizeSvg } from "./llm";

const MODEL = process.env.ENGINE_MODEL || "anthropic/claude-sonnet-5.5";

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
      const m = await makeImage(prompt, `visuals/${b.id}-${n.id}-${Date.now()}`);
      return { narrative: { photo: m.url } };
    }
    case "Sound & Voice": {
      const sounds = await makeBrandSounds(b, n, prompt);
      if (!sounds.length) throw new Error("No sound came back from the model");
      return { narrative: { sounds } };
    }
  }
}

/** Sound logo (three music variants) plus three UI sounds in the same character. Failures are skipped, not fatal. */
export async function makeBrandSounds(b: Brief, n: Narrative, prompt: string): Promise<NonNullable<Narrative["sounds"]>> {
  const stamp = Date.now();
  const takes = ["the most minimal take", "a warmer take", "a bolder take"];
  const ui = [
    ["Tap", "a soft single tap for a button press, 0.3 seconds", 0.5],
    ["Success", "a short rising two-note confirmation chime", 1],
    ["Notify", "a gentle notification ping, friendly, not urgent", 1],
  ] as const;
  const voiceText = `${n.tagline} ${n.bigIdea}`;
  const voiceDesc = `Brand voice for ${b.name}. ${n.howWeSpeak} Feeling: ${n.emotion}. Warm, natural, unhurried narrator, not an advert.`;
  const jobs = [
    makeBrandVoice(voiceDesc, voiceText, `sounds/${b.id}-${n.id}-voice-${stamp}`)
      .then((m) => ({ id: "voice", kind: "voice" as const, name: "Brand voice", url: m.url, prompt: `${voiceDesc}\nReads: ${voiceText}`, model: m.model })),
    ...takes.map((v, i) => makeSound(`${prompt} This is ${v}.`, `sounds/${b.id}-${n.id}-logo${i + 1}-${stamp}`, "music", 4)
      .then((m) => ({ id: `logo-${i + 1}`, kind: "logo" as const, name: `Sound logo ${i + 1}`, url: m.url, prompt: `${prompt} This is ${v}.`, model: m.model }))),
    ...ui.map(([name, what, sec]) => {
      const p = `UI sound for ${b.name}: ${what}. Character: ${n.emotion}, ${n.values.slice(0, 3).join(", ")}. Clean, modern, no reverb tail, no voice.`;
      return makeSound(p, `sounds/${b.id}-${n.id}-${name.toLowerCase()}-${stamp}`, "sfx", sec)
        .then((m) => ({ id: `ui-${name.toLowerCase()}`, kind: "ui" as const, name, url: m.url, prompt: p, model: m.model }));
    }),
  ];
  const res = await Promise.allSettled(jobs);
  const ok = res.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  if (!ok.length) {
    const why = res.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
    throw new Error(why?.reason instanceof Error ? why.reason.message.slice(0, 300) : "sound generation failed");
  }
  return ok;
}
