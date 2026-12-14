import { requireUserId } from "@/lib/auth";
import { createGroupPost, listGroupPosts } from "@/lib/domain/groups";
import { groupPostSchema, objectId } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const url = new URL(req.url);
    const result = await listGroupPosts(viewerId, id, url.searchParams.get("cursor"), url.searchParams.get("limit"));
    return ok(result.posts, 200, { nextCursor: result.nextCursor });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const body = groupPostSchema.parse(await req.json());
    const post = await createGroupPost(viewerId, id, body);
    return ok({ post }, 201);
  } catch (err) {
    return handleError(err);
  }
}
