import { requireUserId } from "@/lib/auth";
import { listFriends, listIncomingRequests, listOutgoingRequests } from "@/lib/domain/friends";
import { ok, handleError } from "@/lib/errors";

export async function GET() {
  try {
    const viewerId = await requireUserId();
    const [friends, incoming, outgoing] = await Promise.all([
      listFriends(viewerId),
      listIncomingRequests(viewerId),
      listOutgoingRequests(viewerId),
    ]);
    return ok({ friends, incoming, outgoing });
  } catch (err) {
    return handleError(err);
  }
}
