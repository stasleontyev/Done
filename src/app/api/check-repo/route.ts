import { z } from "zod";
import { BriefSchema } from "@/lib/brief";
import { checkContent } from "@/lib/manager";

export const maxDuration = 120;

const PICK = /(^|\/)(readme\.md|globals?\.css|tailwind\.config\.[jt]s|theme\.[jt]s|tokens?\.json|index\.html|page\.tsx|layout\.tsx|[^/]+\.css)$/i;

/** Brand manager over a public GitHub repo: reads copy and styles (README, CSS, theme, pages) and checks them. */
export async function POST(req: Request) {
  const p = z.object({ brief: BriefSchema, repo: z.string() }).safeParse(await req.json());
  if (!p.success) return Response.json({ error: p.error.message }, { status: 400 });
  const m = p.data.repo.match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/) ?? p.data.repo.match(/^([\w.-]+)\/([\w.-]+)$/);
  if (!m) return Response.json({ error: "Use owner/repo or a github.com link" }, { status: 400 });
  const [owner, repo] = [m[1], m[2].replace(/\.git$/, "")];
  const gh = (path: string) => fetch(`https://api.github.com/repos/${owner}/${repo}/${path}`, { headers: { accept: "application/vnd.github+json", ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) } });
  const meta = await gh("");
  if (!meta.ok) return Response.json({ error: "Repo not found or private" }, { status: 404 });
  const { default_branch } = (await meta.json()) as { default_branch: string };
  const tree = (await (await gh(`git/trees/${default_branch}?recursive=1`)).json()) as { tree: { path: string; type: string; size?: number }[] };
  const files = tree.tree.filter((f) => f.type === "blob" && PICK.test(f.path) && !f.path.includes("node_modules") && (f.size ?? 0) < 60_000).slice(0, 12);
  const texts = await Promise.all(files.map(async (f) => {
    const r = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${default_branch}/${f.path}`);
    return `--- ${f.path} ---\n${(await r.text()).slice(0, 6000)}`;
  }));
  const result = await checkContent(p.data.brief, texts.join("\n\n").slice(0, 60_000), `repository ${owner}/${repo}: copy and styles`);
  return Response.json({ ...result, files: files.map((f) => f.path) });
}
