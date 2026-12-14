import { clearSessionCookie } from "@/lib/auth";
import { ok, handleError } from "@/lib/errors";

export async function POST() {
  try {
    await clearSessionCookie();
    return ok({ loggedOut: true });
  } catch (err) {
    return handleError(err);
  }
}
