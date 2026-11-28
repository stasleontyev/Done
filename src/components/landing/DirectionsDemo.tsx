"use client";
import { useState } from "react";
import { Snapshots } from "@/components/brand/Snapshots";
import { mockNarratives } from "@/lib/mock";

const ns = mockNarratives("Northwind");

export function DirectionsDemo() {
  const [k, setK] = useState(0);
  return (
    <div className="rounded-[28px] bg-white shadow-soft p-3 sm:p-4">
      <div className="flex justify-center pb-3 sm:pb-4">
        <div className="inline-flex p-1 rounded-pill bg-canvas">
          {ns.map((n, i) => (
            <button key={n.id} onClick={() => setK(i)} className={`h-9 px-3 sm:px-4 rounded-pill text-[13px] sm:text-[14px] cursor-pointer transition ${k === i ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>{n.title}</button>
          ))}
        </div>
      </div>
      <Snapshots n={ns[k]} name="Northwind" />
    </div>
  );
}
