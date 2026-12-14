import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const savedItemSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    kind: { type: String, enum: ["post", "listing"], required: true },
    refId: { type: Schema.Types.ObjectId, required: true },
  },
  { timestamps: true, strict: true }
);

savedItemSchema.index({ userId: 1, kind: 1, refId: 1 }, { unique: true });
savedItemSchema.index({ userId: 1, kind: 1, createdAt: -1 });

export type SavedItemDoc = InferSchemaType<typeof savedItemSchema> & { _id: Types.ObjectId };
export const SavedItem = ((models.SavedItem as Model<SavedItemDoc>) ?? model<SavedItemDoc>("SavedItem", savedItemSchema)) as Model<SavedItemDoc>;
