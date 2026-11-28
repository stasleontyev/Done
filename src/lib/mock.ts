import type { BrandInput, Brief, Matrix, Narrative, Persona, Rule } from "./brief";

/**
 * Stub engine outputs. Each function is replaced by a real generator
 * (Tavily + Claude structured output) in src/lib/engine/*.
 */

export function mockResearch(input: BrandInput) {
  const what = input.describe || "a new company";
  return `Market scan for “${what.slice(0, 80)}”: crowded with generic tools that promise speed, few that earn trust. Buyers compare on price first, then on how the product makes them feel competent.`;
}

export function mockPersonas(): Persona[] {
  return [
    {
      name: "The solo founder",
      who: "Builds the product at night, sells it by day",
      pain: "Looks smaller than they are",
      quote: "I need to look like a real company before the first call.",
      goals: ["Win trust fast", "Ship without a designer", "Look established", "Spend less on agencies"],
      brands: ["Linear", "Notion", "Arc", "Muji"], brandSites: ["linear.app", "notion.so", "arc.net", "muji.com"],
      person: "Maya Lindqvist", occupation: "Founder, B2B SaaS", age: "31", location: "Berlin", tag: "High payability",
      bio: "Left a design lead role to start a two-person company. Sells to enterprise and needs to look the part long before she can hire a brand team.",
      frustrations: ["Agency quotes in five figures", "Templates look generic", "No time for brand work", "Inconsistent decks"],
      motivations: ["Credibility on first call", "Control over the story", "Speed", "Pride in the work"],
    },
    {
      name: "The first marketer",
      who: "Joined at seed, owns every channel",
      pain: "Every asset drifts from the last one",
      quote: "We have a logo. We don't have a voice.",
      goals: ["One source of truth", "Faster content", "On-brand agents", "Fewer review loops"],
      brands: ["Mailchimp", "Figma", "Stripe", "Aesop"], brandSites: ["mailchimp.com", "figma.com", "stripe.com", "aesop.com"],
      person: "Jonas Becker", occupation: "Head of Marketing", age: "34", location: "Munich", tag: "Daily user",
      bio: "First marketing hire at a seed-stage startup. Runs site, social and sales collateral alone, with three AI tools writing drafts.",
      frustrations: ["Every asset drifts", "Brand lives in a PDF", "Agents ignore tone", "Approvals pile up"],
      motivations: ["Ship more, check less", "Look bigger", "Clear rules", "Recognition"],
    },
    {
      name: "The product lead",
      who: "Turns roadmaps into screens",
      pain: "UI and marketing speak different languages",
      quote: "Agents write half our copy now. Nobody checks it.",
      goals: ["Consistent UI", "Rules agents can follow", "Tokens in code", "Less design debt"],
      brands: ["Vercel", "Raycast", "Teenage Engineering", "Braun"], brandSites: ["vercel.com", "raycast.com", "teenage.engineering", "braun.com"],
      person: "Priya Nair", occupation: "Product Lead", age: "29", location: "London", tag: "Champion",
      bio: "Owns the roadmap and the design system at a 40-person scale-up. Half of the product copy is now drafted by agents.",
      frustrations: ["UI and marketing disagree", "Tokens out of sync", "Unchecked AI copy", "Slow handoffs"],
      motivations: ["Coherence", "Craft", "Automation", "Fewer meetings"],
    },
  ];
}

export function mockMatrix(): Matrix {
  return {
    identity: "Early founders who build before they brand",
    aims: "To be taken seriously from day one",
    mores: "Taste is a competitive advantage, not decoration",
    purpose: "Make every small company feel inevitable",
    onlyness: "The only brand studio that starts from commitment, not from a logo",
    values: ["Clarity", "Craft", "Courage"],
  };
}

export const MOCK_KEYWORDS = ["clarity", "inevitable", "craft", "signal", "quiet confidence", "first light", "keystone"];

export function mockNarratives(name: string): Narrative[] {
  return [
    {
      id: "n1",
      title: "First Light",
      tagline: "Seen before you're big.",
      bigIdea: `${name} is the moment the room notices you.`,
      story: "Every company starts in the dark. The first ray of light is when someone outside the team understands what you are. We design for that moment.",
      emotion: "Hope with a straight back",
      values: ["Clarity", "Warmth", "Momentum", "Honesty", "Care"],
      howWeSpeak: "Short sentences. Plain words. We say what it does before we say how it feels.",
      howWeLook: "Lots of white, one warm accent, soft geometry.",
      howWeAct: "We show the work early and improve it in public.",
      axes: { modern: -1, playful: -0.5, organic: 0.5, minimal: -1.5, emotional: -0.5, practical: -1 },
      palette: [
        { name: "Dawn", hex: "#FF8A3D", role: "accent" },
        { name: "Paper", hex: "#FFF8F0", role: "background" },
        { name: "Night", hex: "#1B1B1F", role: "text" },
        { name: "Haze", hex: "#F3E6D8", role: "surface" },
      ],
      fonts: { display: "Fraunces", text: "Inter" },
      why: "Purpose “make every small company feel inevitable” → light as the first sign of presence.",
    },
    {
      id: "n2",
      title: "Keystone",
      tagline: "Built to hold weight.",
      bigIdea: `${name} is the stone that makes the arch stand.`,
      story: "An arch is just a pile of stones until the keystone goes in. Then it holds for centuries. We are the part that makes everything else hold.",
      emotion: "Calm certainty",
      values: ["Rigor", "Craft", "Reliability", "Restraint", "Precision"],
      howWeSpeak: "Confident, measured, never loud. Numbers over adjectives.",
      howWeLook: "Strict grid, heavy grotesk, stone neutrals with one ink blue.",
      howWeAct: "We commit to fewer things and finish them.",
      axes: { modern: 0.5, playful: 1.5, organic: 1.5, minimal: -1, emotional: 1, practical: 0.5 },
      palette: [
        { name: "Ink", hex: "#1E3A8A", role: "accent" },
        { name: "Stone", hex: "#E7E5E4", role: "surface" },
        { name: "Chalk", hex: "#FAFAF9", role: "background" },
        { name: "Basalt", hex: "#1C1917", role: "text" },
      ],
      fonts: { display: "Space Grotesk", text: "IBM Plex Sans" },
      why: "Onlyness “starts from commitment” → structure that carries load.",
    },
    {
      id: "n3",
      title: "Signal",
      tagline: "Cut through. Stay kind.",
      bigIdea: `${name} is the clear note in a noisy market.`,
      story: "Markets are noise. A signal is not louder, it is clearer. We tune every word and pixel until only the meaning is left.",
      emotion: "Electric focus",
      values: ["Courage", "Focus", "Wit", "Speed", "Generosity"],
      howWeSpeak: "Punchy and playful, one idea per line, verbs first.",
      howWeLook: "Electric lime on near-black, tight type, motion as punctuation.",
      howWeAct: "We move first and explain why.",
      axes: { modern: -2, playful: -1.5, organic: 1, minimal: 1.5, emotional: -1, practical: -0.5 },
      palette: [
        { name: "Volt", hex: "#D4FF3A", role: "accent" },
        { name: "Void", hex: "#0E0E10", role: "background" },
        { name: "Static", hex: "#2A2A2E", role: "surface" },
        { name: "White", hex: "#FFFFFF", role: "text" },
      ],
      fonts: { display: "Unbounded", text: "Inter" },
      why: "Values “Courage” and Mores “taste is an advantage” → stand out by being clear.",
    },
  ];
}

export function mockRules(n: Narrative): Rule[] {
  const accent = n.palette.find((p) => p.role === "accent")?.hex ?? "#000";
  return [
    { id: "color-palette", section: "Color", kind: "exact", scope: "visual", text: `Use only brand palette colors. Accent is ${accent}.`, matrixCell: "values" },
    { id: "voice-plain", section: "Voice & Tone", kind: "judgment", scope: "text", text: n.howWeSpeak, ok: "We built it so you can ship today.", bad: "Revolutionize your synergies with our game-changing platform!", matrixCell: "mores" },
    { id: "voice-banned", section: "Voice & Tone", kind: "exact", scope: "text", text: "Never use: revolutionary, game-changing, synergy, cutting-edge, unleash.", matrixCell: "onlyness" },
    { id: "logo-clearspace", section: "Logo", kind: "exact", scope: "visual", text: "Keep clear space equal to the mark height around the logo.", matrixCell: "identity" },
  ];
}

export function emptyBrief(id: string, input: BrandInput): Brief {
  return {
    id,
    createdAt: new Date().toISOString(),
    status: "draft",
    input,
    name: input.name?.trim() || "Untitled",
    personas: [],
    keywords: [],
    narratives: [],
    rules: [],
    draft: {
      step: "name", audiences: [], references: [], valueSets: [], onlynessOptions: [], purposeOptions: [], purposeWords: [],
      nameOptions: [], materialsFeedback: [], chosenAudiences: [], chosenReferences: [], values: [], onlyness: "", purpose: "",
    },
  };
}
