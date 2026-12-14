import { requireUserId } from "@/lib/auth";
import { listMemories } from "@/lib/domain/posts";
import { ok, handleError } from "@/lib/errors";

export async function GET() {
  try {
    const viewerId = await requireUserId();
    return ok(await listMemories(viewerId));
  } catch (err) {
    return handleError(err);
  }
}
