import { generateObject, generateText } from "ai";
import { z } from "zod";
import { AxesSchema, MatrixSchema, NarrativeSchema, PersonaSchema, RuleSchema, type Brief, type Narrative } from "../brief";

// On Vercel, AI Gateway authenticates through the deployment's OIDC token, so no key is needed there.
export const hasLLM = () => !!process.env.AI_GATEWAY_API_KEY || !!process.env.VERCEL_OIDC_TOKEN || process.env.VERCEL === "1";

const MODEL = process.env.ENGINE_MODEL || "anthropic/claude-sonnet-5.5";
const NARRATIVE_MODEL = process.env.NARRATIVE_MODEL || "anthropic/claude-opus-5.5";

import { FONT_CATALOG, RETAIL, TYPE_CLASSES } from "../fonts";

const PALETTE_STRATEGIES = [
  "light: a pale, slightly tinted background (not beige by default) with one deep, decisive accent",
  "dark: a near-black or deep-coloured background with light text and one luminous accent",
  "colour-led: the brand colour itself is the background or a large surface, with near-neutral text",
];
import { gemini } from "./gemini";
import { fetchRefs } from "./media";
import { canonText } from "./canon";
import { libraryEntry } from "../kindred";
import { brandContext } from "./context";
import { ARCHETYPES, COLOR_CRAFT, LOGO_CRAFT } from "./craft";
export { FONT_CATALOG };

const METHOD = `You are the strategy engine of Done, a brand platform. You work by the method of a senior brand strategist:
personas → benchmarking → Marty Neumeier's Brand Commitment Matrix → character maps → mindmap of keywords and metaphors → brand narratives.
The matrix has two columns. Customer (left): Identity (who they are), Aims (what they want), Mores (what they believe).
Brand (right): Purpose (why we exist, pairs with Identity), Onlyness (what makes us the only, pairs with Aims), Values (what we stand for, pairs with Mores).
Character axes run from -2 (left pole) to +2 (right pole): modern(Modern↔Classic), playful(Playful↔Serious), organic(Organic↔Geometric), minimal(Minimal↔Loud), emotional(Emotional↔Functional), practical(Practical↔Luxurious).
Write in plain, specific English. No marketing clichés (revolutionary, game-changing, unleash, synergy, cutting-edge). Be concrete about this company, never generic.`;

/** Up to 6 liked style references as image parts for multimodal prompts. */
/** Liked references downloaded here (never handed to the model as URLs: a provider that can't fetch one fails the whole call). */
async function refImages(b: Brief) {
  const refs = await fetchRefs((b.input.styleRefs ?? []).filter((r) => r.url.startsWith("https://")).map((r) => r.url), 6).catch(() => []);
  return refs.map((r) => ({ type: "file" as const, data: r.data, mediaType: r.mediaType }));
}

/**
 * Runs a structured call down a chain of models, each with its own time budget, so one slow or failing provider
 * never sinks a run. Throws with every model's reason when all fail (callers surface it; no silent stubs).
 */
async function chain<T>(models: string[], budgetMs: number, totalMs: number, call: (model: Parameters<typeof generateObject>[0]["model"], signal: AbortSignal) => Promise<T>): Promise<T> {
  const errors: string[] = [];
  const end = Date.now() + totalMs;
  for (const m of [...new Set(models.filter(Boolean))]) {
    const left = end - Date.now();
    if (left < 20_000) { errors.push(`${m}: skipped, out of time`); break; }
    if (m.startsWith("google/") && !process.env.GEMINI_API_KEY && !process.env.AI_GATEWAY_API_KEY && process.env.VERCEL !== "1") continue;
    try { return await call(m.startsWith("google/") ? gemini(m) : m, AbortSignal.timeout(Math.min(budgetMs, left))); }
    catch (e) { const msg = `${m}: ${e instanceof Error ? e.message.slice(0, 200) : String(e)}`; console.error("engine chain", msg); errors.push(msg); }
  }
  throw new Error(errors.join(" | ") || "no model available");
}
const FALLBACKS = ["google/gemini-3.1-pro-preview", "anthropic/claude-sonnet-5.5"];

function inputBlock(b: Brief) {
  const i = b.input;
  return [
    `Company name: ${i.needName ? "(no name yet)" : b.name}`,
    `What they do: ${i.describe || "(not given)"}`,
    i.website && `Website: ${i.website}`,
    i.moods.length && `Mood they want: ${i.moods.join(", ")}`,
    i.brandsYouLove.length && `Brands they love: ${i.brandsYouLove.join(", ")}`,
    i.competitors && `Competitors: ${i.competitors}`,
    i.styleRefs?.length && `Style references they liked (images attached where possible): ${i.styleRefs.map((r) => r.title || "untitled").join("; ")}`,
    i.files.length && `Files provided: ${i.files.map((f) => f.name).join(", ")}`,
    `User role: ${i.role}`,
    b.draft?.chosenAudiences.length && `Confirmed audience: ${b.draft.chosenAudiences.map((a) => `${a.name}: ${a.who}; pain: ${a.pain}; goals: ${a.goals.join(", ")}`).join(" | ")}`,
    b.draft?.chosenReferences.length && `Confirmed kindred brands: ${b.draft.chosenReferences.map((r) => `${r.name} (${r.take})`).join("; ")}`,
    b.draft?.values.length && `Confirmed Values: ${b.draft.values.join(", ")}`,
    b.draft?.onlyness && `Confirmed Onlyness: ${b.draft.onlyness}`,
    b.draft?.purpose && `Confirmed Purpose: ${b.draft.purpose}`,
    b.research && `Research notes:\n${b.research}`,
  ].filter(Boolean).join("\n");
}

export async function research(b: Brief): Promise<string> {
  const q = [b.input.describe, b.input.website].filter(Boolean).join(" ");
  let sources = "";
  if (process.env.TAVILY_API_KEY && q) {
    // Tavily: two searches in parallel, the market and how competitors present themselves.
    const kin = b.draft?.chosenReferences.map((r) => r.name).slice(0, 3).join(", ");
    const queries = [`${q} market size customers pain points`, `${b.input.competitors || q} competitors brand positioning messaging${kin ? ` vs ${kin}` : ""}`];
    const found = await Promise.all(queries.map(async (query) => {
      try {
        const r = await fetch("https://api.tavily.com/search", {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${process.env.TAVILY_API_KEY}` },
          body: JSON.stringify({ query, max_results: 5, search_depth: "advanced", include_answer: true }),
          signal: AbortSignal.timeout(20000),
        });
        return (await r.json()) as { answer?: string; results?: { title: string; url: string; content: string }[] };
      } catch { return {}; } // research is best-effort
    }));
    const seen = new Set<string>();
    sources = found.flatMap((j) => [
      j.answer && `Summary: ${j.answer}`,
      ...(j.results ?? []).filter((x) => !seen.has(x.url) && seen.add(x.url)).map((x) => `- ${x.title} (${x.url}): ${x.content.slice(0, 400)}`),
    ]).filter(Boolean).join("\n");
  }
  const { object } = await generateObject({
    model: MODEL,
    schema: z.object({ summary: z.string().describe("4-6 sentences: market, who buys, how competitors talk, the gap") }),
    system: METHOD,
    prompt: `${inputBlock(b)}\n\n${sources ? `Web sources:\n${sources}` : "No web sources, reason from what is given."}\n\nWrite the market scan.`,
  });
  return object.summary;
}

const StrategySchema = z.object({
  personas: z.array(PersonaSchema).min(3).max(4),
  matrix: MatrixSchema.extend({ values: z.array(z.string()).length(3) }),
  axes: AxesSchema,
  positioningNote: z.string().describe("One sentence: where the brand sits on the character maps vs the category"),
  keywords: z.array(z.string()).min(6).max(10).describe("Mindmap seeds from Values, Onlyness and Purpose: concrete words and images, not abstractions"),
  nameIdeas: z.array(z.string()).max(5).describe("Only if the company has no name; otherwise empty"),
});
export type Strategy = z.infer<typeof StrategySchema>;

export async function strategy(b: Brief): Promise<Strategy> {
  const { object } = await chain([MODEL, ...FALLBACKS], 110_000, 230_000, (model, abortSignal) => generateObject({
    model, abortSignal, maxRetries: 1,
    schema: StrategySchema,
    system: METHOD,
    prompt: `${inputBlock(b)}\n\nThe user confirmed some cells: keep them word for word, and derive the rest (Identity, Aims, Mores, axes, keywords) so each customer cell pairs with its brand cell.\nBuild the strategy: 3 personas (with a real-sounding quote each), the full commitment matrix, the brand's position on the 6 axes, and mindmap keywords.`,
  }));
  return object;
}

/** Documented rules of the kindred brands the user picked (from their public guidelines), as few-shot design knowledge. */
function kinRules(b: Brief) {
  const hits = (b.draft?.chosenReferences ?? []).map((r) => libraryEntry(r.name)).filter((e): e is NonNullable<typeof e> => !!e).slice(0, 4);
  return hits.length ? `\nKindred brands' published guidelines (learn the reasoning, never copy):\n${hits.map((e) => `- ${e.name}: ${e.why_it_works} Rules: ${e.rules.join(" ")}`).join("\n")}` : "";
}

const NarrativeDraft = NarrativeSchema.pick({ title: true, tagline: true, bigIdea: true, story: true, emotion: true, values: true, howWeSpeak: true, howWeLook: true, howWeAct: true, axes: true, palette: true, fonts: true, why: true, keywords: true }).extend({
  philosophy: z.string().describe("The design school this direction follows, named with its master, e.g. 'Swiss rationalism (Müller-Brockmann)', 'Rams-style functionalism', 'Warm editorial (Aesop)'"),
  principles: z.array(z.object({ id: z.string().describe("A principle id from the design canon"), how: z.string().describe("One sentence: how this direction applies it") })).min(3).max(5),
  markIdea: z.string().describe("The idea of the logo for this direction's logo type, in one sentence; for a wordmark, the typographic idea"),
  designBrief: z.string().describe("Markdown brief for the identity designer: ## Logo (type, idea, what to avoid), ## Typography (faces, weights, scale ratio, tracking), ## Colour (roles, proportions, e.g. 80% neutrals), ## Layout (grid, whitespace), ## Imagery (subject, light, grade). 120-220 words, concrete and checkable."),
});
const NarrativesSchema = z.object({ narratives: z.array(NarrativeDraft).length(3) });

export async function narratives(b: Brief, axes: Strategy["axes"], model: string = NARRATIVE_MODEL): Promise<Narrative[]> {
  const imgs = await refImages(b);
  const { object } = await chain([model, ...FALLBACKS], 140_000, 250_000, (m, abortSignal) => generateObject({
    model: m, abortSignal, maxRetries: 1,
    schema: NarrativesSchema,
    system: METHOD,
    messages: [{ role: "user", content: [...imgs, { type: "text", text: `${inputBlock(b)}
${b.input.styleRefs?.length ? "\nThe attached images are style references the user liked. Let palette, type and 'how we look' answer to them: name what you take from them, never copy." : ""}
Matrix: ${JSON.stringify(b.matrix)}
Personas: ${b.personas.map((p) => `${p.name}: ${p.pain}`).join("; ")}
Keywords: ${b.keywords.join(", ")}
Baseline axes: ${JSON.stringify(axes)}

Write 3 brand narratives that grow from the same matrix but are clearly different from each other (move at least two axes by 1.5+ between them).
Each: a metaphor title (1-2 words), tagline (max 6 words), Big Idea (one sentence naming the company), a short story (3 sentences), emotion, 5 values,
how we speak / look / act (one sentence each, specific enough to check content against), 5-8 keywords (concrete words and images this direction owns), axes, a 4-color palette with roles exactly: accent, background, surface, text
(hex, readable text on background), and fonts picked ONLY from: ${FONT_CATALOG.join(", ")}.
"why" = one sentence linking the narrative to a named matrix cell.

You are also the art director. Ground every visual decision in the design canon below, not in taste or trends.
Each direction follows a different design philosophy and cites 3-5 canon principle ids it applies.
The company's name is exactly "${b.name}". Use it verbatim in every text; never invent or alter a name.

The three directions must differ in kind, not only in colour. Each position fixes a logo type, a type class and a palette strategy:
${ARCHETYPES.map((a, i) => `${i + 1}. Logo: ${a.label}. Display type: ${TYPE_CLASSES[i].label}, chosen from ${TYPE_CLASSES[i].display.join(", ")}. Palette: ${PALETTE_STRATEGIES[i]}`).join("\n")}
Text faces may come from any class but must differ between directions. No two directions may share a display face, and avoid defaulting to Space Grotesk, Inter or beige/cream backgrounds unless the brand's moods truly call for them.
Pick type and colour from the brand's moods, values and the liked references, and say in "howWeLook" what in the references drove the choice.
Logo type details:
${ARCHETYPES.map((a, i) => `${i + 1}. ${a.label}: ${a.brief}`).join("\n")}

${LOGO_CRAFT}

${COLOR_CRAFT}

${canonText(["general", "logo", "type", "colour", "layout", "identity", "imagery"], true)}
${kinRules(b)}` }] }],
  }));
  // Guarantee: three different display faces, each from its slot's class.
  const used = new Set<string>();
  return object.narratives.map((n, i) => {
    const cls = TYPE_CLASSES[i % 3].display as readonly string[];
    let display = n.fonts.display;
    // Prefer faces with a retail counterpart (Dinamo, Pangram Pangram): better drawn, and the founder can buy the real one.
    if (!cls.includes(display) || used.has(display) || !RETAIL[display]) display = cls.find((f) => !used.has(f) && RETAIL[f]) ?? cls.find((f) => !used.has(f)) ?? cls[0];
    used.add(display);
    let text = n.fonts.text === display ? (i === 0 ? "Geist" : "Inter") : n.fonts.text;
    if (!RETAIL[text]) text = i === 1 ? "Inter" : "Geist";
    if (text === display) text = "Inter";
    return { ...n, fonts: { display, text }, retail: { display: RETAIL[display], text: RETAIL[text] }, id: `n${i + 1}`, archetype: ARCHETYPES[i % 3].id };
  });
}

const RulesSchema = z.object({ rules: z.array(RuleSchema).min(6).max(12) });

export async function rules(b: Brief, n: Narrative) {
  const { object } = await generateObject({
    model: MODEL,
    schema: RulesSchema,
    system: METHOD,
    prompt: `Brand ${b.name}. Matrix: ${JSON.stringify(b.matrix)}. Narrative: ${JSON.stringify(n)}.
Write machine-checkable brand rules for the guidebook. Sections: "Voice & Tone", "Color", "Typography", "Logo", "Imagery".
Use kind "exact" for things code can check (palette, banned words, fonts) and "judgment" for tone and style. Each rule links to the matrix cell it protects.
For text rules give a short ok and not-ok example. Include one rule with id "voice-banned" listing banned words, and one with id "color-palette".`,
  });
  return object.rules;
}

/** Strip anything executable from model-made SVG. */
export function sanitizeSvg(svg: string) {
  const m = svg.match(/<svg[\s\S]*<\/svg>/i);
  if (!m) return undefined;
  return m[0]
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/(href|xlink:href)\s*=\s*("(?!#)[^"]*"|'(?!#)[^']*')/gi, "");
}

const MarksSchema = z.object({
  marks: z.array(z.object({ idea: z.string().describe("One sentence: what the mark means and which matrix cell it expresses"), svg: z.string() })).length(3),
});

/** Brand marks drafted as SVG by Claude (Arrow 2 / Recraft plug in here later). One mark per narrative. */
export async function marks(b: Brief, ns: Narrative[]) {
  const { object } = await generateObject({
    model: MODEL,
    schema: MarksSchema,
    system: "You are a senior identity designer who draws logo marks directly in SVG. Marks are simple, bold, geometric or organic as the narrative asks, readable at 24px, built from 1-4 shapes. No text, no letters unless a monogram is the idea, no gradients, no filters.",
    prompt: `Company: ${b.name}. ${b.input.describe}
For each narrative draw one mark. SVG rules: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">, shapes only (path, circle, rect, polygon, ellipse), fill with the narrative accent or text color only, transparent background, centered with 10 units padding.
${ns.map((n, i) => `${i + 1}. "${n.title}": ${n.bigIdea} Look: ${n.howWeLook}. Accent ${n.palette.find((p) => p.role === "accent")?.hex}, text ${n.palette.find((p) => p.role === "text")?.hex}. Axes ${JSON.stringify(n.axes)}`).join("\n")}`,
  });
  return ns.map((n, i) => ({ ...n, markSvg: sanitizeSvg(object.marks[i]?.svg ?? ""), markIdea: object.marks[i]?.idea }));
}

/** One repair round for direction copy flagged by the validator (machine-sounding or banned words). */
export async function rewriteCopy(b: Brief, n: Narrative, issues: string[]): Promise<Partial<Narrative>> {
  const { object } = await generateObject({
    model: MODEL,
    schema: z.object({ tagline: z.string(), bigIdea: z.string(), story: z.string(), howWeSpeak: z.string(), howWeLook: z.string(), howWeAct: z.string() }),
    system: METHOD,
    prompt: `Rewrite this brand direction's copy for ${b.name} so it passes review. Keep the idea, title and meaning; change only the wording.
Problems found: ${issues.join("; ")}.
Rules: plain words, no clichés, no em dashes, tagline max 6 words, active voice.
Current: ${JSON.stringify({ tagline: n.tagline, bigIdea: n.bigIdea, story: n.story, howWeSpeak: n.howWeSpeak, howWeLook: n.howWeLook, howWeAct: n.howWeAct })}`,
  });
  return object;
}

/** A catalog text asset (mission, manifesto, templates…) written from the approved strategy and direction, as markdown. */
export async function writeAsset(b: Brief, n: Narrative, name: string, ask: string, note?: string): Promise<{ md: string; model: string }> {
  const m = b.matrix;
  // Gemini 3.1 Pro straight from AI Studio when the hackathon key is set; Claude otherwise or if Gemini fails.
  const model = process.env.GEMINI_API_KEY ? (process.env.GEMINI_TEXT_MODEL || "google/gemini-3.1-pro-preview") : MODEL;
  const call = (mdl: string) => generateText({
    model: mdl.startsWith("google/") ? gemini(mdl) : mdl,
    maxRetries: 4,
    system: `${METHOD}\nYou write one asset of the brand guidebook. Output clean markdown only: short headings, short paragraphs, lists where useful. No preamble, no closing remarks, no em dashes.`,
    prompt: [
      inputBlock(b),
      m && `Commitment matrix: Identity: ${m.identity}. Aims: ${m.aims}. Mores: ${m.mores}. Purpose: ${m.purpose}. Onlyness: ${m.onlyness}. Values: ${m.values.join(", ")}.`,
      b.personas.length && `Personas: ${b.personas.map((p) => `${p.name} (${p.who})`).join("; ")}`,
      brandContext(b, n),
      `Asset: ${name}.\nTask: ${ask}\nWrite it for this brand only: every example, name and line must come from the context above, in the direction's voice.`,
      note && `Notes from the founder: ${note}`,
    ].filter(Boolean).join("\n\n"),
  });
  try { return { md: (await call(model)).text.trim(), model }; }
  catch (e) { if (model === MODEL) throw e; return { md: (await call(MODEL)).text.trim(), model: MODEL }; }
}

/** Short on-image copy for a spec'd asset: one headline (and an optional sub line) per frame, in the brand's voice. */
export async function frameCopy(b: Brief, n: Narrative, asset: string, frames: string[], note?: string): Promise<{ headline: string; sub?: string }[]> {
  const Schema = z.object({ frames: z.array(z.object({ headline: z.string().describe("Max 6 words"), sub: z.string().optional().describe("Max 10 words, optional") })).length(frames.length) });
  const { object } = await chain([process.env.GEMINI_API_KEY ? "google/gemini-3.1-pro-preview" : MODEL, ...FALLBACKS], 60_000, 100_000, (model, abortSignal) => generateObject({
    model, abortSignal, maxRetries: 1, schema: Schema,
    prompt: `${brandContext(b, n)}

Write the on-image copy for "${asset}", one entry per frame in this order: ${frames.join("; ")}.
Headlines are short, concrete and in the brand voice; each frame says something different (a benefit, a feature, a proof). No hashtags, no emoji, no exclamation marks.${note ? `\nThe client asks: ${note}` : ""}`,
  }));
  return object.frames;
}
