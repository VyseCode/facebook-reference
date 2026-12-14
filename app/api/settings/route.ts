import { requireUserId } from "@/lib/auth";
import { getSettings, updateSettings } from "@/lib/domain/auth";
import { settingsSchema } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function GET() {
  try {
    const viewerId = await requireUserId();
    return ok(await getSettings(viewerId));
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const viewerId = await requireUserId();
    const body = settingsSchema.parse(await req.json());
    return ok(await updateSettings(viewerId, body as Record<string, unknown>));
  } catch (err) {
    return handleError(err);
  }
}
