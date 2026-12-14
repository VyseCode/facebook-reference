import { requireUserId } from "@/lib/auth";
import { listUserPosts } from "@/lib/domain/posts";
import { objectId } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const url = new URL(req.url);
    const result = await listUserPosts(viewerId, id, url.searchParams.get("cursor"), url.searchParams.get("limit"));
    return ok(result.posts, 200, { nextCursor: result.nextCursor });
  } catch (err) {
    return handleError(err);
  }
}
