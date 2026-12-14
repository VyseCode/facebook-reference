import { requireUserId } from "@/lib/auth";
import { toggleSavePost } from "@/lib/domain/posts";
import { objectId } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const result = await toggleSavePost(viewerId, id);
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}
