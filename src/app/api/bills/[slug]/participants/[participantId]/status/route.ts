import { hostAuthFrom } from "@/server/bills/host-auth";
import { updateStatusSchema } from "@/server/bills/schemas";
import { setParticipantStatus } from "@/server/bills/service";
import { readJsonBody, toErrorResponse } from "@/server/http";

export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/bills/[slug]/participants/[participantId]/status">
) {
  try {
    const { slug, participantId } = await ctx.params;
    const { status } = await readJsonBody(request, updateStatusSchema);
    const result = await setParticipantStatus(slug, hostAuthFrom(request), participantId, status);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error, "PATCH status");
  }
}
