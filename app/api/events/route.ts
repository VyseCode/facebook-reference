import { requireUserId } from "@/lib/auth";
import { listEvents } from "@/lib/domain/events";
import { ok, handleError } from "@/lib/errors";

export async function GET() {
  try {
    const viewerId = await requireUserId();
    return ok(await listEvents(viewerId));
  } catch (err) {
    return handleError(err);
  }
}
