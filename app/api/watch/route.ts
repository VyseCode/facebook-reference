import { requireUserId } from "@/lib/auth";
import { listWatch } from "@/lib/domain/posts";
import { ok, handleError } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const viewerId = await requireUserId();
    const url = new URL(req.url);
    const result = await listWatch(viewerId, url.searchParams.get("cursor"), url.searchParams.get("limit"), url.searchParams.get("category") ?? undefined);
    return ok(result.posts, 200, { nextCursor: result.nextCursor });
  } catch (err) {
    return handleError(err);
  }
}
