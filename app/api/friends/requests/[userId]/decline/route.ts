import { requireUserId } from "@/lib/auth";
import { respondToRequest } from "@/lib/domain/friends";
import { objectId } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function POST(_req: Request, ctx: { params: Promise<{ userId: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { userId } = await ctx.params;
    objectId.parse(userId);
    return ok(await respondToRequest(viewerId, userId, false));
  } catch (err) {
    return handleError(err);
  }
}
