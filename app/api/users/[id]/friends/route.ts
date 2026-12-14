import { requireUserId } from "@/lib/auth";
import { getFriendIds, getUsersByIds, getUserById } from "@/lib/domain/users";
import { objectId } from "@/lib/domain/validation";
import { ok, handleError, notFound } from "@/lib/errors";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const user = await getUserById(id);
    if (!user) throw notFound("User not found");
    const ids = await getFriendIds(id);
    const users = await getUsersByIds(ids);
    return ok(ids.map((fid) => users.get(fid)).filter(Boolean));
  } catch (err) {
    return handleError(err);
  }
}
