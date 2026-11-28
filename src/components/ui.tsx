"use client";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link href="/" className={cx("display text-[22px] tracking-tight flex items-center gap-1.5", className)}>
      <span className="inline-block size-3.5 rounded-full bg-ink" />
      done
    </Link>
  );
}

type BtnProps = ComponentProps<"button"> & { variant?: "primary" | "ghost" | "soft"; size?: "md" | "lg" };
export function Button({ variant = "primary", size = "md", className, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-pill font-medium transition active:scale-[.98] disabled:opacity-40 disabled:pointer-events-none cursor-pointer",
        size === "lg" ? "h-14 px-8 text-[17px]" : "h-11 px-5 text-[15px]",
        variant === "primary" && "bg-ink text-white hover:bg-black",
        variant === "soft" && "bg-surface text-ink hover:bg-line",
        variant === "ghost" && "text-ink hover:bg-surface",
        className,
      )}
    />
  );
}

export function LinkButton({ href, children, variant = "primary", size = "md", className }: { href: string; children: ReactNode; variant?: BtnProps["variant"]; size?: BtnProps["size"]; className?: string }) {
  return (
    <Link
      href={href}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-pill font-medium transition active:scale-[.98]",
        size === "lg" ? "h-14 px-8 text-[17px]" : "h-11 px-5 text-[15px]",
        variant === "primary" && "bg-ink text-white hover:bg-black",
        variant === "soft" && "bg-surface text-ink hover:bg-line",
        variant === "ghost" && "text-ink hover:bg-surface",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function Card({ className, children, ...p }: ComponentProps<"div">) {
  return (
    <div {...p} className={cx("rounded-card bg-surface p-8", className)}>
      {children}
    </div>
  );
}

export function Chip({ active, children, onClick }: { active?: boolean; children: ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "h-10 px-4 rounded-pill text-[15px] border transition cursor-pointer",
        active ? "bg-ink text-white border-ink" : "bg-white border-line hover:border-ink/40",
      )}
    >
      {children}
    </button>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <div className="text-[13px] uppercase tracking-[0.08em] text-muted mb-3">{children}</div>;
}

/** Simple placeholder mark until the logo generator lands. */
export function PlaceholderMark({ name, color, bg, size = 56 }: { name: string; color: string; bg: string; size?: number }) {
  const letter = (name.trim()[0] || "?").toUpperCase();
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-label={`${name} mark`}>
      <rect width="56" height="56" rx="16" fill={bg} />
      <circle cx="40" cy="16" r="5" fill={color} />
      <text x="26" y="38" textAnchor="middle" fontSize="28" fontWeight="800" fill={color} fontFamily="var(--font-geist), sans-serif">
        {letter}
      </text>
    </svg>
  );
}

export function GoogleFonts({ families }: { families: string[] }) {
  const q = families
    .filter(Boolean)
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;600;800`)
    .join("&");
  if (!q) return null;
  return <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?${q}&display=swap`} />;
}
