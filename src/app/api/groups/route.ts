import { addGroup } from "@/server/account/service";
import { createGroupSchema } from "@/server/account/schemas";
import { requireSessionUser } from "@/server/auth/session";
import { readJsonBody, toErrorResponse } from "@/server/http";

export async function POST(request: Request) {
  try {
    const host = await requireSessionUser(request);
    const input = await readJsonBody(request, createGroupSchema);
    const group = await addGroup(host.id, input);
    return Response.json({ group }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error, "POST /api/groups");
  }
}
