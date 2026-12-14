import { requireUserId } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Notification } from "@/models/Notification";
import { objectId } from "@/lib/domain/validation";
import { ok, handleError, notFound } from "@/lib/errors";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    await connectDB();
    const res = await Notification.updateOne({ _id: id, userId: viewerId }, { $set: { read: true } });
    if (res.matchedCount === 0) throw notFound("Notification not found");
    return ok({ read: true });
  } catch (err) {
    return handleError(err);
  }
}
