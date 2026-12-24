import { getManagedBill } from "@/server/bills/service";
import { readBearerToken, toErrorResponse } from "@/server/http";

export async function GET(request: Request, ctx: RouteContext<"/api/bills/[slug]/manage">) {
  try {
    const { slug } = await ctx.params;
    const payload = await getManagedBill(slug, readBearerToken(request));
    return Response.json(payload, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error, "GET /api/bills/[slug]/manage");
  }
}
