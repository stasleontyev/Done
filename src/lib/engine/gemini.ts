import { createGoogleGenerativeAI } from "@ai-sdk/google";

// Gemini (hackathon partner). With GEMINI_API_KEY (AI Studio, Tier 3) calls go straight to Google;
// without it they go through the Vercel AI Gateway. Model ids are written gateway-style ("google/…").
const direct = () => (process.env.GEMINI_API_KEY ? createGoogleGenerativeAI({ apiKey: process.env.GEMINI_API_KEY }) : null);

export const geminiDirect = () => !!process.env.GEMINI_API_KEY;

/** A language model for a "google/…" id: the direct Google provider when the key is set, else the gateway id. */
export function gemini(id: string) {
  const g = direct();
  return g ? g(id.replace(/^google\//, "")) : id;
}

/** Retries for Google's 429 / 503 under hackathon load. */
export const GEMINI_RETRIES = 4;

/** Image models to try directly on AI Studio, best first. Overridable with GEMINI_IMAGE_MODELS. */
export const GEMINI_IMAGE_MODELS = (process.env.GEMINI_IMAGE_MODELS || "gemini-3-pro-image,gemini-3-pro-image-preview,gemini-3.1-flash-image-preview").split(",").map((s) => s.trim()).filter(Boolean);

/** Health: which Gemini models this key can call. */
export async function geminiHealth(): Promise<string> {
  if (!process.env.GEMINI_API_KEY) return "no GEMINI_API_KEY (Gemini via AI Gateway)";
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${process.env.GEMINI_API_KEY}`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return `error ${r.status}`;
    const ids = ((await r.json()) as { models?: { name: string }[] }).models?.map((m) => m.name.replace("models/", "")) ?? [];
    const img = ids.filter((x) => x.includes("image"));
    const pro = ids.filter((x) => /gemini-3.*pro/.test(x) && !x.includes("image"));
    const veo = ids.filter((x) => x.startsWith("veo"));
    return `ok direct (${ids.length} models; pro: ${pro.slice(0, 3).join(", ") || "none"}; image: ${img.slice(0, 4).join(", ") || "none"}; veo: ${veo.slice(0, 4).join(", ") || "none"})`;
  } catch (e) { return `error: ${e instanceof Error ? e.message : e}`; }
}
