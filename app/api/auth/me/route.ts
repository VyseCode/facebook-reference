import { getSessionUserId } from "@/lib/auth";
import { getMe } from "@/lib/domain/auth";
import { ok, handleError } from "@/lib/errors";

export async function GET() {
  try {
    const id = await getSessionUserId();
    if (!id) return ok({ user: null });
    const user = await getMe(id);
    return ok({ user });
  } catch (err) {
    return handleError(err);
  }
}
