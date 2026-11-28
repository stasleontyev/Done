"use client";
import { useEffect, useState } from "react";
import { Button, cx } from "@/components/ui";
import type { Brief } from "@/lib/brief";
import { H } from "./shared";

type Role = "Owner" | "Admin" | "Editor" | "Viewer";
type Member = { email: string; name?: string; role: Role; status: "active" | "invited" };

const ROLES: { r: Role; d: string }[] = [
  { r: "Admin", d: "Everything, including billing and members" },
  { r: "Editor", d: "Edits assets and rules, runs tools and checks" },
  { r: "Viewer", d: "Reads the guidebook, runs brand checks" },
];

const KEY = (id: string) => `done:team:${id}`;

export function Team({ b }: { b: Brief }) {
  const [members, setMembers] = useState<Member[]>([{ email: "you", name: "You", role: "Owner", status: "active" }]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("Editor");
  const [link, setLink] = useState(false);
  useEffect(() => {
    try { const v = localStorage.getItem(KEY(b.id)); if (v) { const parsed = JSON.parse(v); queueMicrotask(() => setMembers(parsed)); } } catch { /* ignore */ }
  }, [b.id]);
  const save = (m: Member[]) => { setMembers(m); try { localStorage.setItem(KEY(b.id), JSON.stringify(m)); } catch { /* ignore */ } };

  function invite() {
    const list = email.split(/[,\s]+/).map((e) => e.trim()).filter((e) => /@/.test(e) && !members.some((m) => m.email === e));
    if (!list.length) return;
    save([...members, ...list.map((e) => ({ email: e, role, status: "invited" as const }))]);
    setEmail("");
  }

  return (
    <>
      <H sub={`People who build ${b.name} with you. Everyone works from the same guidebook and the same rules.`}>Team</H>

      <section className="rounded-[28px] bg-white shadow-soft p-7">
        <div className="font-semibold">Invite people</div>
        <div className="mt-4 flex gap-2 flex-wrap">
          <input value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && invite()} placeholder="name@company.com, another@company.com"
            className="flex-1 min-w-[240px] h-12 px-5 rounded-pill border border-line focus:border-ink outline-none" />
          <select value={role} onChange={(e) => setRole(e.target.value as Role)} className="h-12 px-4 rounded-pill border border-line bg-white outline-none cursor-pointer">
            {ROLES.map((x) => <option key={x.r}>{x.r}</option>)}
          </select>
          <Button className="h-12" onClick={invite} disabled={!/@/.test(email)}>Send invites</Button>
        </div>
        <div className="mt-4 flex items-center gap-3 text-[14px]">
          <button onClick={() => setLink(!link)} className={cx("w-10 h-6 rounded-full p-0.5 flex transition cursor-pointer", link ? "bg-ink justify-end" : "bg-line justify-start")}><span className="size-5 rounded-full bg-white" /></button>
          <span>Invite link for anyone at your company domain {link && <span className="text-muted">· done.ceo/join/{b.id}</span>}</span>
        </div>
      </section>

      <section className="mt-6 rounded-[28px] bg-white shadow-soft divide-y divide-line">
        {members.map((m, i) => (
          <div key={m.email} className="p-5 flex items-center gap-4">
            <span className="size-10 rounded-full bg-surface grid place-items-center font-semibold text-[14px]">{(m.name ?? m.email)[0].toUpperCase()}</span>
            <div className="flex-1 min-w-0">
              <div className="truncate">{m.name ?? m.email}</div>
              <div className="text-[13px] text-muted">{m.status === "invited" ? "Invitation sent" : "Active"}</div>
            </div>
            {m.role === "Owner" ? <span className="text-[14px] text-muted">Owner</span> : (
              <>
                <select value={m.role} onChange={(e) => save(members.map((x, j) => (j === i ? { ...x, role: e.target.value as Role } : x)))} className="h-9 px-3 rounded-pill border border-line bg-white text-[14px] cursor-pointer">
                  {ROLES.map((x) => <option key={x.r}>{x.r}</option>)}
                </select>
                <button onClick={() => save(members.filter((_, j) => j !== i))} className="text-[14px] text-muted hover:text-ink cursor-pointer">Remove</button>
              </>
            )}
          </div>
        ))}
      </section>

      <section className="mt-6 grid sm:grid-cols-3 gap-3">
        {ROLES.map((x) => <div key={x.r} className="rounded-[20px] bg-surface p-5"><div className="font-semibold">{x.r}</div><div className="text-[14px] text-muted mt-1">{x.d}</div></div>)}
      </section>
      <p className="mt-6 text-[13px] text-muted">Hackathon build: invitations are stored in this browser and no email is sent.</p>
    </>
  );
}
