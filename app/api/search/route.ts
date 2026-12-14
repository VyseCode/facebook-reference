import { requireUserId } from "@/lib/auth";
import { globalSearch } from "@/lib/domain/search";
import { ok, handleError } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const viewerId = await requireUserId();
    const url = new URL(req.url);
    const q = url.searchParams.get("q") ?? "";
    const type = url.searchParams.get("type") ?? "all";
    return ok(await globalSearch(viewerId, q, type));
  } catch (err) {
    return handleError(err);
  }
}
