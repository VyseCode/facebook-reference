import { requireUserId } from "@/lib/auth";
import { sendFriendRequest } from "@/lib/domain/friends";
import { friendRequestSchema } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function POST(req: Request) {
  try {
    const viewerId = await requireUserId();
    const body = friendRequestSchema.parse(await req.json());
    const result = await sendFriendRequest(viewerId, body.toUserId);
    return ok(result, 201);
  } catch (err) {
    return handleError(err);
  }
}
