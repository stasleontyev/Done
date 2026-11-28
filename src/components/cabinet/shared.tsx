"use client";
import type { ReactNode } from "react";
import { Download } from "lucide-react";
import { Card } from "@/components/ui";
import type { Brief } from "@/lib/brief";
import { toBrandMd, toSkillMd } from "@/lib/brandmd";
import { toCSS, toDTCG } from "@/lib/tokens";

export function H({ children, sub, right }: { children: ReactNode; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-8 flex items-end gap-6 justify-between flex-wrap">
      <div>
        <h1 className="headline text-[44px]">{children}</h1>
        {sub && <p className="text-muted mt-2 text-[17px] max-w-[620px]">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Soon({ title, text }: { title: string; text: string }) {
  return <Card className="text-center py-16"><div className="headline text-[28px]">{title}</div><p className="text-muted mt-2">{text}</p></Card>;
}

export function download(name: string, text: string, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
}

export type ExportKind = "brand.md" | "SKILL.md" | "tokens.json" | "brand.css" | "logo.svg";

export function exportFile(b: Brief, kind: ExportKind) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const n = b.narratives.find((x) => x.id === b.selectedNarrativeId) ?? b.narratives[0];
  switch (kind) {
    case "brand.md": return download(kind, toBrandMd(b), "text/markdown");
    case "SKILL.md": return download(kind, toSkillMd(b, `${origin}/api/mcp/${b.id}`), "text/markdown");
    case "tokens.json": return download(kind, JSON.stringify(toDTCG(b), null, 2), "application/json");
    case "brand.css": return download(kind, toCSS(b), "text/css");
    case "logo.svg": return n.markSvg && download(kind, n.markSvg, "image/svg+xml");
  }
}

export function ExportButtons({ b, kinds }: { b: Brief; kinds: ExportKind[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {kinds.map((k) => (
        <button key={k} onClick={() => exportFile(b, k)} className="h-9 px-4 rounded-pill border border-line text-[14px] inline-flex items-center gap-2 hover:border-ink/40 cursor-pointer">
          <Download size={14} /> {k}
        </button>
      ))}
    </div>
  );
}

export function Chips<T extends string>({ items, value, onChange }: { items: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((x) => (
        <button key={x} onClick={() => onChange(x)} className={`h-9 px-4 rounded-pill text-[14px] border transition cursor-pointer ${value === x ? "bg-ink text-white border-ink" : "border-line hover:border-ink/40"}`}>{x}</button>
      ))}
    </div>
  );
}
