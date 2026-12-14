import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const userSettingsSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    notifyLikes: { type: Boolean, default: true },
    notifyComments: { type: Boolean, default: true },
    notifyFriendRequests: { type: Boolean, default: true },
    notifyMessages: { type: Boolean, default: true },
    notifyBirthdays: { type: Boolean, default: true },
    defaultAudience: { type: String, enum: ["public", "friends", "private"], default: "public" },
    showOnlineStatus: { type: Boolean, default: true },
  },
  { timestamps: true, strict: true }
);

export type UserSettingsDoc = InferSchemaType<typeof userSettingsSchema> & { _id: Types.ObjectId };
export const UserSettings = ((models.UserSettings as Model<UserSettingsDoc>) ?? model<UserSettingsDoc>("UserSettings", userSettingsSchema)) as Model<UserSettingsDoc>;
