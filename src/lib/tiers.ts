// Asset catalog by plan. Source: /mnt/project-files/brand-platform/asset-tiers.md (Basic 16, Extended +20, Full +10, 7 soon).
// Every item is visible in the cabinet; the plan decides whether it is open, locked (upgrade) or soon.

export type Plan = "basic" | "extended" | "full";
export type Tier = Plan | "soon";
export const PLANS: { id: Plan; name: string; price: number }[] = [
  { id: "basic", name: "Basic", price: 39 },
  { id: "extended", name: "Extended", price: 99 },
  { id: "full", name: "Full", price: 199 },
];
const RANK: Record<Plan, number> = { basic: 0, extended: 1, full: 2 };
export const planName = (p: Tier) => (p === "soon" ? "Soon" : PLANS.find((x) => x.id === p)!.name);

/**
 * kind: section = an existing guidebook page; text / image / sound = generated on demand by /api/catalog;
 * planned = in the plan, generator not live yet.
 */
export type Kind = "section" | "text" | "image" | "sound" | "video" | "planned";
export type CatalogItem = {
  id: string; name: string; group: Group; tier: Tier; kind: Kind;
  section?: string; // AssetSection for kind "section"
  what: string; // one line: what you get
  ask?: string; // instruction for the generator
  example?: string; // shown on a locked card, from the Northwind demo brand
  soonTier?: Plan; // for soon items: the plan it will join
};

export const GROUPS = ["Brand platform", "Verbal identity", "Visual identity", "Applications", "Partners", "Sound and video", "Coming soon"] as const;
export type Group = (typeof GROUPS)[number];

const T = (id: string, name: string, group: Group, tier: Tier, what: string, ask: string, example?: string): CatalogItem => ({ id, name, group, tier, kind: "text", what, ask, example });
const S = (id: string, name: string, group: Group, section: string, what: string): CatalogItem => ({ id, name, group, tier: "basic", kind: "section", section, what });
const I = (id: string, name: string, group: Group, tier: Tier, what: string, ask: string, example?: string): CatalogItem => ({ id, name, group, tier, kind: "image", what, ask, example });
const P = (id: string, name: string, group: Group, tier: Tier, what: string, example?: string): CatalogItem => ({ id, name, group, tier, kind: "planned", what, example });
const SOON = (id: string, name: string, why: string, soonTier: Plan): CatalogItem => ({ id, name, group: "Coming soon", tier: "soon", kind: "planned", what: why, soonTier });

export const CATALOG: CatalogItem[] = [
  // Basic: brand platform
  S("matrix", "Commitment matrix", "Brand platform", "Purpose", "Purpose, onlyness and values from your onboarding."),
  T("mission", "Mission", "Brand platform", "basic", "What you do every day, for whom, and why it matters.",
    "Write the mission statement: one sentence, then a short paragraph explaining each part. Base it on Purpose and Identity."),
  T("vision", "Vision", "Brand platform", "basic", "Where you take your customers in 5 to 10 years.",
    "Write the vision: one sentence about the world in 5 to 10 years if the brand succeeds, then 3 concrete signs that it happened. Base it on Aims and Purpose."),
  T("values", "Values in action", "Brand platform", "basic", "Each value with what it means in behaviour.",
    "For each brand value write: one line on what it means here, 2 things we do because of it, 1 thing we refuse to do because of it."),
  T("promise", "Brand promise", "Brand platform", "basic", "What every customer can count on, every time.",
    "Write the brand promise: one sentence a customer could repeat, then how the product keeps it. Base it on the pair Aims and Onlyness."),
  S("positioning", "Positioning", "Brand platform", "Positioning", "Onlyness statement and where you sit on the character maps."),
  T("messaging", "Messaging framework", "Brand platform", "basic", "Main message, three pillars with proof, per audience.",
    "Write a messaging framework as markdown: a core message, 3 pillars each with 2 proof points, then for each audience persona one adapted headline and one supporting line."),
  // Basic: verbal
  S("voice", "Voice and tone", "Verbal identity", "Voice & Tone", "Principles, tone by context, words we use and avoid."),
  T("pitch", "Tagline, pitch and boilerplate", "Verbal identity", "basic", "Tagline options, a 30 second pitch, an About paragraph.",
    "Write: 5 tagline options (max 6 words each), a 30 second elevator pitch (about 75 words), and a boilerplate 'About the company' paragraph (about 60 words)."),
  // Basic: visual
  S("logo", "Logo and rules", "Visual identity", "Logo", "Mark, variants, clear space, do and don't."),
  S("color", "Colour", "Visual identity", "Color", "Palette with roles and contrast checks."),
  S("type", "Typography", "Visual identity", "Typography", "Font pair and type scale."),
  S("photo", "Photo style", "Visual identity", "Imagery", "Photo rules and generated examples."),
  P("icons", "Icons", "Visual identity", "basic", "8 to 12 icons drawn to your tokens."),
  S("components", "UI components", "Visual identity", "Components", "Buttons, cards and inputs from your tokens."),
  // Basic: applications (SaaS profile)
  I("social", "Social posts", "Applications", "basic", "Three post layouts for your feed.",
    "A set of three square social media post designs laid out side by side, flat graphic design, using the brand palette and a short headline in the brand voice."),
  I("deck", "Presentation", "Applications", "basic", "Title and content slides.",
    "A 16:9 presentation title slide and one content slide side by side, clean layout, brand palette, the company name as the title."),
  T("signature", "Email signature", "Applications", "basic", "Signature in plain text and HTML.",
    "Write an email signature for the founder: a plain-text version and an HTML version that uses only the brand colours and fonts, with name, role, company, website and one short line in the brand voice."),
  // Extended: platform and voice
  T("manifesto", "Manifesto", "Brand platform", "extended", "What you believe, said out loud.",
    "Write the brand manifesto: 8 to 12 short lines, first person plural, plain words, ending with the tagline.",
    "We think money should be quiet. We think freelancers deserve a plan, not a lecture…"),
  T("archetype", "Personality and archetype", "Brand platform", "extended", "Archetype, traits and how they show up.",
    "Name the primary and secondary brand archetype with reasons from the character axes, then 5 personality traits each with 'this, not that'.",
    "Primary archetype: the Sage. Calm, not cold. Clear, not clinical…"),
  T("vocabulary", "Vocabulary and guardrails", "Verbal identity", "extended", "Glossary, banned words and clichés to avoid.",
    "Write a vocabulary guide: 12 preferred terms with the word to avoid instead, a banned list including clichés, and a short glossary of product terms.",
    "Say 'get paid', not 'monetise'. Say 'plan', not 'optimise'…"),
  T("writing", "Writing rules", "Verbal identity", "extended", "Numbers, dates, capitals, emoji, punctuation.",
    "Write house writing rules: numbers, dates, currency, capitalisation of headings and buttons, emoji, exclamation marks, lists. Give an example for each.",
    "Sentence case for buttons: 'Send invoice'. Dates: 3 March 2027…"),
  T("templates", "Text templates", "Verbal identity", "extended", "Press release, newsletter, support replies.",
    "Write three text templates in the brand voice with placeholders in square brackets: a short press release, a monthly newsletter, and 3 support replies (refund, bug, feature request).",
    "Subject: Your [month] plan is ready. Hi [name], here is where you stand…"),
  I("illustration", "Illustrations", "Visual identity", "extended", "An illustration style with examples.",
    "Three spot illustrations in one consistent flat style, brand palette only, simple shapes, about the product's world.", "Three spot illustrations in the Dawn palette."),
  { id: "logo-motion", name: "Logo animation", group: "Visual identity", tier: "extended", kind: "video", what: "A 4 second logo sting made with Veo.", example: "Mark draws in over 1.2 s, dot lands last.",
    ask: "A 4 second logo animation sting for a brand: the logo mark builds itself from simple geometric shapes on a plain background in the brand colours, then settles in the centre with the company name. Smooth, minimal motion design, no other text." },
  P("dataviz", "Data visualisation", "Visual identity", "extended", "A chart theme from your tokens.", "Series colours: Dawn, Night, Haze."),
  P("presskit", "Press kit", "Partners", "extended", "Logo, photos, boilerplate and contacts in one zip.", "northwind-press-kit.zip"),
  T("cobrand", "Co-branding rules", "Partners", "extended", "How your logo sits next to a partner's.",
    "Write co-branding rules: lockup layouts (side by side, stacked), spacing, size balance, which version of the logo to use on partner colours, and 3 don'ts.",
    "Partner logos sit at equal optical height, divided by a 1 px rule…"),
  ...([
    ["newsletter", "Email newsletter", "An email newsletter layout on a laptop screen"],
    ["landing", "Landing page", "A marketing landing page on a laptop screen"],
    ["banners", "Ad banners", "A set of three web ad banners of different sizes"],
    ["appstore", "App Store screenshots", "Three App Store screenshots of a mobile app side by side"],
    ["transactional", "Transactional emails", "A receipt email and a welcome email on a phone"],
    ["webinar", "Webinar slides", "A webinar title slide on a monitor"],
    ["stand", "Conference stand", "A trade show booth with a backdrop and a counter, photographed in a hall"],
    ["merch", "Merch", "A t-shirt and a hoodie with the logo, photographed flat lay"],
    ["stickers", "Sticker pack", "A sheet of die-cut stickers with the logo and short phrases"],
    ["card", "Business card", "Business cards front and back on a desk"],
  ] as const).map(([id, name, ask]) => I(id, name, "Applications", "extended", "Photo-real mockup and print-ready layout.", `${ask}. Photo-realistic mockup, brand palette, the company logo or name visible.`, `${name} mockup for Northwind.`)),
  // Full: sound and video
  { ...S("sound-logo", "Sound logo and UI sounds", "Sound and video", "Sound & Voice", "A 2 to 4 s sound logo and interface sounds."), tier: "full", example: "4 s, two rising notes, Dawn." },
  { ...S("voice-tts", "Brand voice", "Sound and video", "Sound & Voice", "A synthetic voice that reads your copy."), tier: "full", example: "Warm, low, unhurried. Reads the manifesto." },
  { id: "jingle", name: "Jingle", group: "Sound and video", tier: "full", kind: "sound", what: "A short brand melody in a few styles.", ask: "A 15 second instrumental brand jingle", example: "15 s, piano and soft synth." },
  { id: "music", name: "Background music", group: "Sound and video", tier: "full", kind: "sound", what: "Loops for videos and podcasts.", ask: "A 30 second calm instrumental background loop for product videos and podcasts", example: "30 s loop, 84 bpm." },
  { id: "intro", name: "Video intro", group: "Sound and video", tier: "full", kind: "video", what: "An 8 second clip that opens your videos, made with Veo.", example: "Logo first frame, Dawn light sweep.",
    ask: "An 8 second cinematic intro for a brand video: a calm scene from the company's world in the brand palette, slow camera move, ending on a clean frame of plain background colour ready for the logo. No text." },
  P("promo", "Promo video", "Sound and video", "full", "A 15 to 30 s promo from a script.", "Script: 'Your month, planned in one screen.'"),
  P("demo-video", "Product demo video", "Sound and video", "full", "A walkthrough of your product.", "60 s screen recording with captions."),
  P("explainer", "Explainer", "Sound and video", "full", "An animated explainer.", "45 s, three scenes."),
  P("animated-social", "Animated social posts", "Sound and video", "full", "Motion versions of your posts.", "6 s loops for Reels and Stories."),
  // Soon
  SOON("grids", "Grids and layout", "AI does not hold modular grids well yet.", "extended"),
  SOON("supergraphics", "Supergraphics and patterns", "Quality is uneven and needs a human check.", "extended"),
  SOON("architecture", "Brand architecture", "Only needed by companies with several products.", "full"),
  SOON("naming", "Naming and product names", "Needs trademark checks.", "full"),
  SOON("localisation", "Tone localisation", "Needs a native speaker to review.", "full"),
  SOON("mascot", "Mascot", "Characters drift between generations.", "full"),
  SOON("governance", "Governance", "Needs teams and roles.", "full"),
];

export type Status = "open" | "locked" | "soon";
export function statusOf(item: CatalogItem, plan: Plan): Status {
  if (item.tier === "soon") return "soon";
  return RANK[item.tier] <= RANK[plan] ? "open" : "locked";
}
export const nextPlanFor = (item: CatalogItem): Plan | undefined => (item.tier === "soon" ? item.soonTier : item.tier);
export const catalogItem = (id: string) => CATALOG.find((x) => x.id === id);

/** Number of assets open on a plan (soon items excluded). */
export const assetCount = (p: Plan) => CATALOG.filter((i) => i.tier !== "soon" && RANK[i.tier] <= RANK[p]).length;
