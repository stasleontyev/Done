export const maxDuration = 60;

/** Speech to text via Gradium (hackathon voice partner). Body: raw 16 kHz mono WAV. Returns { text }. */
export async function POST(req: Request) {
  if (!process.env.GRADIUM_API_KEY) return Response.json({ error: "Voice input needs GRADIUM_API_KEY." }, { status: 503 });
  const audio = await req.arrayBuffer();
  if (audio.byteLength < 2000) return Response.json({ error: "Nothing recorded." }, { status: 400 });
  if (audio.byteLength > 8_000_000) return Response.json({ error: "Recording too long." }, { status: 413 });
  const lang = new URL(req.url).searchParams.get("lang") || "en";
  const r = await fetch(`https://api.gradium.ai/api/speech/asr?json_config=${encodeURIComponent(JSON.stringify({ language: lang }))}`, {
    method: "POST", headers: { "x-api-key": process.env.GRADIUM_API_KEY, "Content-Type": "audio/wav" }, body: audio, signal: AbortSignal.timeout(50000),
  });
  if (!r.ok) return Response.json({ error: `gradium asr ${r.status}: ${(await r.text()).slice(0, 160)}` }, { status: 502 });
  const parts: string[] = [];
  for (const line of (await r.text()).split("\n")) {
    if (!line.trim()) continue;
    try {
      const m = JSON.parse(line) as { type?: string; text?: string; message?: string };
      if (m.type === "text" && m.text) parts.push(m.text);
      if (m.type === "error") return Response.json({ error: m.message ?? "gradium error" }, { status: 502 });
    } catch { /* skip partial lines */ }
  }
  return Response.json({ text: parts.join(" ").replace(/\s+/g, " ").trim(), model: "gradium" });
}
