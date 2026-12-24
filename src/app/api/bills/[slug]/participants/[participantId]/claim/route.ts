import { claimPaymentSchema } from "@/server/bills/schemas";
import { claimPayment } from "@/server/bills/service";
import { readJsonBody, toErrorResponse } from "@/server/http";

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/bills/[slug]/participants/[participantId]/claim">
) {
  try {
    const { slug, participantId } = await ctx.params;
    const { proofImageKey } = await readJsonBody(request, claimPaymentSchema);
    const result = await claimPayment(slug, participantId, proofImageKey);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error, "POST claim");
  }
}
