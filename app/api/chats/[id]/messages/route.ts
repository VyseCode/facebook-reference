import { requireUserId } from "@/lib/auth";
import { listMessages, sendMessage } from "@/lib/domain/chats";
import { chatMessageSchema, objectId } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    return ok(await listMessages(viewerId, id));
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const body = chatMessageSchema.parse(await req.json());
    const message = await sendMessage(viewerId, id, body.text);
    return ok({ message }, 201);
  } catch (err) {
    return handleError(err);
  }
}
