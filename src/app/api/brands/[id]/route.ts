import { BriefSchema } from "@/lib/brief";
import { getBrand, putBrand } from "@/lib/db";

export async function GET(_: Request, ctx: RouteContext<"/api/brands/[id]">) {
  const { id } = await ctx.params;
  const b = await getBrand(id);
  return b ? Response.json(b) : Response.json({ error: "not found" }, { status: 404 });
}

export async function PUT(req: Request, ctx: RouteContext<"/api/brands/[id]">) {
  const { id } = await ctx.params;
  const p = BriefSchema.safeParse(await req.json());
  if (!p.success || p.data.id !== id) return Response.json({ error: "bad brief" }, { status: 400 });
  await putBrand(p.data);
  return Response.json({ ok: true });
}
