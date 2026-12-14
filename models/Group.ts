import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const groupSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", trim: true, maxlength: 1000 },
    rules: { type: String, default: "", trim: true, maxlength: 2000 },
    privacy: { type: String, enum: ["public", "private"], default: "public" },
    hue: { type: Number, default: 210, min: 0, max: 360 },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    memberCount: { type: Number, default: 1, min: 0 },
    postCount: { type: Number, default: 0, min: 0 },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

groupSchema.index({ createdAt: -1, _id: -1 });
groupSchema.index({ name: "text", description: "text" });

export type GroupDoc = InferSchemaType<typeof groupSchema> & { _id: Types.ObjectId };
export const Group = ((models.Group as Model<GroupDoc>) ?? model<GroupDoc>("Group", groupSchema)) as Model<GroupDoc>;
