"use client";
import { useEffect, useState } from "react";
import { Lock, LockOpen } from "lucide-react";
import type { Brief } from "@/lib/brief";

// Team locking (MVP): the brand owner (admin) locks an asset so teammates can't regenerate it.
// Role is per browser, admin by default; "View as member" lets the owner see what the team sees.

const roleKey = (id: string) => `done:role:${id}`;
export type Role = "admin" | "member";

export function useRole(b: Brief): [Role, (r: Role) => void] {
  const [role, setRole] = useState<Role>("admin");
  useEffect(() => { const r = localStorage.getItem(roleKey(b.id)); if (r === "member") queueMicrotask(() => setRole("member")); }, [b.id]);
  return [role, (r) => { localStorage.setItem(roleKey(b.id), r); setRole(r); }];
}

export const isLocked = (b: Brief, key: string) => !!b.locks?.[key];

/** Next to Regenerate: "Lock asset" / "Unlock" for the admin, "Locked by admin" for members. */
export function LockControl({ b, assetKey, onLock }: { b: Brief; assetKey: string; onLock: (key: string, locked: boolean) => void }) {
  const [role, setRole] = useRole(b);
  const locked = isLocked(b, assetKey);
  return (
    <span className="inline-flex items-center gap-3">
      {role === "admin" ? (
        <button type="button" onClick={() => onLock(assetKey, !locked)} className="h-10 px-4 rounded-pill bg-white shadow-soft text-[14px] inline-flex items-center gap-2 cursor-pointer">
          {locked ? <><LockOpen size={14} /> Unlock</> : <><Lock size={14} /> Lock asset</>}
        </button>
      ) : locked ? (
        <span className="text-[13px] text-muted inline-flex items-center gap-1.5"><Lock size={13} /> Locked by admin</span>
      ) : null}
      <button type="button" onClick={() => setRole(role === "admin" ? "member" : "admin")} className="text-[12px] text-muted hover:text-ink underline underline-offset-4 decoration-line cursor-pointer">
        {role === "admin" ? "View as member" : "Back to admin"}
      </button>
    </span>
  );
}
