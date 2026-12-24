import { editGroup, removeGroup } from "@/server/account/service";
import { updateGroupSchema } from "@/server/account/schemas";
import { requireSessionUser } from "@/server/auth/session";
import { readJsonBody, toErrorResponse } from "@/server/http";

const noStore = { "Cache-Control": "no-store" };

/** Renames the group or replaces its member list. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/groups/[id]">) {
  try {
    const host = await requireSessionUser(request);
    const { id } = await ctx.params;
    const patch = await readJsonBody(request, updateGroupSchema);
    return Response.json({ group: await editGroup(host.id, id, patch) }, { headers: noStore });
  } catch (error) {
    return toErrorResponse(error, "PATCH /api/groups/[id]");
  }
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/groups/[id]">) {
  try {
    const host = await requireSessionUser(request);
    const { id } = await ctx.params;
    await removeGroup(host.id, id);
    return Response.json({ deleted: true }, { headers: noStore });
  } catch (error) {
    return toErrorResponse(error, "DELETE /api/groups/[id]");
  }
}
