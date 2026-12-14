import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const storySchema = new Schema(
  {
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    authorName: { type: String, required: true },
    text: { type: String, default: "", trim: true, maxlength: 200 },
    hue: { type: Number, default: 210, min: 0, max: 360 },
    seenBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
    expiresAt: { type: Date, required: true },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

storySchema.index({ authorId: 1, createdAt: -1 });
storySchema.index({ expiresAt: 1 });

export type StoryDoc = InferSchemaType<typeof storySchema> & { _id: Types.ObjectId };
export const Story = ((models.Story as Model<StoryDoc>) ?? model<StoryDoc>("Story", storySchema)) as Model<StoryDoc>;
