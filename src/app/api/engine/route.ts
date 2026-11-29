import { BriefSchema } from "@/lib/brief";
import { runEngine, type Phase } from "@/lib/engine/run";

export const maxDuration = 300;

export async function POST(req: Request) {
  const q = new URL(req.url).searchParams.get("phase");
  const phase: Phase = q === "strategy" || q === "directions" ? q : "all";
  const parsed = BriefSchema.safeParse(await req.json());
  if (!parsed.success) console.error("engine: bad brief", parsed.error.message.slice(0, 500));
  if (!parsed.success) return Response.json({ error: parsed.error.message }, { status: 400 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (ev: unknown) => { try { controller.enqueue(enc.encode(JSON.stringify(ev) + "\n")); } catch { /* client gone */ } };
      // Heartbeat: mobile browsers and proxies drop streams that stay silent during long model calls.
      const beat = setInterval(() => send({ type: "ping" }), 5000);
      try {
        for await (const ev of runEngine(parsed.data, phase)) send(ev);
      } catch (e) {
        console.error(`engine ${phase} failed`, e);
        send({ type: "error", message: String(e) });
      }
      clearInterval(beat);
      try { controller.close(); } catch { /* already closed */ }
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
}
