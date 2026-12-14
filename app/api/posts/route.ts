import { requireUserId } from "@/lib/auth";
import { createPost } from "@/lib/domain/posts";
import { createPostSchema } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function POST(req: Request) {
  try {
    const viewerId = await requireUserId();
    const body = createPostSchema.parse(await req.json());
    const post = await createPost(viewerId, body);
    return ok({ post }, 201);
  } catch (err) {
    return handleError(err);
  }
}
