// Hash routing for the static preview: "/b/ID/narratives" <-> "#b-ID-narratives"
export const toHash = (path: string) => {
  const p = path.replace(/^\/+|\/+$/g, "");
  return p ? `#${p.replace(/\//g, "-")}` : "#home";
};
export function parseHash(): { page: string; id?: string } {
  const h = location.hash.replace(/^#/, "");
  if (!h || h === "home") return { page: "home" };
  if (h === "create" || h === "quick") return { page: h };
  const m = h.match(/^b-([A-Za-z0-9]+)-(onboarding|generate|overview|narratives|paywall|app)$/);
  return m ? { page: m[2], id: m[1] } : { page: "home" };
}
