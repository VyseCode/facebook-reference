import { requireUserId } from "@/lib/auth";
import { markStorySeen } from "@/lib/domain/stories";
import { objectId } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    return ok(await markStorySeen(viewerId, id));
  } catch (err) {
    return handleError(err);
  }
}
