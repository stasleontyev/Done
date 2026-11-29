import type { SimpleIcon } from "simple-icons";
import {
  siClaude, siCursor, siFigma, siFramer, siGithub, siGoogledrive, siLinear, siNotion, siVercel, siWebflow,
  siGooglegemini, siAnthropic, siElevenlabs, siModelcontextprotocol, siNextdotjs,
} from "simple-icons";

// Monochrome logo rows for the landing. Connectors mirror src/components/cabinet/Integrations.tsx;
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
    <div className="text-center">
      <div className="text-[14px] text-[#737373]">{label}</div>
      <ul className="mt-5 flex flex-wrap justify-center items-center gap-x-8 gap-y-4 text-[#404040]">
        {items.map((it) => (
          <li key={it.name} className="flex items-center gap-2 text-[16px] font-medium tracking-[-0.01em]">
            {it.icon && <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden fill="currentColor"><path d={it.icon.path} /></svg>}
            {it.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Logos() {
  return (
    <div className="max-w-[1000px] mx-auto space-y-12">
      <Row label="Connects to" items={CONNECT} />
      <Row label="Technology in use" items={TECH} />
    </div>
  );
}
