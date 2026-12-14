import { requireUserId } from "@/lib/auth";
import { getUserById, toPublicUser } from "@/lib/domain/users";
import { getFriendshipState } from "@/lib/domain/friends";
import { objectId } from "@/lib/domain/validation";
import { ok, handleError, notFound } from "@/lib/errors";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const user = await getUserById(id);
    if (!user) throw notFound("User not found");
    const friendship = await getFriendshipState(viewerId, id);
    return ok({ user: toPublicUser(user as never), friendship: friendship.state });
  } catch (err) {
    return handleError(err);
  }
}
