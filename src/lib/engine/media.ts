import { experimental_generateVideo as generateVideo, generateImage, generateSpeech, generateText, gateway } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { put } from "@vercel/blob";
import { GEMINI_IMAGE_MODELS, GEMINI_RETRIES, gemini, geminiDirect } from "./gemini";

// Images: Nano Banana (Gemini image models) first, Flux as fallback. Sound: ElevenLabs Music and Sound Effects.
const IMAGE_MODELS = (process.env.IMAGE_MODELS || "google/gemini-3.1-flash-image,google/gemini-nano-banana-2.1").split(",").map((s) => s.trim()).filter(Boolean);
const FALLBACK_IMAGE = process.env.IMAGE_MODEL || "bfl/flux-2-pro";
const MUSIC_MODEL = process.env.MUSIC_MODEL || "elevenlabs/music-v2.5";
const SFX_MODEL = process.env.SFX_MODEL || "elevenlabs/sound-effects-v2";

export type Media = { url: string; model: string };

const ext = (type: string) => (type.split("/")[1] ?? "bin").replace("mpeg", "mp3").replace("jpeg", "jpg").replace("svg+xml", "svg");

/** Public Blob URL when storage is on, otherwise a data URL. */
export async function storeFile(path: string, bytes: Uint8Array, type: string): Promise<string> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      return (await put(`${path}.${ext(type)}`, Buffer.from(bytes), { access: "public", contentType: type, addRandomSuffix: false, allowOverwrite: true })).url;
    } catch { /* private store or quota: keep a data URL */ }
  }
  return `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
}

async function nanoBanana(model: string, prompt: string) {
  const r = await generateText({
    model: model.startsWith("google/") ? gateway(model) : gemini(model),
    maxRetries: GEMINI_RETRIES,
    prompt: `${prompt}\nReturn one square (1:1) image.`,
    providerOptions: { google: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio: "1:1", ...(model.includes("pro-image") ? { imageSize: "2K" as const } : {}) } } },
  });
  const f = r.files?.find((x) => x.mediaType?.startsWith("image/"));
  if (!f) throw new Error(`${model}: no image in the response`);
  return { bytes: f.uint8Array, type: f.mediaType };
}

/** One square image. Tries each Nano Banana model, then Flux. Throws with every error if all fail. */
export async function makeImage(prompt: string, path: string): Promise<Media> {
  const errors: string[] = [];
  // Direct AI Studio models first when GEMINI_API_KEY is set, then the gateway ones.
  for (const model of [...(geminiDirect() ? GEMINI_IMAGE_MODELS : []), ...IMAGE_MODELS]) {
    try {
      const { bytes, type } = await nanoBanana(model, prompt);
      return { url: await storeFile(path, bytes, type), model };
    } catch (e) { errors.push(e instanceof Error ? e.message.slice(0, 160) : String(e)); }
  }
  try {
    const { image } = await generateImage({ model: gateway.imageModel(FALLBACK_IMAGE), prompt, aspectRatio: "1:1" });
    const type = image.mediaType || "image/png";
    return { url: await storeFile(path, image.uint8Array, type), model: FALLBACK_IMAGE };
  } catch (e) {
    errors.push(e instanceof Error ? e.message.slice(0, 160) : String(e));
    throw new Error(errors.join(" | "));
  }
}

/** A short piece of audio: a music sting (sound logo) or a sound effect (UI sound). */
export async function makeSound(prompt: string, path: string, kind: "music" | "sfx", seconds: number): Promise<Media> {
  const model = kind === "music" ? MUSIC_MODEL : SFX_MODEL;
  type Opts = Record<string, Record<string, number | boolean>>;
  const options: Opts = kind === "music"
    ? { elevenlabs: { musicLengthMs: Math.round(seconds * 1000), forceInstrumental: true } }
    : { elevenlabs: { durationSeconds: seconds, promptInfluence: 0.6 } };
  const run = (providerOptions?: Opts) =>
    generateSpeech({ model: gateway.speechModel(model), text: prompt, outputFormat: "mp3", providerOptions });
  let res;
  try { res = await run(options); } catch { res = await run(); } // retry without options if the provider rejects them
  const a = res.audio;
  const type = a.mediaType || "audio/mpeg";
  return { url: await storeFile(path, a.uint8Array, type), model };
}

/* ---------- Brand voice: Gradium (hackathon voice partner) ---------- */
const GRADIUM = "https://api.gradium.ai/api";
const gh = () => ({ "x-api-key": process.env.GRADIUM_API_KEY ?? "", "Content-Type": "application/json" });

/** Designs a voice from a description, waits until it is ready, then reads the text. Falls back to a library voice. */
export async function makeBrandVoice(description: string, text: string, path: string): Promise<Media & { voiceId: string }> {
  if (!process.env.GRADIUM_API_KEY) throw new Error("no GRADIUM_API_KEY");
  let voiceId = process.env.GRADIUM_VOICE_ID || "YTpq7expH9539ERJ";
  try {
    const r = await fetch(`${GRADIUM}/voice-generator/generate`, { method: "POST", headers: gh(), body: JSON.stringify({ prompt: description.slice(0, 480), language: "en", n_samples: 1 }), signal: AbortSignal.timeout(15000) });
    if (r.ok) {
      const id = ((await r.json()) as { embeddings?: { embedding_id: string }[] }).embeddings?.[0]?.embedding_id;
      for (let i = 0; id && i < 15; i++) {
        await new Promise((res) => setTimeout(res, 2000));
        const q = await fetch(`${GRADIUM}/voice-generator/embeddings?embedding_id=${encodeURIComponent(id)}`, { headers: gh() });
        const e = ((await q.json()) as { embeddings?: { ready: boolean }[] }).embeddings?.[0];
        if (e?.ready) { voiceId = id; break; }
      }
    }
  } catch { /* keep the library voice */ }
  const t = await fetch(`${GRADIUM}/post/speech/tts`, { method: "POST", headers: gh(), body: JSON.stringify({ text, voice_id: voiceId, output_format: "wav", only_audio: true }), signal: AbortSignal.timeout(60000) });
  if (!t.ok) throw new Error(`gradium tts ${t.status}: ${(await t.text()).slice(0, 160)}`);
  const bytes = new Uint8Array(await t.arrayBuffer());
  return { url: await storeFile(path, bytes, t.headers.get("content-type") || "audio/wav"), model: "gradium", voiceId };
}

/* ---------- Video: Veo via AI Studio (GEMINI_API_KEY only; the gateway path is not wired) ---------- */
const VEO_MODELS = (process.env.VEO_MODELS || "veo-3.1-fast-generate-preview,veo-3.1-lite-generate-preview,veo-3.1-generate-preview").split(",").map((s) => s.trim()).filter(Boolean);

/** A short 16:9 clip (logo sting, intro). Needs GEMINI_API_KEY. Tries each Veo model in turn. */
export async function makeVideo(prompt: string, path: string, seconds = 4): Promise<Media> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Video needs GEMINI_API_KEY (Veo on AI Studio).");
  const google = createGoogleGenerativeAI({ apiKey: key });
  const errors: string[] = [];
  for (const model of VEO_MODELS) {
    try {
      const { video } = await generateVideo({
        model: google.video(model), prompt, aspectRatio: "16:9", duration: seconds, generateAudio: false, maxRetries: GEMINI_RETRIES,
        // Google's file URIs need the key to download.
        download: async ({ url, abortSignal }) => {
          const u = new URL(url); if (!u.searchParams.has("key")) u.searchParams.set("key", key);
          const r = await fetch(u, { headers: { "x-goog-api-key": key }, signal: abortSignal });
          if (!r.ok) throw new Error(`download ${r.status}`);
          return { data: new Uint8Array(await r.arrayBuffer()), mediaType: r.headers.get("content-type") ?? "video/mp4" };
        },
      });
      return { url: await storeFile(path, video.uint8Array, video.mediaType || "video/mp4"), model };
    } catch (e) { errors.push(`${model}: ${e instanceof Error ? e.message.slice(0, 160) : String(e)}`); }
  }
  throw new Error(errors.join(" | "));
}

/* ---------- Images with references (logos, mockups) ---------- */
type Ref = { data: Uint8Array; mediaType: string };

/** Downloads reference images (skipping any that fail), so one dead link never breaks a generation. */
export async function fetchRefs(urls: string[], max = 4): Promise<Ref[]> {
  const got = await Promise.all(urls.filter((u) => u.startsWith("https://")).slice(0, max * 2).map(async (u) => {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
      const t = r.headers.get("content-type") ?? "";
      if (!r.ok || !t.startsWith("image/") || t.includes("svg")) return null;
      const data = new Uint8Array(await r.arrayBuffer());
      return data.byteLength < 6_000_000 ? { data, mediaType: t.split(";")[0] } : null;
    } catch { return null; }
  }));
  return (got.filter(Boolean) as Ref[]).slice(0, max);
}

/** One image from a prompt plus reference images, Nano Banana Pro first. Returns raw bytes (caller stores them). */
export async function imageFrom(prompt: string, refs: Ref[], aspect: "1:1" | "16:9" | "9:16" | "4:3" | "3:4" = "1:1"): Promise<{ bytes: Uint8Array; type: string; model: string }> {
  const errors: string[] = [];
  for (const model of [...(geminiDirect() ? GEMINI_IMAGE_MODELS : []), ...IMAGE_MODELS]) {
    try {
      const r = await generateText({
        model: model.startsWith("google/") ? gateway(model) : gemini(model),
        maxRetries: GEMINI_RETRIES,
        messages: [{ role: "user", content: [...refs.map((x) => ({ type: "file" as const, data: x.data, mediaType: x.mediaType })), { type: "text" as const, text: prompt }] }],
        providerOptions: { google: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio: aspect, ...(model.includes("pro-image") ? { imageSize: "2K" as const } : {}) } } },
      });
      const f = r.files?.find((x) => x.mediaType?.startsWith("image/"));
      if (!f) throw new Error("no image in the response");
      return { bytes: f.uint8Array, type: f.mediaType, model };
    } catch (e) { errors.push(`${model}: ${e instanceof Error ? e.message.slice(0, 140) : String(e)}`); }
  }
  throw new Error(errors.join(" | "));
}
