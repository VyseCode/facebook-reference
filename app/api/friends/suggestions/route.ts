import { requireUserId } from "@/lib/auth";
import { listSuggestions } from "@/lib/domain/friends";
import { ok, handleError } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const viewerId = await requireUserId();
    const url = new URL(req.url);
    const limit = Math.min(Math.max(Number.parseInt(url.searchParams.get("limit") ?? "10", 10) || 10, 1), 50);
    return ok(await listSuggestions(viewerId, limit));
  } catch (err) {
    return handleError(err);
  }
}
