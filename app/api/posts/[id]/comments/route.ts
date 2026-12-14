import { requireUserId } from "@/lib/auth";
import { addComment, listComments } from "@/lib/domain/posts";
import { commentSchema, objectId } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const comments = await listComments(viewerId, id);
    return ok(comments);
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const body = commentSchema.parse(await req.json());
    const comment = await addComment(viewerId, id, body.text, body.parentId ?? null);
    return ok({ comment }, 201);
  } catch (err) {
    return handleError(err);
  }
}
