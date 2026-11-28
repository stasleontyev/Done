import { generateImage, generateSpeech, generateText, gateway } from "ai";
import { put } from "@vercel/blob";

// Images: Nano Banana (Gemini image models) first, Flux as fallback. Sound: ElevenLabs Music and Sound Effects.
const IMAGE_MODELS = (process.env.IMAGE_MODELS || "google/gemini-3.1-flash-image,google/gemini-nano-banana-2.1").split(",").map((s) => s.trim()).filter(Boolean);
const FALLBACK_IMAGE = process.env.IMAGE_MODEL || "bfl/flux-2-pro";
const MUSIC_MODEL = process.env.MUSIC_MODEL || "elevenlabs/music-v2.5";
const SFX_MODEL = process.env.SFX_MODEL || "elevenlabs/sound-effects-v2";

export type Media = { url: string; model: string };

const ext = (type: string) => (type.split("/")[1] ?? "bin").replace("mpeg", "mp3").replace("jpeg", "jpg");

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
    model: gateway(model),
    prompt: `${prompt}\nReturn one square (1:1) image.`,
    providerOptions: { google: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio: "1:1" } } },
  });
  const f = r.files?.find((x) => x.mediaType?.startsWith("image/"));
  if (!f) throw new Error(`${model}: no image in the response`);
  return { bytes: f.uint8Array, type: f.mediaType };
}

/** One square image. Tries each Nano Banana model, then Flux. Throws with every error if all fail. */
export async function makeImage(prompt: string, path: string): Promise<Media> {
  const errors: string[] = [];
  for (const model of IMAGE_MODELS) {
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
