import type { Brief, Narrative } from "./brief";

const t = (x?: string) => (x ?? "").replace(/[.\s]+$/, "");

// Client-safe texts for brand assets: what each one is, and the prompt that regenerates it.
export const REGENERABLE = ["Overview", "Purpose", "Voice & Tone", "Logo", "Color", "Typography", "Imagery", "Sound & Voice"] as const;
export type Regenerable = (typeof REGENERABLE)[number];

/** What the asset is and why it looks like this, in plain words, from the brand's own data. */
export function describeAsset(section: string, b: Brief, n: Narrative): string {
  const m = b.matrix;
  const pal = n.palette.map((p) => `${p.name} (${p.role})`).join(", ");
  switch (section) {
    case "Overview": return `The one-page summary of ${b.name}. It comes from the direction "${n.title}" you chose: ${t(n.bigIdea)}. Everything else in this guidebook unfolds from here.`;
    case "Purpose": return `The right column of your commitment matrix. Purpose answers who your customers are (${m?.identity ?? "your audience"}), Onlyness answers what they want, Values answer what they believe. Every rule in the guidebook points back to one of these cells.`;
    case "Voice & Tone": return `How ${b.name} sounds: ${t(n.howWeSpeak)}. The do and don't pairs and the banned words are checked by the brand manager on every text an agent or a person writes.`;
    case "Logo": return `${n.markIdea ?? "The mark of the direction."} Drawn as a simple vector that reads at 24 px, in the accent or text colour of the palette. Variants and misuse rules keep it consistent across tools.`;
    case "Color": return `Four colours with fixed roles: ${pal}. Roles matter more than hex values: accent is for one action per screen, background and surface carry the calm, text keeps contrast at AA or better.`;
    case "Typography": return `${n.fonts.display} speaks, ${n.fonts.text} reads. The pair is picked from open-licence fonts to match the direction's character (${n.emotion}). The scale gives every tool the same five sizes.`;
    case "Components": return `UI building blocks rendered from your colour and type tokens, in light and dark. They change automatically when you regenerate Color or Typography.`;
    case "Positioning": return `Where ${b.name} sits on six character axes, which brands it stands next to and the words it builds from. It comes from your approved strategy; edit it there.`;
    case "Sound & Voice": return `How ${b.name} sounds when it has no words: a sound logo of about four seconds, a brand voice that reads your tagline (designed from how you speak), and a small set of UI sounds (tap, success, notify). Both come from the direction's emotion (${n.emotion}) and its values, so the brand feels the same on a screen, in a video and in a notification.`;
    case "Imagery": return `The photographic mood of ${b.name}: ${t(n.howWeLook)}. Feeling: ${n.emotion}. Use it as the reference for every photo and generated image.`;
    default: return "";
  }
}

/** The instruction we send to the model for this asset. Shown to the user and editable. */
export function defaultPrompt(section: string, b: Brief, n: Narrative): string {
  switch (section) {
    case "Overview": return `Rewrite the brand's big idea, tagline (max 6 words) and short story (3 sentences) for the direction "${n.title}". Keep it specific to ${b.name}: ${b.input.describe}. Plain words, no clichés.`;
    case "Purpose": return `Rewrite Purpose (why ${b.name} exists beyond money, max 12 words) and Onlyness (formula: "Our ___ is the only ___ that ___") so they answer the customer cells: Identity "${b.matrix?.identity}", Aims "${b.matrix?.aims}".`;
    case "Voice & Tone": return `Write the voice of ${b.name} in one sentence, specific enough to check text against, plus 3 do/don't example pairs and 6-10 words we never use. Direction: ${n.title}, emotion ${n.emotion}.`;
    case "Logo": return `Draw a logo mark for ${b.name}, direction "${n.title}": ${t(n.bigIdea)}. Look: ${t(n.howWeLook)}. Simple, bold, 1-4 shapes, readable at 24 px, no text, no gradients. Use the accent ${n.palette.find((p) => p.role === "accent")?.hex}.`;
    case "Color": return `Design a 4-colour palette for ${b.name} with roles accent, background, surface, text. Mood: ${n.emotion}. Look: ${t(n.howWeLook)}. Text on background must pass WCAG AA. Give each colour a short evocative name.`;
    case "Typography": return `Pick a display and a text font for ${b.name} that express "${n.title}" (${n.emotion}). Display for voice, text for long reading. Choose only from the open-licence catalogue.`;
    case "Sound & Voice": return `Compose a 4-second instrumental sound logo for ${b.name}, direction "${n.title}". Feeling: ${n.emotion}. Values: ${n.values.slice(0, 3).join(", ")}. A short memorable melodic motif of 3-5 notes that resolves cleanly, ${/calm|quiet|soft|warm|gentle/i.test(n.emotion) ? "soft and warm, felt piano or marimba" : "crisp and confident, synth pluck and light percussion"}, modern production, no vocals.`;
    case "Imagery": return `Editorial brand photograph for ${b.name}: ${b.input.describe}. Mood: ${n.emotion}. Visual direction: ${t(n.howWeLook)}. Natural light, real place or object, quiet composition with negative space. No text, no logos.`;
    default: return "";
  }
}

