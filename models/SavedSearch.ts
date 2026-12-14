import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const savedSearchSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    query: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, default: "", maxlength: 40 },
    maxPriceMinor: { type: Number, default: 0, min: 0 },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true, strict: true }
);

savedSearchSchema.index({ userId: 1, createdAt: -1 });

export type SavedSearchDoc = InferSchemaType<typeof savedSearchSchema> & { _id: Types.ObjectId };
export const SavedSearch = ((models.SavedSearch as Model<SavedSearchDoc>) ?? model<SavedSearchDoc>("SavedSearch", savedSearchSchema)) as Model<SavedSearchDoc>;
