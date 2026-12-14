import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const hiddenPostSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    postId: { type: Schema.Types.ObjectId, ref: "Post", required: true },
  },
  { timestamps: true, strict: true }
);

hiddenPostSchema.index({ userId: 1, postId: 1 }, { unique: true });

export type HiddenPostDoc = InferSchemaType<typeof hiddenPostSchema> & { _id: Types.ObjectId };
export const HiddenPost = ((models.HiddenPost as Model<HiddenPostDoc>) ?? model<HiddenPostDoc>("HiddenPost", hiddenPostSchema)) as Model<HiddenPostDoc>;
