import { Types } from "mongoose";
import { connectDB } from "../db";
import { Notification } from "../../models/Notification";
import { UserSettings } from "../../models/UserSettings";
import { publish } from "../events";

const PREF_FOR_TYPE: Record<string, string> = {
  like: "notifyLikes",
  comment: "notifyComments",
  share: "notifyLikes",
  friend_request: "notifyFriendRequests",
  friend_accept: "notifyFriendRequests",
  message: "notifyMessages",
  birthday: "notifyBirthdays",
};

export async function notify(opts: {
  userId: string;
  actorId?: string;
  actorName?: string;
  type: string;
  text: string;
  link?: string;
}): Promise<void> {
  if (opts.actorId && opts.actorId === opts.userId) return;
  await connectDB();
  const prefKey = PREF_FOR_TYPE[opts.type];
  if (prefKey) {
    const settings = await UserSettings.findOne({ userId: opts.userId }).select(prefKey).lean();
    if (settings && (settings as unknown as Record<string, unknown>)[prefKey] === false) return;
  }
  await Notification.create({
    userId: new Types.ObjectId(opts.userId),
    actorId: opts.actorId ? new Types.ObjectId(opts.actorId) : null,
    actorName: opts.actorName ?? "",
    type: opts.type as "like" | "comment" | "share" | "friend_request" | "friend_accept" | "group_post" | "message" | "event_rsvp" | "birthday" | "marketplace_match",
    text: opts.text,
    link: opts.link ?? "",
  });
  publish({ type: `notification.${opts.type}`, entity: "notification", actorId: opts.actorId, payload: { userId: opts.userId } });
}
