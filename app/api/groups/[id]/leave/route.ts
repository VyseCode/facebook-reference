import { requireUserId } from "@/lib/auth";
import { leaveGroup } from "@/lib/domain/groups";
import { objectId } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    return ok(await leaveGroup(viewerId, id));
  } catch (err) {
    return handleError(err);
  }
}
