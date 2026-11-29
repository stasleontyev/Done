import { generateObject } from "ai";
import { z } from "zod";
import { PersonaSchema, ReferenceSchema, type Brief } from "../brief";
import { ALL_CATEGORIES, guessCategory, libraryEntry, rankKindred, toReference } from "../kindred";
import { mockPersonas } from "../mock";
import { hasLLM } from "./llm";

/**
 * Onboarding steps. Each returns options for the user to choose from, edit or regenerate.
 * Order follows the method: audience (Identity) → kindred brands (benchmark) →
 * right column of the matrix bottom-up: Values → Onlyness → Purpose → name.
 */

const MODEL = process.env.ENGINE_MODEL || "anthropic/claude-sonnet-5.5";
const SYSTEM = `You are the strategy engine of Done, working by a senior brand strategist's method (personas, benchmarking, Neumeier's Brand Commitment Matrix).
Be specific to this company. Plain English, no clichés (revolutionary, game-changing, unleash, synergy, cutting-edge, seamless, empower).`;

const PERSONA_SPEC = "For each: group name, who (role, company type), main pain, a first-person quote, a realistic person (first and last name), occupation, age, location, a short tag, a 2-3 sentence bio, 4 frustrations, 4 goals, 4 motivations (each 2-6 words), 4 real brands this person uses or loves (mix of work tools and life brands) with their official website domains in brandSites.";

function context(b: Brief) {
  const i = b.input, d = b.draft;
  return [
    `Company: ${i.needName ? "(no name yet)" : b.name}`,
    `What they do: ${i.describe}`,
    i.website && `Website: ${i.website}`,
    i.moods.length && `Mood: ${i.moods.join(", ")}`,
    d?.chosenAudiences.length && `Audience: ${d.chosenAudiences.map((a) => `${a.name} (${a.who}; wants: ${a.goals.join(", ")}; pain: ${a.pain})`).join(" | ")}`,
    d?.chosenReferences.length && `Kindred brands: ${d.chosenReferences.map((r) => `${r.name} (${r.take})`).join("; ")}`,
    i.competitors && `Competitors: ${i.competitors}`,
    d?.values.length && `Values: ${d.values.join(", ")}`,
    d?.onlyness && `Onlyness: ${d.onlyness}`,
    d?.purpose && `Purpose: ${d.purpose}`,
  ].filter(Boolean).join("\n");
}

async function ask<T extends z.ZodTypeAny>(schema: T, prompt: string, b: Brief, avoid?: unknown): Promise<z.infer<T>> {
  const { object } = await generateObject({
    model: MODEL,
    schema,
    system: SYSTEM,
    prompt: `${context(b)}\n\n${prompt}${avoid ? `\n\nThe user asked for new options. Do not repeat these: ${JSON.stringify(avoid)}` : ""}`,
  });
  return object as z.infer<T>;
}

export const STEP_KINDS = ["audiences", "references", "values", "onlyness", "purpose", "names", "persona", "reference"] as const;
export type StepKind = (typeof STEP_KINDS)[number];

export async function runStep(kind: StepKind, b: Brief, regenerate = false, seed = "") {
  const d = b.draft;
  if (!hasLLM()) return mockStep(kind, b, seed);
  switch (kind) {
    case "audiences":
      return { audiences: (await ask(z.object({ audiences: z.array(PersonaSchema).length(4) }),
        `Propose 4 distinct customer groups for this company, each as a persona card a strategist would pin on the wall. ${PERSONA_SPEC}`, b, regenerate && d?.audiences.map((a) => a.name))).audiences };
    case "persona":
      return { persona: (await ask(z.object({ persona: PersonaSchema }),
        `The user added their own customer group: "${seed}". Turn it into one persona card. ${PERSONA_SPEC}`, b)).persona };
    case "reference": {
      const hit = libraryEntry(seed);
      if (hit) return { reference: toReference(hit) };
      return { reference: { ...(await ask(z.object({ reference: ReferenceSchema }),
        `The user added a brand they feel close to: "${seed}". Describe it as a kindred-brand card: real name, category, what exactly we take from it (one sticky-note line), signature color, official website domain.`, b)).reference, noGuidelines: true } };
    }
    case "references": {
      // A mix, interleaved: brands from the library with public guidelines (category, then adjacent), brands the chosen
      // personas actually use, and brands kindred by mood rather than industry. Brands that contradict the values are dropped.
      const avoid = regenerate ? d?.references.map((r) => r.name) ?? [] : [];
      const personaBrands = [...new Set((d?.chosenAudiences.length ? d.chosenAudiences : d?.audiences ?? []).flatMap((p) => p.brands))].filter((x) => !avoid.includes(x)).slice(0, 8);
      const [cat, extra] = await Promise.all([
        ask(z.object({ category: z.enum(ALL_CATEGORIES) }),
          `Map this business to the closest category from this list: ${ALL_CATEGORIES.join(", ")}. A car-tuning workshop is automotive; a dev tool is saas_dev.`, b).catch(() => ({ category: guessCategory(b.input.describe) })),
        ask(z.object({ persona: z.array(ReferenceSchema).max(4), mood: z.array(ReferenceSchema).length(4) }),
          `Two lists of kindred-brand cards.
persona: from these brands the customers use (${personaBrands.join(", ") || "none"}), keep up to 4 whose spirit fits this company. Drop any that contradict its values or ethos (e.g. fast food or sugary drinks for a health food brand, discount chains for a premium brand).
mood: 4 brands from OTHER industries that share the mood (${b.input.moods.join(", ") || "from the answers"}) and values, known for a strong identity.
For each card: real name, category, what exactly we take (one sticky-note line), signature colour, official website domain.`, b, avoid.length ? avoid : undefined).catch(() => ({ persona: [], mood: [] })),
      ]);
      const lib = rankKindred(cat.category, [...b.input.moods, ...(d?.values ?? [])], avoid, 5).map((e) => toReference(e));
      const tag = (r: z.infer<typeof ReferenceSchema>) => { const hit = libraryEntry(r.name); return hit ? toReference(hit, r.hue) : { ...r, noGuidelines: true }; };
      const lists = [lib, extra.persona.map(tag), extra.mood.map(tag)];
      const out: z.infer<typeof ReferenceSchema>[] = [];
      for (let i = 0; i < 5; i++) for (const l of lists) if (l[i] && !out.some((x) => x.name.toLowerCase() === l[i].name.toLowerCase())) out.push(l[i]);
      return { references: out.slice(0, 10) };
    }
    case "values":
      return { valueSets: (await ask(z.object({ sets: z.array(z.array(z.string()).length(3)).length(4) }),
        "Matrix, Values (answers the audience's Mores). Propose 4 different sets of exactly 3 one-word values. Each set must feel like a different company character.", b, regenerate && d?.valueSets)).sets };
    case "onlyness":
      return { onlynessOptions: (await ask(z.object({ options: z.array(z.string()).length(3) }),
        "Matrix, Onlyness (answers the audience's Aims). Write 3 variants of the formula: 'Our ___ is the only ___ that ___.' Each concrete and defensible.", b, regenerate && d?.onlynessOptions)).options };
    case "purpose": {
      const r = await ask(z.object({ options: z.array(z.string()).length(3), words: z.array(z.string()).min(8).max(14) }),
        "Matrix, Purpose (answers the audience's Identity): why the company exists beyond money. Write 3 variants, one sentence each, max 12 words. Also give 8-14 synonym hints around the key ideas (a word cloud the user can draw on).", b, regenerate && d?.purposeOptions);
      return { purposeOptions: r.options, purposeWords: r.words };
    }
    case "names":
      return { nameOptions: (await ask(z.object({ names: z.array(z.object({ name: z.string(), why: z.string() })).length(6) }),
        "The company has no name. From the purpose, onlyness and values, propose 6 short, ownable names (metaphors, coined words, real words used freshly). For each, one line on why.", b, regenerate && d?.nameOptions.map((n) => n.name))).names };
  }
}

/** Stub options so the flow works without a key. */
function mockStep(kind: StepKind, b: Brief, seed = "") {
  const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);
  switch (kind) {
    case "persona":
      return { persona: { ...mockPersonas()[0], name: seed || "Your group", who: seed, person: "Alex Morgan", photo: undefined } };
    case "reference":
      return { reference: { name: seed || "Brand", category: "brand", take: "What we take: to be decided with you", hue: "#888888", website: `${(seed || "brand").toLowerCase().replace(/[^a-z0-9]/g, "")}.com` } };
    case "audiences":
      return { audiences: [...mockPersonas(), { name: "The agency partner", who: "Runs a 10-person studio, many clients", pain: "Every client brand lives in a different folder", quote: "I need one place my team and our tools can trust.", goals: ["Onboard clients faster", "Reuse what works", "Fewer revisions"], brands: ["Pentagram", "Figma", "Are.na"] }] };
    case "references":
      return { references: rankKindred(guessCategory(b.input.describe), b.input.moods, b.draft?.references.map((r) => r.name) ?? []).map((e) => toReference(e)) };
    case "values":
      return { valueSets: shuffle([["Clarity", "Craft", "Courage"], ["Warmth", "Honesty", "Pace"], ["Rigor", "Restraint", "Reliability"], ["Curiosity", "Play", "Generosity"]]) };
    case "onlyness":
      return { onlynessOptions: [
        `Our ${b.input.describe ? "service" : "product"} is the only one in its market that starts from what customers believe, not from what we sell.`,
        "Our studio is the only brand partner that turns strategy into rules your tools can follow.",
        "Our platform is the only place where a small team's taste becomes a system anyone can use.",
      ] };
    case "purpose":
      return { purposeOptions: ["Make every small company feel inevitable.", "Give good work the look it deserves.", "Help founders be understood the first time."], purposeWords: ["trust", "presence", "clarity", "confidence", "recognition", "craft", "first impression", "credibility", "voice", "belonging"] };
    case "names":
      return { nameOptions: [
        { name: "Keystone", why: "The stone that makes the arch hold" }, { name: "Firstlight", why: "The moment you're first seen" },
        { name: "Tally", why: "Short, countable, honest" }, { name: "Verso", why: "The other side of the page" },
        { name: "Northbound", why: "Direction over speed" }, { name: "Plumb", why: "True, upright, exact" },
      ] };
  }
}

