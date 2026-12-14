import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const friendshipSchema = new Schema(
  {
    userA: { type: Schema.Types.ObjectId, ref: "User", required: true },
    userB: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "accepted", "declined"], default: "pending" },
    requestedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

// Canonical pair: userA < userB (string compare) enforced in service.
friendshipSchema.index({ userA: 1, userB: 1 }, { unique: true });
friendshipSchema.index({ userB: 1, status: 1, createdAt: -1 });
friendshipSchema.index({ userA: 1, status: 1, createdAt: -1 });

export type FriendshipDoc = InferSchemaType<typeof friendshipSchema> & { _id: Types.ObjectId };
export const Friendship = ((models.Friendship as Model<FriendshipDoc>) ?? model<FriendshipDoc>("Friendship", friendshipSchema)) as Model<FriendshipDoc>;
