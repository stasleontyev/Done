"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { nanoid } from "nanoid";
import { emptyBrief } from "@/lib/mock";
import { saveBrief } from "@/lib/store";

// Starts a new brand and opens the step-by-step onboarding.
export default function Create() {
  const router = useRouter();
  useEffect(() => {
    const id = nanoid(10);
    const b = emptyBrief(id, { source: "scratch", name: "", needName: false, describe: "", website: "", files: [], moods: [], brandsYouLove: [], role: "founder", keepAssets: false, competitors: "", styleRefs: [] });
    b.draft!.step = "start";
    saveBrief(b);
    router.replace(`/b/${id}/onboarding`);
  }, [router]);
  return null;
}
