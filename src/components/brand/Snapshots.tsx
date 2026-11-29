"use client";
import type { Narrative } from "@/lib/brief";
import { cx } from "@/components/ui";

export const photoOk = (u?: string) => !!u && (u.startsWith("https://") || u.startsWith("data:image/"));

/** Moodboard of how a narrative would look: product in a device, logo on colour, logo in the world, atmosphere. */
export function Snapshots({ n, photo, status }: { n: Narrative; name: string; photo?: string; photoLoading?: boolean; status?: string }) {
  const hasPhoto = photoOk(photo);
  if (n.mockups?.length) return <Mockups n={n} photo={hasPhoto ? photo : undefined} />;
  const note = status === "mark" ? "Drawing three logo candidates with Nano Banana Pro, then the art director picks one…" : status === "mockups" ? "Rendering mockups with your logo: website, app, street, stationery…" : status?.startsWith("error") ? `Mockups failed: ${status.slice(7, 160)}` : "";
  // No template stand-ins: neutral grey until the real mockups (Gemini image model) arrive.
  const tile = "rounded-[20px] bg-[#e7e7e5] animate-pulse";
  return (
    <div className="relative">
      {note && <div className="absolute z-10 left-3 top-3 right-3 sm:right-auto rounded-pill bg-white/90 backdrop-blur shadow-soft px-4 h-9 flex items-center gap-2 text-[13px]">{!status?.startsWith("error") && <span className="size-2 rounded-full bg-ink pulse-dot" />}{note}</div>}
      <div className="grid grid-cols-2 sm:grid-cols-[1.6fr_1fr_1fr_1fr] gap-2 sm:gap-2.5">
        <div className={cx(tile, "col-span-2 sm:col-span-1 aspect-[16/10] sm:aspect-auto sm:h-[260px]")} />
        <div className={cx(tile, "aspect-[3/4] sm:aspect-auto sm:h-[260px]")} />
        <div className={cx(tile, "aspect-[3/4] sm:aspect-auto sm:h-[260px]")} />
        <div className={cx(tile, "aspect-[3/4] sm:aspect-auto sm:h-[260px] col-span-2 sm:col-span-1")} />
      </div>
    </div>
  );
}

function Img({ m, className }: { m?: { url: string; label: string }; className: string }) {
  if (!m) return null;
  return (
    <figure className={`relative overflow-hidden rounded-[20px] bg-[#e9e7e3] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={m.url} alt={m.label} className="absolute inset-0 size-full object-cover" />
      <figcaption className="absolute left-3 bottom-3 h-6 px-2.5 leading-6 rounded-pill bg-black/35 backdrop-blur text-white text-[11px]">{m.label}</figcaption>
    </figure>
  );
}

/** Generated mockups (Nano Banana Pro), laid out as a calm editorial grid. */
function Mockups({ n, photo }: { n: Narrative; photo?: string }) {
  const by = (k: string) => n.mockups!.find((m) => m.kind === k);
  const atmosphere = photo ? { url: photo, label: "Atmosphere" } : undefined;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-[1.6fr_1fr_1fr_1fr] gap-2 sm:gap-2.5">
      <Img m={by("website")} className="col-span-2 sm:col-span-1 aspect-[16/10] sm:aspect-auto sm:h-[260px]" />
      <Img m={by("poster")} className="aspect-[3/4] sm:aspect-auto sm:h-[260px]" />
      <Img m={by("stationery")} className="aspect-[3/4] sm:aspect-auto sm:h-[260px]" />
      <Img m={atmosphere} className="col-span-2 sm:col-span-1 aspect-[3/4] sm:aspect-auto sm:h-[260px]" />
    </div>
  );
}
