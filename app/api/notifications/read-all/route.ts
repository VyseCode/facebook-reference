import { requireUserId } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Notification } from "@/models/Notification";
import { ok, handleError } from "@/lib/errors";

export async function POST() {
  try {
    const viewerId = await requireUserId();
    await connectDB();
    await Notification.updateMany({ userId: viewerId, read: false }, { $set: { read: true } });
    return ok({ readAll: true });
  } catch (err) {
    return handleError(err);
  }
}
