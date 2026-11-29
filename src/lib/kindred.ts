import lib from "@/data/identity-library.json";
import type { Reference } from "./brief";

// Kindred brands come only from the curated identity library: brands with public guidelines.
// Rank: same category (tier A first), then adjacent categories, then spirit match on mood tags.

type Entry = (typeof lib.brands)[number];
export const LIB_CATEGORIES = [...new Set(lib.brands.map((b) => b.category))] as [string, ...string[]];
export const ALL_CATEGORIES = [...new Set([...LIB_CATEGORIES, ...lib.brands.flatMap((b) => b.adjacent_categories)])] as [string, ...string[]];

// Category adjacency from the library's selection rule, both ways.
const ADJ: Record<string, string[]> = { automotive: ["mobility", "industrial_aerospace"], mobility: ["automotive", "public_sector"], industrial_aerospace: ["automotive", "mobility"], saas_dev: ["fintech", "consumer_tech"], fintech: ["saas_dev"], consumer_tech: ["saas_dev", "culture"], retail_ecommerce: ["food_beverage", "consumer_tech"], food_beverage: ["retail_ecommerce", "health"], health: ["food_beverage", "public_sector"], culture: ["media"], media: ["culture"], public_sector: ["mobility", "health"] };

const words = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2);

export function toReference(e: Entry, hue = "#111111"): Reference {
  let website: string | undefined;
  try { website = new URL(e.guidelines_url).hostname.replace(/^(www|design|brand|designsystem)\./, ""); } catch { /* none */ }
  return {
    name: e.name, category: e.category.replace(/_/g, " "), take: e.rules[0] ?? e.why_it_works, hue, website,
    guidelines: e.guidelines_url, documented: Object.entries(e.documented).filter(([, v]) => v).map(([k]) => k),
  };
}

/** Ranked library brands for a business category and mood words. */
export function rankKindred(category: string, moods: string[], avoid: string[] = [], n = 10): Entry[] {
  const mood = new Set(moods.flatMap(words));
  const spirit = (e: Entry) => e.spirit_tags.filter((t) => mood.has(t.toLowerCase())).length;
  const group = (e: Entry) => (e.category === category ? 0 : ADJ[category]?.includes(e.category) ? 1 : e.adjacent_categories.includes(category) ? 2 : 3);
  return lib.brands
    .filter((e) => !avoid.includes(e.name))
    .sort((a, b) => group(a) - group(b) || (a.tier === b.tier ? 0 : a.tier === "A" ? -1 : 1) || spirit(b) - spirit(a))
    .slice(0, n);
}

/** Best-effort category guess without a model: keyword overlap with category names and brand rules. */
export function guessCategory(describe: string): string {
  const w = new Set(words(describe));
  const hints: Record<string, string[]> = {
    automotive: ["car", "cars", "auto", "tuning", "garage", "vehicle", "workshop", "motor"], mobility: ["mobility", "transport", "bike", "scooter", "taxi", "rail"],
    saas_dev: ["saas", "software", "developer", "api", "platform", "tool", "app"], fintech: ["bank", "payment", "finance", "fintech", "money", "invest"],
    food_beverage: ["coffee", "food", "restaurant", "cafe", "bakery", "drink", "roastery"], health: ["health", "clinic", "medical", "wellness", "care"],
    retail_ecommerce: ["shop", "store", "retail", "ecommerce", "fashion"], consumer_tech: ["device", "hardware", "gadget", "audio", "phone"],
    culture: ["museum", "gallery", "art", "music", "festival", "studio"], media: ["media", "magazine", "news", "podcast", "publishing"],
    public_sector: ["government", "city", "public", "civic"], industrial_aerospace: ["industrial", "aerospace", "manufacturing", "security", "engineering"],
  };
  let best = "saas_dev", score = 0;
  for (const [c, ks] of Object.entries(hints)) { const s = ks.filter((k) => w.has(k)).length; if (s > score) { best = c; score = s; } }
  return best;
}

export function libraryEntry(name: string): Entry | undefined {
  const n = name.trim().toLowerCase();
  return lib.brands.find((b) => b.name.toLowerCase() === n || b.id === n);
}
