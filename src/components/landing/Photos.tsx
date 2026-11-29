import fs from "node:fs";
import path from "node:path";
import { Gallery } from "./Gallery";

// Hero gallery. Drop images into public/landing/gallery/ (jpg, png or webp, about 1200px wide, any aspect).
// They show in file-name order; with no images the drawn sample gallery is used.
export function Photos() {
  const dir = path.join(process.cwd(), "public/landing/gallery");
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)).sort() : [];
  if (!files.length) return <Gallery />;
  return (
    <div className="columns-2 sm:columns-3 lg:columns-5 gap-3 sm:gap-4">
      {files.map((f, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={f} src={`/landing/gallery/${f}`} alt={`Brand identity sample ${i + 1}`} loading="lazy" decoding="async" className="w-full h-auto rounded-[14px] mb-3 sm:mb-4 break-inside-avoid" />
      ))}
    </div>
  );
}
