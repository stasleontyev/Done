import type { Brief, Narrative } from "../brief";
import { principleById } from "./canon";
import { ARCHETYPES } from "./craft";

// One brand context for every asset prompt: strategy, chosen direction, voice, palette, type, logo, references.
// Asset prompts = this context + a per-asset template (what, composition, constraints). Nothing is generated from 3 words.

export function brandContext(b: Brief, n: Narrative): string {
  const m = b.matrix;
  const d = b.draft;
  const pal = n.palette.map((p) => `${p.name} ${p.hex} (${p.role})`).join(", ");
  return [
    `BRAND: ${b.name}. ${b.input.describe}`,
    b.positioning && `Positioning: ${b.positioning}`,
    m && `Purpose: ${m.purpose}. Onlyness: ${m.onlyness}. Values: ${m.values.join(", ")}.`,
    b.personas.length && `Audience: ${b.personas.map((p) => `${p.name} (${p.who}; wants ${p.goals.slice(0, 2).join(", ")}; pain: ${p.pain})`).join(" | ")}`,
    b.input.moods.length && `Moods the founder chose: ${b.input.moods.join(", ")}.`,
    d?.chosenReferences.length && `Brands it stands next to: ${d.chosenReferences.map((r) => `${r.name} (${r.take})`).join("; ")}`,
    ``,
    `DIRECTION "${n.title}": ${n.tagline}`,
    `Big idea: ${n.bigIdea}`,
    `Story: ${n.story}`,
    `Emotion: ${n.emotion}. Values: ${n.values.join(", ")}. Keywords and images it owns: ${(n.keywords ?? []).join(", ")}.`,
    `How it speaks: ${n.howWeSpeak}`,
    `How it looks: ${n.howWeLook}`,
    `How it acts: ${n.howWeAct}`,
    n.philosophy && `Design philosophy: ${n.philosophy}. Principles: ${(n.principles ?? []).map((p) => `${principleById(p.id)?.name ?? p.id} (${p.how})`).join("; ")}`,
    ``,
    `VISUAL SYSTEM`,
    `Palette: ${pal}. Use the background and surface for large areas, the text colour for type, the accent sparingly for the one thing that matters. No colours outside the palette.`,
    `Type: ${n.fonts.display} for headlines, ${n.fonts.text} for text.`,
    `Logo: ${ARCHETYPES.find((a) => a.id === n.archetype)?.label ?? "wordmark"}. ${n.markIdea ?? ""}`,
    b.input.styleRefs?.length && `The founder liked these references: ${b.input.styleRefs.slice(0, 8).map((r) => `${r.kind ?? "style"}${r.title ? `: ${r.title}` : ""}`).join("; ")}.`,
    n.designBrief && `Design brief:\n${n.designBrief}`,
  ].filter((x) => typeof x === "string").join("\n");
}

const NEVER = "Never: clip-art, generic stock clichés, glossy 3D blobs, neon gradients, lens flares, watermarks, distorted hands or faces, fake UI text, misspelled words, any logo other than the attached one.";

/** Per-asset image prompt: context + what to draw + composition + constraints. */
export function imagePrompt(b: Brief, n: Narrative, o: { asset: string; brief: string; frame: string; draw: string; composition: string; text: "none" | "logo-only" }): string {
  return [
    `You are the art director of ${b.name}. Produce one finished image for: ${o.asset}.`,
    `Purpose: ${o.brief}`,
    `Frame: ${o.frame}.`,
    ``,
    `WHAT TO DRAW: ${o.draw}`,
    `COMPOSITION: ${o.composition}`,
    `TEXT: ${o.text === "none" ? "ABSOLUTELY NO text, letters, numbers, signage or logos anywhere. Where text would be, use simple grey bars." : "The only lettering allowed is the attached logo, reproduced exactly (shapes, letters, colours). Any other copy is shown as simple grey bars, never as letters."}`,
    `STYLE: match the light, colour grade and craft of the attached brand imagery. Palette discipline over decoration. ${NEVER}`,
    ``,
    brandContext(b, n),
  ].join("\n");
}
