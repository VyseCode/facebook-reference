import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

export const REACTION_TYPES = ["like", "love", "haha", "wow", "sad", "angry"] as const;
export type ReactionType = (typeof REACTION_TYPES)[number];

const postSchema = new Schema(
  {
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    authorName: { type: String, required: true },
    text: { type: String, default: "", trim: true, maxlength: 2000 },
    mediaKind: { type: String, enum: ["none", "photo", "video"], default: "none" },
    mediaHue: { type: Number, default: 210, min: 0, max: 360 },
    mediaLabel: { type: String, default: "", maxlength: 120 },
    audience: { type: String, enum: ["public", "friends", "private"], default: "public" },
    feeling: { type: String, default: "", maxlength: 40 },
    groupId: { type: Schema.Types.ObjectId, ref: "Group", default: null, index: true },
    sharedFromId: { type: Schema.Types.ObjectId, ref: "Post", default: null },
    category: { type: String, default: "", maxlength: 40 }, // watch category etc.
    durationSec: { type: Number, default: 0, min: 0, max: 86400 },
    likeCount: { type: Number, default: 0, min: 0 },
    loveCount: { type: Number, default: 0, min: 0 },
    hahaCount: { type: Number, default: 0, min: 0 },
    wowCount: { type: Number, default: 0, min: 0 },
    sadCount: { type: Number, default: 0, min: 0 },
    angryCount: { type: Number, default: 0, min: 0 },
    commentCount: { type: Number, default: 0, min: 0 },
    shareCount: { type: Number, default: 0, min: 0 },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

postSchema.index({ createdAt: -1, _id: -1 });
postSchema.index({ authorId: 1, createdAt: -1, _id: -1 });
postSchema.index({ groupId: 1, createdAt: -1, _id: -1 });
postSchema.index({ audience: 1, createdAt: -1, _id: -1 });
postSchema.index({ text: "text" });

export type PostDoc = InferSchemaType<typeof postSchema> & { _id: Types.ObjectId };
export const Post = ((models.Post as Model<PostDoc>) ?? model<PostDoc>("Post", postSchema)) as Model<PostDoc>;
