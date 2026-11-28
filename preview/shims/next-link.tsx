import type { AnchorHTMLAttributes } from "react";
import { toHash } from "./route";
export default function Link({ href, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a {...p} href={href.startsWith("/") ? toHash(href) : href} onClick={() => window.scrollTo(0, 0)} />;
}
