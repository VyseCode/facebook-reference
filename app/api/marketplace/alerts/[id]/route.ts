import { requireUserId } from "@/lib/auth";
import { deleteSavedSearch } from "@/lib/domain/marketplace";
import { objectId } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    return ok(await deleteSavedSearch(viewerId, id));
  } catch (err) {
    return handleError(err);
  }
}
