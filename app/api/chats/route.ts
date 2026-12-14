import { requireUserId } from "@/lib/auth";
import { listChats } from "@/lib/domain/chats";
import { ok, handleError } from "@/lib/errors";

export async function GET() {
  try {
    const viewerId = await requireUserId();
    return ok(await listChats(viewerId));
  } catch (err) {
    return handleError(err);
  }
}
