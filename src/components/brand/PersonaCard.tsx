"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Persona } from "@/lib/brief";
import { cx } from "@/components/ui";
import { SiteLogo, domainOf } from "./Logo";

const okPhoto = (u?: string) => !!u && (u.startsWith("https://") || u.startsWith("data:image/"));

function Portrait({ p, size, onPhoto }: { p: Persona; size: number; onPhoto?: (url: string) => void }) {
  const [url, setUrl] = useState<string | undefined>(okPhoto(p.photo) ? p.photo : undefined);
  const [busy, setBusy] = useState(false);
  const asked = useRef(false);
  useEffect(() => {
    if (url || asked.current || !onPhoto) return;
    asked.current = true;
    queueMicrotask(() => setBusy(true));
    fetch("/api/portrait", { method: "POST", body: JSON.stringify({ persona: p }) })
      .then((r) => r.json() as Promise<{ url: string | null }>)
      .then(({ url: u }) => { if (u) { setUrl(u); if (u.startsWith("https://")) onPhoto(u); } })
      .catch(() => {})
      .finally(() => setBusy(false));
  }, [url, p, onPhoto]);
  const initials = (p.person ?? p.name).split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const style = { width: size, height: size };
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img src={url} alt={p.person ?? p.name} style={style} className="rounded-[18px] object-cover shrink-0 bg-surface" />;
  return (
    <span style={{ ...style, fontSize: size * 0.3 }} className={cx("rounded-[18px] shrink-0 grid place-items-center font-medium text-ink/60 bg-gradient-to-br from-[#efece7] to-[#dcd7cf]", busy && "animate-pulse")}>
      {initials}
    </span>
  );
}

function List({ title, items }: { title: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <div>
      <div className="text-[12px] text-muted">{title}</div>
      <ul className="mt-2 space-y-1.5 text-[14px] leading-snug">
        {items.map((x) => <li key={x} className="flex gap-2"><span className="mt-[7px] size-1 rounded-full bg-ink/40 shrink-0" />{x}</li>)}
      </ul>
    </div>
  );
}

/** Persona as a portrait card: who, quote, then frustrations / goals / motivations and the brands they use. */
export function PersonaCard({ p, compact = false, onPhoto, footer }: { p: Persona; compact?: boolean; onPhoto?: (url: string) => void; footer?: React.ReactNode }) {
  const [open, setOpen] = useState(!compact);
  const meta = [p.age && `${p.age}`, p.location].filter(Boolean).join(" · ");
  const rich = !!(p.bio || p.frustrations?.length || p.motivations?.length);
  return (
    <div>
      <div className="text-[12px] text-muted pr-10">{p.name}</div>
      <div className="mt-3 flex gap-4 items-start pr-8">
        <Portrait p={p} size={compact ? 64 : 80} onPhoto={onPhoto} />
        <div className="min-w-0">
          <div className="font-semibold text-[17px] leading-tight">{p.person ?? p.name}</div>
          <div className="text-[14px] text-muted mt-0.5">{p.occupation ?? p.who}</div>
          {meta && <div className="text-[13px] text-muted mt-0.5">{meta}</div>}
          {p.tag && <span className="inline-block mt-2 px-2.5 h-6 leading-6 rounded-pill bg-ink text-white text-[11px]">{p.tag}</span>}
        </div>
      </div>
      {p.quote && <p className="mt-4 text-[17px] leading-snug">“{p.quote}”</p>}
      {open && (
        <div className="rise">
          {p.bio && <p className="mt-3 text-[14px] leading-relaxed text-muted">{p.bio}</p>}
          {!p.bio && p.pain && <p className="mt-3 text-[14px] leading-relaxed text-muted">Pain: {p.pain}</p>}
          <div className="mt-5 grid sm:grid-cols-3 gap-5">
            <List title="Frustrations" items={p.frustrations} />
            <List title="Goals" items={p.goals} />
            <List title="Motivations" items={p.motivations} />
          </div>
        </div>
      )}
      {p.brands.length > 0 && (
        <div className="mt-5">
          <div className="text-[12px] text-muted">Brands they use</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {p.brands.map((name, i) => {
              const site = p.brandSites?.[i];
              const chip = <span className="inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-pill bg-white ring-1 ring-black/5 text-[13px]"><SiteLogo name={name} site={site} size={24} />{name}</span>;
              return site
                ? <a key={name} href={`https://${domainOf(site)}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="hover:opacity-70">{chip}</a>
                : <span key={name}>{chip}</span>;
            })}
          </div>
        </div>
      )}
      <div className="mt-4 flex items-center gap-4">
        {compact && rich && (
          <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(!open); }} className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-ink cursor-pointer">
            {open ? "Less" : "Full portrait"} <ChevronDown size={14} className={cx("transition", open && "rotate-180")} />
          </button>
        )}
        {footer}
      </div>
    </div>
  );
}
