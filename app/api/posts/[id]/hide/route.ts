import { requireUserId } from "@/lib/auth";
import { hidePost } from "@/lib/domain/posts";
import { objectId } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    await hidePost(viewerId, id);
    return ok({ hidden: true });
  } catch (err) {
    return handleError(err);
  }
}
