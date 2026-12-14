import { requireUserId } from "@/lib/auth";
import { rsvpEvent } from "@/lib/domain/events";
import { objectId, rsvpSchema } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const body = rsvpSchema.parse(await req.json());
    return ok(await rsvpEvent(viewerId, id, body.status));
  } catch (err) {
    return handleError(err);
  }
}
