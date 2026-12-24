import { setReminderTone } from "@/server/account/service";
import { updateSettingsSchema } from "@/server/account/schemas";
import { requireSessionUser } from "@/server/auth/session";
import { readJsonBody, toErrorResponse } from "@/server/http";

export async function PATCH(request: Request) {
  try {
    const host = await requireSessionUser(request);
    const { reminderTone } = await readJsonBody(request, updateSettingsSchema);
    await setReminderTone(host.id, reminderTone);
    return Response.json({ reminderTone }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error, "PATCH /api/settings");
  }
}
