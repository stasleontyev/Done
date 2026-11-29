import { z } from "zod";

/**
 * Brand Brief: the single source of truth for a brand.
 * Every generator (narratives, palette, logo, guidebook, rules) reads from it,
 * and the brand manager validates content against it.
 */

export const AXES = [
  { key: "modern", left: "Modern", right: "Classic" },
  { key: "playful", left: "Playful", right: "Serious" },
  { key: "organic", left: "Organic", right: "Geometric" },
  { key: "minimal", left: "Minimal", right: "Loud" },
  { key: "emotional", left: "Emotional", right: "Functional" },
  { key: "practical", left: "Practical", right: "Luxurious" },
] as const;

export type AxisKey = (typeof AXES)[number]["key"];

/** −2 … +2, negative = left pole */
export const AxesSchema = z.object({
  modern: z.number().min(-2).max(2),
  playful: z.number().min(-2).max(2),
  organic: z.number().min(-2).max(2),
  minimal: z.number().min(-2).max(2),
  emotional: z.number().min(-2).max(2),
  practical: z.number().min(-2).max(2),
});

export const InputSchema = z.object({
  source: z.enum(["scratch", "website", "materials"]).default("scratch"),
  name: z.string().optional(),
  needName: z.boolean().default(false),
  describe: z.string().default(""),
  website: z.string().optional(),
  files: z.array(z.object({ name: z.string(), size: z.number() })).default([]),
  moods: z.array(z.string()).default([]),
  brandsYouLove: z.array(z.string()).default([]),
  role: z.enum(["founder", "designer", "marketer"]).default("founder"),
  keepAssets: z.boolean().default(false),
  competitors: z.string().optional(),
  styleRefs: z.array(z.object({ url: z.string(), title: z.string().default(""), link: z.string().optional(), source: z.string().default("are.na"), kind: z.enum(["logo", "identity", "website", "offline", "photo", "packaging"]).optional() })).default([]), // liked references, by category
});

export const PersonaSchema = z.object({
  name: z.string().describe("Group name, e.g. 'The solo founder'"),
  who: z.string().describe("Role and company type in one line"),
  pain: z.string().describe("The main pain in one line"),
  quote: z.string().describe("First-person sentence that sounds like a real interview"),
  goals: z.array(z.string()),
  brands: z.array(z.string()).describe("Brands this person uses or loves"),
  // Portrait card (persona) fields
  person: z.string().optional().describe("A realistic first and last name"),
  occupation: z.string().optional(),
  age: z.string().optional(),
  location: z.string().optional(),
  tag: z.string().optional().describe("Short label like 'High payability' or 'Early adopter'"),
  bio: z.string().optional().describe("2-3 sentences: role, scale, the problem they hit"),
  frustrations: z.array(z.string()).optional(),
  motivations: z.array(z.string()).optional(),
  brandSites: z.array(z.string()).optional().describe("Official website domain for each brand, same order as brands"),
  photo: z.string().optional(),
});

/** Neumeier Brand Commitment Matrix: left column = customer, right column = brand */
export const ReferenceSchema = z.object({
  name: z.string(),
  category: z.string().describe("e.g. fintech app, fashion label, design tool"),
  take: z.string().describe("What we take from them, one short line like a sticky note"),
  hue: z.string().describe("Their signature color as hex"),
  website: z.string().optional().describe("Their official website domain, e.g. aesop.com"),
  instagram: z.string().optional().describe("Instagram handle without @, only if you are sure"),
  guidelines: z.string().optional(), // public brand guidelines URL (identity library)
  documented: z.array(z.string()).optional(), // what the guidelines cover: logo, color, type, voice, imagery, motion
  noGuidelines: z.boolean().optional(), // added by the user, not in the library
});

/** Choices the user confirmed step by step during onboarding. */
export const DraftSchema = z.object({
  step: z.string().default("name"),
  audiences: z.array(PersonaSchema).default([]), // options shown
  references: z.array(ReferenceSchema).default([]), // options shown
  valueSets: z.array(z.array(z.string())).default([]),
  onlynessOptions: z.array(z.string()).default([]),
  purposeOptions: z.array(z.string()).default([]),
  purposeWords: z.array(z.string()).default([]),
  nameOptions: z.array(z.object({ name: z.string(), why: z.string() })).default([]),
  materialsFeedback: z.array(z.object({ file: z.string(), take: z.string() })).default([]),
  // confirmed
  chosenAudiences: z.array(PersonaSchema).default([]),
  chosenReferences: z.array(ReferenceSchema).default([]),
  values: z.array(z.string()).default([]),
  onlyness: z.string().default(""),
  purpose: z.string().default(""),
});

export const MatrixSchema = z.object({
  identity: z.string(), // who are they
  aims: z.string(), // what do they want
  mores: z.string(), // what do they believe
  purpose: z.string(), // why we exist
  onlyness: z.string(), // what makes us the only
  values: z.array(z.string()), // what we stand for
});

export const NarrativeSchema = z.object({
  id: z.string(),
  title: z.string(), // metaphor
  tagline: z.string(),
  bigIdea: z.string(),
  story: z.string(),
  emotion: z.string(),
  values: z.array(z.string()),
  howWeSpeak: z.string(),
  howWeLook: z.string(),
  howWeAct: z.string(),
  axes: AxesSchema,
  palette: z.array(z.object({ name: z.string(), hex: z.string(), role: z.string() })),
  fonts: z.object({ display: z.string(), text: z.string() }),
  retail: z.object({ display: z.object({ name: z.string(), foundry: z.string(), url: z.string() }).optional(), text: z.object({ name: z.string(), foundry: z.string(), url: z.string() }).optional() }).optional(), // foundry faces to buy; fonts.* are their free previews
  why: z.string(), // link back to the matrix
  markSvg: z.string().optional(), // generated brand mark, sanitized SVG
  markIdea: z.string().optional(),
  markUrl: z.string().optional(), // the chosen raster mark (Nano Banana), black on white; markSvg is its vector trace
  markCandidates: z.array(z.object({ url: z.string(), score: z.number(), note: z.string(), chosen: z.boolean().optional() })).optional(),
  mockups: z.array(z.object({ kind: z.string(), label: z.string(), url: z.string(), model: z.string().optional() })).optional(),
  madeFrom: z.array(z.string()).optional(), // human-readable inputs the visuals used
  keywords: z.array(z.string()).optional(), // 5-8 words and images this direction owns
  philosophy: z.string().optional(), // the design school this direction follows, e.g. "Swiss rationalism (Müller-Brockmann)"
  principles: z.array(z.object({ id: z.string(), how: z.string() })).optional(), // canon principles it follows and how
  archetype: z.enum(["wordmark", "monogram", "emblem"]).optional(), // logo type
  wordmarkSvg: z.string().optional(), // the name set in the display font, outlined
  lockupSvg: z.string().optional(), // mark + wordmark, two colours
  designBrief: z.string().optional(), // markdown brief for the identity designer
  photo: z.string().optional(),
  sounds: z.array(z.object({ id: z.string(), kind: z.enum(["logo", "ui", "voice"]), name: z.string(), url: z.string(), prompt: z.string().optional(), model: z.string().optional() })).optional(),
});

export const RuleSchema = z.object({
  id: z.string(),
  section: z.string(),
  kind: z.enum(["exact", "judgment"]),
  scope: z.enum(["text", "visual", "behavior"]),
  text: z.string(),
  ok: z.string().optional(),
  bad: z.string().optional(),
  matrixCell: z.enum(["identity", "aims", "mores", "purpose", "onlyness", "values"]).optional(),
});

export const AssetRecordSchema = z.object({
  id: z.string(),
  slot: z.string(), // type + direction; versions share a slot
  name: z.string(),
  type: z.enum(["logo", "palette", "typography", "voice", "image", "portrait", "strategy", "copy", "tokens", "sound"]),
  tags: z.array(z.string()),
  direction: z.string().optional(), // direction title
  directionId: z.string().optional(),
  createdAt: z.string(),
  version: z.number(),
  prompt: z.string().optional(),
  source: z.enum(["engine", "regenerated", "onboarding", "tools"]),
  url: z.string().optional(), // hosted file (Blob)
  data: z.string().optional(), // small inline payload: svg, hex list, text
  fp: z.string(), // content fingerprint
});
export type AssetRecord = z.infer<typeof AssetRecordSchema>;

export const BriefSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  status: z.enum(["draft", "generating", "review", "narratives", "active"]),
  approved: z.boolean().optional(),
  judged: z.record(z.string(), z.array(z.object({ id: z.string(), area: z.string(), level: z.string(), msg: z.string(), fix: z.string().optional() }))).optional(), // judge findings per direction
  prompts: z.record(z.string(), z.string()).optional(),
  library: z.array(AssetRecordSchema).optional(), // searchable storage of every generated asset, all versions // per-asset prompts the user can read and edit // the user approved the strategy overview; directions may be generated
  positioning: z.string().optional(),
  input: InputSchema,
  name: z.string(),
  research: z.string().optional(),
  axes: AxesSchema.optional(), // baseline character from strategy, kept so a run can resume
  personas: z.array(PersonaSchema).default([]),
  matrix: MatrixSchema.optional(),
  keywords: z.array(z.string()).default([]),
  narratives: z.array(NarrativeSchema).default([]),
  draft: DraftSchema.optional(),
  selectedNarrativeId: z.string().optional(),
  plan: z.enum(["basic", "extended", "full"]).optional(), // paid plan; decides which catalog assets are open
  extras: z.record(z.string(), z.object({ md: z.string().optional(), url: z.string().optional(), urls: z.array(z.object({ url: z.string(), label: z.string() })).optional(), at: z.string(), model: z.string().optional() })).optional(), // catalog assets generated on demand, by item id
  locks: z.record(z.string(), z.object({ by: z.string(), at: z.string() })).optional(), // assets the brand owner locked against regeneration
  notify: z.array(z.string()).optional(), // "coming soon" items the user asked to hear about
  rules: z.array(RuleSchema).default([]),
});

export type BrandInput = z.infer<typeof InputSchema>;
export type Persona = z.infer<typeof PersonaSchema>;
export type Matrix = z.infer<typeof MatrixSchema>;
export type Narrative = z.infer<typeof NarrativeSchema>;
export type Rule = z.infer<typeof RuleSchema>;
export type Brief = z.infer<typeof BriefSchema>;
export type Axes = z.infer<typeof AxesSchema>;
export type Reference = z.infer<typeof ReferenceSchema>;
export type Draft = z.infer<typeof DraftSchema>;

/** Events streamed by the engine to the "engine at work" feed. */
export type EngineEvent =
  | { type: "step"; step: EngineStep; status: "start" | "done"; title: string; detail?: string; data?: unknown }
  | { type: "brief"; brief: Brief }
  | { type: "checkpoint"; brief: Brief }
  | { type: "ping" }
  | { type: "error"; message: string };

export const ENGINE_STEPS = [
  { key: "research", title: "Researching your market" },
  { key: "personas", title: "Meeting your customers" },
  { key: "matrix", title: "Writing the commitment matrix" },
  { key: "positioning", title: "Placing you on the character maps" },
  { key: "mindmap", title: "Mapping words to metaphors" },
  { key: "narratives", title: "Writing three directions" },
  { key: "visuals", title: "Drafting palette, type and mark" },
  { key: "quality", title: "Checking contrast, mark and words" },
] as const;

export type EngineStep = (typeof ENGINE_STEPS)[number]["key"];
