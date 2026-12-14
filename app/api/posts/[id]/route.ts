import { requireUserId } from "@/lib/auth";
import { getPostForViewer, updatePost, deletePost } from "@/lib/domain/posts";
import { objectId, updatePostSchema } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const post = await getPostForViewer(viewerId, id);
    return ok({ post });
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const body = updatePostSchema.parse(await req.json());
    const post = await updatePost(viewerId, id, body);
    return ok({ post });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    await deletePost(viewerId, id);
    return ok({ deleted: true });
  } catch (err) {
    return handleError(err);
  }
}
