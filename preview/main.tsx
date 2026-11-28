import "./shims/api";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { parseHash } from "./shims/route";
import Home from "@/app/page";
import Create from "@/app/create/page";
import Quick from "@/app/quick/page";
import Onboarding from "@/app/b/[id]/onboarding/page";
import Generate from "@/app/b/[id]/generate/page";
import Narratives from "@/app/b/[id]/narratives/page";
import Overview from "@/app/b/[id]/overview/page";
import Paywall from "@/app/b/[id]/paywall/page";
import Cabinet from "@/app/b/[id]/app/page";

const PAGES: Record<string, () => React.ReactNode> = {
  home: () => <Home />, create: () => <Create />, quick: () => <Quick />, onboarding: () => <Onboarding />, generate: () => <Generate />,
  narratives: () => <Narratives />, overview: () => <Overview />, paywall: () => <Paywall />, app: () => <Cabinet />,
};

function App() {
  const [r, setR] = useState(parseHash());
  useEffect(() => {
    const on = () => setR(parseHash());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return (
    <>
      <div style={{ position: "fixed", right: 12, bottom: 12, zIndex: 100, background: "#19171c", color: "#fff", borderRadius: 50, padding: "6px 14px", fontSize: 12 }}>
        Preview on stub data
      </div>
      <div key={location.hash} className="min-h-screen flex flex-col">{(PAGES[r.page] ?? PAGES.home)()}</div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
