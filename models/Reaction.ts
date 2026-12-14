import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";
import { REACTION_TYPES } from "./Post";

const reactionSchema = new Schema(
  {
    postId: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: REACTION_TYPES, required: true },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

reactionSchema.index({ postId: 1, userId: 1 }, { unique: true });
reactionSchema.index({ postId: 1, type: 1 });

export type ReactionDoc = InferSchemaType<typeof reactionSchema> & { _id: Types.ObjectId };
export const Reaction = ((models.Reaction as Model<ReactionDoc>) ?? model<ReactionDoc>("Reaction", reactionSchema)) as Model<ReactionDoc>;
