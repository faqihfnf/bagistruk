import { makeDefaultPaymentMethod, removePaymentMethod } from "@/server/account/service";
import { updatePaymentMethodSchema } from "@/server/account/schemas";
import { requireSessionUser } from "@/server/auth/session";
import { readJsonBody, toErrorResponse } from "@/server/http";

const noStore = { "Cache-Control": "no-store" };

/** Makes this method the default that pre-fills step 3. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/payment-methods/[id]">) {
  try {
    const host = await requireSessionUser(request);
    const { id } = await ctx.params;
    await readJsonBody(request, updatePaymentMethodSchema);
    return Response.json({ method: await makeDefaultPaymentMethod(host.id, id) }, { headers: noStore });
  } catch (error) {
    return toErrorResponse(error, "PATCH /api/payment-methods/[id]");
  }
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/payment-methods/[id]">) {
  try {
    const host = await requireSessionUser(request);
    const { id } = await ctx.params;
    await removePaymentMethod(host.id, id);
    return Response.json({ deleted: true }, { headers: noStore });
  } catch (error) {
    return toErrorResponse(error, "DELETE /api/payment-methods/[id]");
  }
}
