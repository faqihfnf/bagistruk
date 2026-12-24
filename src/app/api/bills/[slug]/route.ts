import { getPublicBill } from "@/server/bills/service";
import { toErrorResponse } from "@/server/http";

export async function GET(_request: Request, ctx: RouteContext<"/api/bills/[slug]">) {
  try {
    const { slug } = await ctx.params;
    return Response.json(await getPublicBill(slug), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error, "GET /api/bills/[slug]");
  }
}
