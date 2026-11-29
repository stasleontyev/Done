import type { SimpleIcon } from "simple-icons";
import {
  siClaude, siCursor, siFigma, siFramer, siGithub, siGoogledrive, siLinear, siNotion, siVercel, siWebflow,
  siGooglegemini, siAnthropic, siElevenlabs, siModelcontextprotocol, siNextdotjs,
} from "simple-icons";

// Monochrome logo rows for landing v5. Connectors mirror src/components/cabinet/Integrations.tsx;
// technology is what the engine actually runs on.
type Item = { name: string; icon?: SimpleIcon };

const CONNECT: Item[] = [
  { name: "Claude", icon: siClaude }, { name: "Cursor", icon: siCursor }, { name: "ChatGPT" },
  { name: "Figma", icon: siFigma }, { name: "Framer", icon: siFramer }, { name: "Webflow", icon: siWebflow },
  { name: "GitHub", icon: siGithub }, { name: "Vercel", icon: siVercel }, { name: "Notion", icon: siNotion },
  { name: "Google Drive", icon: siGoogledrive }, { name: "Linear", icon: siLinear },
];

const TECH: Item[] = [
  { name: "Gemini", icon: siGooglegemini }, { name: "Anthropic", icon: siAnthropic }, { name: "ElevenLabs", icon: siElevenlabs },
  { name: "Model Context Protocol", icon: siModelcontextprotocol }, { name: "Flux" }, { name: "Refero" }, { name: "Are.na" },
  { name: "Next.js", icon: siNextdotjs },
];

function Row({ label, items }: { label: string; items: Item[] }) {
  return (
    <div className="grid lg:grid-cols-[200px_1fr] gap-4 lg:gap-8 items-center py-6 border-t border-black/[.07]">
      <div className="font-[family-name:var(--font-geist-mono),ui-monospace,monospace] text-[12px] text-[#8f8f8f]">{label}</div>
      <ul className="flex flex-wrap items-center gap-x-7 gap-y-4 text-[#5f5f5f]">
        {items.map((it) => (
          <li key={it.name} className="flex items-center gap-2 text-[15px] font-medium tracking-[-0.01em]">
            {it.icon && (
              <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden fill="currentColor"><path d={it.icon.path} /></svg>
            )}
            {it.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Logos() {
  return (
    <div className="border-b border-black/[.07]">
      <Row label="Connects to" items={CONNECT} />
      <Row label="Technology in use" items={TECH} />
    </div>
  );
}
