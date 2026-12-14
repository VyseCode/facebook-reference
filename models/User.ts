import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    bio: { type: String, default: "", trim: true, maxlength: 300 },
    city: { type: String, default: "", trim: true, maxlength: 80 },
    work: { type: String, default: "", trim: true, maxlength: 120 },
    coverHue: { type: Number, default: 210, min: 0, max: 360 },
    avatarHue: { type: Number, default: 210, min: 0, max: 360 },
    birthday: { type: String, default: "", maxlength: 10 }, // MM-DD
    joinedAt: { type: Date, default: Date.now },
    lastActiveAt: { type: Date, default: Date.now },
    tokenVersion: { type: Number, default: 0, min: 0 },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

userSchema.index({ name: "text", city: "text", work: "text" });

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: Types.ObjectId };
export const User = ((models.User as Model<UserDoc>) ?? model<UserDoc>("User", userSchema)) as Model<UserDoc>;
