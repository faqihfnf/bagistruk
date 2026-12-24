import { addPaymentMethod } from "@/server/account/service";
import { createPaymentMethodSchema } from "@/server/account/schemas";
import { requireSessionUser } from "@/server/auth/session";
import { readJsonBody, toErrorResponse } from "@/server/http";

export async function POST(request: Request) {
  try {
    const host = await requireSessionUser(request);
    const input = await readJsonBody(request, createPaymentMethodSchema);
    const method = await addPaymentMethod(host.id, input);
    return Response.json({ method }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error, "POST /api/payment-methods");
  }
}
