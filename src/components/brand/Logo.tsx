"use client";
import { useState } from "react";

export function domainOf(u?: string) {
  if (!u) return "";
  return u.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].trim().toLowerCase();
}

/** A company's logo from its own site (favicon via Google's resolver), with a letter tile as fallback. */
export function SiteLogo({ name, site, hue = "#19171c", size = 44 }: { name: string; site?: string; hue?: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const dom = domainOf(site);
  const box = { width: size, height: size, borderRadius: Math.round(size * 0.3) };
  if (!dom || failed) {
    return <span className="grid place-items-center font-semibold text-white shrink-0" style={{ ...box, background: hue, fontSize: size * 0.36 }}>{name.trim()[0]?.toUpperCase()}</span>;
  }
  return (
    <span className="bg-white ring-1 ring-black/5 grid place-items-center overflow-hidden shrink-0" style={box}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`https://www.google.com/s2/favicons?domain=${dom}&sz=128`} alt={`${name} logo`} width={size * 0.62} height={size * 0.62}
        style={{ width: size * 0.62, height: size * 0.62 }} className="object-contain"
        onError={() => setFailed(true)} onLoad={(e) => { if (e.currentTarget.naturalWidth <= 16) setFailed(true); }} />
    </span>
  );
}
