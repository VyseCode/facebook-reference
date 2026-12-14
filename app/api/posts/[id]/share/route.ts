import { requireUserId } from "@/lib/auth";
import { sharePost } from "@/lib/domain/posts";
import { objectId, shareSchema } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const body = shareSchema.parse(await req.json());
    const post = await sharePost(viewerId, id, body.text, body.audience);
    return ok({ post }, 201);
  } catch (err) {
    return handleError(err);
  }
}
