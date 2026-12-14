import { requireUserId } from "@/lib/auth";
import { listUpcomingBirthdays } from "@/lib/domain/birthdays";
import { ok, handleError } from "@/lib/errors";

export async function GET() {
  try {
    const viewerId = await requireUserId();
    return ok(await listUpcomingBirthdays(viewerId));
  } catch (err) {
    return handleError(err);
  }
}
