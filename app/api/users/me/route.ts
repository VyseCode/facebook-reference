import { requireUserId } from "@/lib/auth";
import { updateMe } from "@/lib/domain/auth";
import { updateProfileSchema } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function PATCH(req: Request) {
  try {
    const userId = await requireUserId();
    const body = updateProfileSchema.parse(await req.json());
    const user = await updateMe(userId, body as Record<string, unknown>);
    return ok({ user });
  } catch (err) {
    return handleError(err);
  }
}
