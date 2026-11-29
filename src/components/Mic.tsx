"use client";
import { useRef, useState } from "react";
import { Mic as MicIcon, Square, Loader2 } from "lucide-react";
import { cx } from "@/components/ui";

/** Downmix and resample recorded audio to 16 kHz mono 16-bit WAV, the format Gradium STT takes. */
async function toWav(blob: Blob): Promise<Blob> {
  const ctx = new AudioContext();
  const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
  await ctx.close();
  const rate = 16000;
  const off = new OfflineAudioContext(1, Math.ceil(buf.duration * rate), rate);
  const src = off.createBufferSource();
  src.buffer = buf; src.connect(off.destination); src.start();
  const pcm = (await off.startRendering()).getChannelData(0);
  const out = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const str = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF"); out.setUint32(4, 36 + pcm.length * 2, true); str(8, "WAVE"); str(12, "fmt ");
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, rate, true);
  out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); str(36, "data"); out.setUint32(40, pcm.length * 2, true);
  pcm.forEach((v, i) => out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true));
  return new Blob([out.buffer], { type: "audio/wav" });
}

/** Tap to talk: records, transcribes with Gradium, hands the text back. */
export function Mic({ onText, className, label = "Say it" }: { onText: (t: string) => void; className?: string; label?: string }) {
  const [state, setState] = useState<"idle" | "rec" | "busy">("idle");
  const [err, setErr] = useState("");
  const rec = useRef<MediaRecorder | null>(null);
  async function start() {
    setErr("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setState("busy");
        try {
          const wav = await toWav(new Blob(chunks, { type: r.mimeType }));
          const res = await fetch("/api/stt", { method: "POST", body: wav, headers: { "Content-Type": "audio/wav" } });
          const j = (await res.json()) as { text?: string; error?: string };
          if (!res.ok || j.error) throw new Error(j.error ?? "failed");
          if (j.text) onText(j.text); else setErr("Didn't catch that. Try again?");
        } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
        setState("idle");
      };
      rec.current = r; r.start(); setState("rec");
      setTimeout(() => { if (r.state === "recording") r.stop(); }, 90_000);
    } catch { setErr("Microphone is blocked. Allow it in the browser."); }
  }
  return (
    <span className={cx("inline-flex items-center gap-2", className)}>
      <button type="button" onClick={() => (state === "rec" ? rec.current?.stop() : state === "idle" && start())} disabled={state === "busy"}
        className={cx("h-9 px-3.5 rounded-pill text-[14px] inline-flex items-center gap-2 cursor-pointer transition", state === "rec" ? "bg-[#e5484d] text-white" : "bg-white shadow-soft text-ink hover:bg-surface")}>
        {state === "busy" ? <Loader2 size={15} className="animate-spin" /> : state === "rec" ? <Square size={13} fill="currentColor" /> : <MicIcon size={15} />}
        {state === "busy" ? "Transcribing…" : state === "rec" ? "Stop" : label}
      </button>
      {state === "rec" && <span className="text-[13px] text-muted">Listening… tap Stop when done</span>}
      {err && <span className="text-[13px] text-muted">{err}</span>}
    </span>
  );
}
