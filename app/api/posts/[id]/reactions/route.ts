import { requireUserId } from "@/lib/auth";
import { listReactions } from "@/lib/domain/posts";
import { objectId } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const reactions = await listReactions(viewerId, id);
    return ok(reactions);
  } catch (err) {
    return handleError(err);
  }
}
