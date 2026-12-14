import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const notificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    actorId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    actorName: { type: String, default: "" },
    type: {
      type: String,
      enum: ["like", "comment", "share", "friend_request", "friend_accept", "group_post", "message", "event_rsvp", "birthday", "marketplace_match"],
      required: true,
    },
    text: { type: String, required: true, maxlength: 300 },
    link: { type: String, default: "", maxlength: 200 },
    read: { type: Boolean, default: false },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

notificationSchema.index({ userId: 1, createdAt: -1, _id: -1 });
notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

export type NotificationDoc = InferSchemaType<typeof notificationSchema> & { _id: Types.ObjectId };
export const Notification = ((models.Notification as Model<NotificationDoc>) ?? model<NotificationDoc>("Notification", notificationSchema)) as Model<NotificationDoc>;
