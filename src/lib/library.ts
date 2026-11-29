import type { AssetRecord, Brief, Narrative } from "./brief";
import { defaultPrompt } from "./assetText";

// Asset storage: every generated asset becomes a record with metadata, and every change a new version.
// Records live with the brand (saved to Blob with it), so search works the same in the app, MCP and on other devices.

const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const hosted = (u?: string) => (u && u.startsWith("https://") ? u : undefined);
const uniq = (xs: (string | undefined)[]) => [...new Set(xs.filter(Boolean).map((x) => x!.toLowerCase().trim()))];

type Draft = Omit<AssetRecord, "id" | "slot" | "createdAt" | "version" | "fp" | "source"> & { key: string; source?: AssetRecord["source"] };

function fromDirection(b: Brief, n: Narrative): Draft[] {
  const base = [n.title, n.emotion, ...n.values];
  const prompt = (s: string) => b.prompts?.[s] ?? defaultPrompt(s, b, n);
  const out: Draft[] = [
    { key: "strategy", type: "strategy", name: `${n.title}: big idea`, data: `${n.tagline}\n${n.bigIdea}\n${n.story}`, tags: uniq([...base, "idea", "story", "tagline"]), prompt: prompt("Overview") },
    { key: "voice", type: "voice", name: `${n.title}: voice`, data: n.howWeSpeak, tags: uniq([...base, "tone of voice", "copy", "writing"]), prompt: prompt("Voice & Tone") },
    { key: "palette", type: "palette", name: `${n.title}: palette`, data: n.palette.map((p) => `${p.hex} ${p.name} ${p.role}`).join("\n"), tags: uniq([...base, "color", "palette", ...n.palette.map((p) => p.name)]), prompt: prompt("Color") },
    { key: "typography", type: "typography", name: `${n.title}: ${n.fonts.display} / ${n.fonts.text}`, data: `${n.fonts.display}\n${n.fonts.text}`, tags: uniq([...base, "type", "font", n.fonts.display, n.fonts.text]), prompt: prompt("Typography") },
  ];
  if (n.lockupSvg) out.push({ key: "lockup", type: "logo", name: `${b.name} logo · ${n.title}`, data: n.lockupSvg, tags: uniq([...base, "logo", "lockup", "wordmark", "svg"]), prompt: prompt("Logo") });
  if (n.markSvg) out.push({ key: "logo", type: "logo", name: `${b.name} mark · ${n.title}`, data: n.markSvg, tags: uniq([...base, "logo", "mark", "svg"]), prompt: prompt("Logo") });
  for (const m of n.mockups ?? []) if (hosted(m.url)) out.push({ key: `mockup:${m.kind}`, type: "image", name: `${n.title}: ${m.label}`, url: m.url, data: m.model, tags: uniq([...base, "mockup", m.kind, m.label]) });
  for (const sd of n.sounds ?? []) if (hosted(sd.url)) out.push({ key: `sound:${sd.id}`, type: "sound", name: `${n.title}: ${sd.name}`, url: sd.url, data: sd.model, tags: uniq([...base, "sound", "audio", sd.kind === "logo" ? "sound logo" : sd.kind === "voice" ? "brand voice" : "ui sound", sd.name]), prompt: sd.prompt });
  if (hosted(n.photo)) out.push({ key: "image", type: "image", name: `${n.title}: atmosphere`, url: n.photo, tags: uniq([...base, "photo", "imagery", "mood"]), prompt: prompt("Imagery") });
  // Catalog assets generated in the cabinet (they belong to the chosen direction).
  if (b.selectedNarrativeId === n.id) for (const [id, x] of Object.entries(b.extras ?? {})) {
    if (x.md) out.push({ key: `extra:${id}`, type: "copy", name: `${n.title}: ${id}`, data: x.md, tags: uniq([...base, id, "guidebook"]), source: "tools" });
    (x.urls ?? (x.url ? [{ url: x.url, label: id }] : [])).forEach((u, i) => { if (hosted(u.url)) out.push({ key: `extra:${id}:${i}`, type: "image", name: `${n.title}: ${id} · ${u.label}`, url: u.url, data: x.model, tags: uniq([...base, id, u.label]), source: "tools" }); });
  }
  if (n.keywords?.length) out.push({ key: "keywords", type: "copy", name: `${n.title}: keywords`, data: n.keywords.join(", "), tags: uniq([...base, "keywords", ...n.keywords]) });
  return out;
}

function fromStrategy(b: Brief): Draft[] {
  const out: Draft[] = [];
  if (b.matrix) out.push({ key: "matrix", type: "strategy", name: "Commitment matrix", data: Object.entries(b.matrix).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`).join("\n"), tags: uniq(["matrix", "strategy", "purpose", "onlyness", "values", ...b.matrix.values]), source: "onboarding" });
  for (const p of b.personas.length ? b.personas : b.draft?.chosenAudiences ?? []) {
    out.push({ key: `persona:${p.name}`, type: "portrait", name: `${p.person ?? p.name} · ${p.name}`, url: hosted(p.photo), data: [p.occupation ?? p.who, p.quote].filter(Boolean).join("\n"), tags: uniq(["persona", "audience", "portrait", p.name, p.occupation, p.location, ...p.brands]), source: "onboarding" });
  }
  return out;
}

/** Fold the brand's current state into its library: new content in a slot becomes a new version; nothing is ever dropped. */
export function syncLibrary(b: Brief): Brief {
  // Once a direction is chosen, the library holds only that direction (plus the strategy); the others are left out.
  const sel = b.selectedNarrativeId;
  const before = b.library ?? [];
  const lib = sel ? before.filter((r) => !r.directionId || r.directionId === sel) : [...before];
  const dirs = sel ? b.narratives.filter((n) => n.id === sel) : b.narratives;
  const drafts: { d: Draft; n?: Narrative }[] = [
    ...fromStrategy(b).map((d) => ({ d })),
    ...dirs.flatMap((n) => fromDirection(b, n).map((d) => ({ d, n }))),
  ];
  let changed = lib.length !== before.length;
  const now = new Date().toISOString();
  for (const { d, n } of drafts) {
    const slot = `${d.key}${n ? `@${n.id}` : ""}`;
    const fp = hash(`${d.data ?? ""}|${d.url ?? ""}`);
    const versions = lib.filter((r) => r.slot === slot);
    if (versions.some((r) => r.fp === fp)) continue;
    changed = true;
    const { key: _key, source, ...rest } = d;
    void _key;
    lib.push({
      ...rest, id: `${slot}#${versions.length + 1}`, slot, fp, createdAt: now, version: versions.length + 1,
      direction: n?.title, directionId: n?.id, source: source ?? (versions.length ? "regenerated" : "engine"),
    });
  }
  return changed ? { ...b, library: lib } : b;
}

export const TYPE_LABEL: Record<AssetRecord["type"], string> = {
  logo: "Logo", palette: "Palette", typography: "Typography", voice: "Voice", image: "Image", portrait: "Persona", strategy: "Strategy", copy: "Copy", tokens: "Tokens", sound: "Sound",
};

/** Plain search over name, type, tags, direction and prompt. All words must match. */
export function searchLibrary(lib: AssetRecord[], q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return lib;
  return lib.filter((r) => {
    const hay = [r.name, TYPE_LABEL[r.type], r.type, r.direction, r.prompt, r.data?.slice(0, 400), ...r.tags].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
