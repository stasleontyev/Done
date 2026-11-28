// Builds a single-file static preview (dist/index.html) of the real app components on stub data.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, cpSync } from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const here = import.meta.dirname;
const tools = process.env.PREVIEW_TOOLS || "/tmp/tools/node_modules";
const shim = (f) => path.join(here, "shims", f);
const alias = {
  name: "alias",
  setup(b) {
    b.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: shim("next-navigation.ts") }));
    b.onResolve({ filter: /^next\/link$/ }, () => ({ path: shim("next-link.tsx") }));
    b.onResolve({ filter: /^ai$/ }, () => ({ path: shim("ai.ts") }));
    b.onResolve({ filter: /^nanoid$/ }, () => ({ path: shim("nanoid.ts") }));
    b.onResolve({ filter: /^\.\/llm$/ }, () => ({ path: shim("llm.ts") }));
    b.onResolve({ filter: /^@\/lib\/engine\/llm$/ }, () => ({ path: shim("llm.ts") }));
    b.onResolve({ filter: /^@\// }, (a) => b.resolve("./" + a.path.slice(2), { resolveDir: path.join(root, "src"), kind: a.kind }));
  },
};
const out = await build({
  entryPoints: [path.join(here, "main.tsx")], bundle: true, write: false, minify: true, format: "iife",
  jsx: "automatic", plugins: [alias], define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" },
  nodePaths: [path.join(root, "node_modules")], logLevel: "warning",
});
mkdirSync(path.join(here, "dist"), { recursive: true });
cpSync(path.join(root, "public", "landing"), path.join(here, "dist", "landing"), { recursive: true });
const cssOut = path.join(here, "dist", "app.css");
execFileSync(path.join(tools, ".bin", "tailwindcss"), ["-i", path.join(root, "src/app/globals.css"), "-o", cssOut, "--minify"], { cwd: root, stdio: "inherit" });
const css = readFileSync(cssOut, "utf8");
const js = out.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
writeFileSync(path.join(here, "dist", "index.html"), `<!DOCTYPE html><html lang="en" style="--font-geist:'Geist';--font-inter:'Inter'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Done preview</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400..800&family=Inter:wght@400..700&display=swap">
<style>${css}</style></head><body><div id="root"></div><script>${js}</script></body></html>`);
console.log("preview/dist/index.html", (readFileSync(path.join(here, "dist", "index.html")).length / 1024).toFixed(0), "KB");
