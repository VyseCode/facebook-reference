import { requireUserId } from "@/lib/auth";
import { reactToPost } from "@/lib/domain/posts";
import { objectId, reactSchema } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const body = reactSchema.parse(await req.json());
    const post = await reactToPost(viewerId, id, body.type);
    return ok({ post });
  } catch (err) {
    return handleError(err);
  }
}
