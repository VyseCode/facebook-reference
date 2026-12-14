import { requireUserId } from "@/lib/auth";
import { openOrCreateChat } from "@/lib/domain/chats";
import { openChatSchema } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function POST(req: Request) {
  try {
    const viewerId = await requireUserId();
    const body = openChatSchema.parse(await req.json());
    const chat = await openOrCreateChat(viewerId, body.userId);
    return ok({ chat }, 201);
  } catch (err) {
    return handleError(err);
  }
}
