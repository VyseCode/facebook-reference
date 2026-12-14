import { requireUserId } from "@/lib/auth";
import { listSavedPosts } from "@/lib/domain/posts";
import { ok, handleError } from "@/lib/errors";

export async function GET() {
  try {
    const viewerId = await requireUserId();
    return ok(await listSavedPosts(viewerId));
  } catch (err) {
    return handleError(err);
  }
}
