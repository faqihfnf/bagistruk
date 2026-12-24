import { requireSessionUser } from "@/server/auth/session";
import { createBillSchema } from "@/server/bills/schemas";
import { createBill } from "@/server/bills/service";
import { readJsonBody, toErrorResponse } from "@/server/http";

export async function POST(request: Request) {
  try {
    const host = await requireSessionUser(request);
    const input = await readJsonBody(request, createBillSchema);
    const { slug, hostToken } = await createBill(input, host.id);
    return Response.json({ slug, hostToken }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error, "POST /api/bills");
  }
}
