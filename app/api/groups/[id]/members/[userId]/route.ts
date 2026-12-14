import { requireUserId } from "@/lib/auth";
import { removeMember, setMemberRole } from "@/lib/domain/groups";
import { memberRoleSchema, objectId } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string; userId: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id, userId } = await ctx.params;
    objectId.parse(id);
    objectId.parse(userId);
    const body = memberRoleSchema.parse(await req.json());
    return ok(await setMemberRole(viewerId, id, userId, body.role));
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string; userId: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id, userId } = await ctx.params;
    objectId.parse(id);
    objectId.parse(userId);
    return ok(await removeMember(viewerId, id, userId));
  } catch (err) {
    return handleError(err);
  }
}
