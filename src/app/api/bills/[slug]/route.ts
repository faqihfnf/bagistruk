import { requireSessionUser } from "@/server/auth/session";
import { deleteOwnedBill, getPublicBill } from "@/server/bills/service";
import { toErrorResponse } from "@/server/http";

export async function GET(_request: Request, ctx: RouteContext<"/api/bills/[slug]">) {
  try {
    const { slug } = await ctx.params;
    return Response.json(await getPublicBill(slug), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error, "GET /api/bills/[slug]");
  }
}

/** Only the owning account may delete; the private manage link alone is not enough. */
export async function DELETE(request: Request, ctx: RouteContext<"/api/bills/[slug]">) {
  try {
    const { slug } = await ctx.params;
    const host = await requireSessionUser(request);
    return Response.json(await deleteOwnedBill(slug, host.id), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error, "DELETE /api/bills/[slug]");
  }
}
