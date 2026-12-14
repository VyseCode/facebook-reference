import { requireUserId } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Notification } from "@/models/Notification";
import { ok, handleError } from "@/lib/errors";

export async function GET() {
  try {
    const viewerId = await requireUserId();
    await connectDB();
    const [docs, unread] = await Promise.all([
      Notification.find({ userId: viewerId }).sort({ createdAt: -1, _id: -1 }).limit(50).lean(),
      Notification.countDocuments({ userId: viewerId, read: false }),
    ]);
    return ok({
      notifications: docs.map((d) => ({
        id: String(d._id),
        actorId: d.actorId ? String(d.actorId) : null,
        actorName: d.actorName,
        type: d.type,
        text: d.text,
        link: d.link,
        read: d.read,
        createdAt: new Date(d.createdAt).toISOString(),
      })),
      unreadCount: unread,
    });
  } catch (err) {
    return handleError(err);
  }
}
