import { clearSessionCookie, getSessionUserId, bumpTokenVersion } from "@/lib/auth";
import { ok, handleError } from "@/lib/errors";

export async function POST() {
  try {
    const userId = await getSessionUserId();
    if (userId) await bumpTokenVersion(userId);
    await clearSessionCookie();
    return ok({ loggedOut: true });
  } catch (err) {
    return handleError(err);
  }
}
