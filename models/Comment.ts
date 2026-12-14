import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const commentSchema = new Schema(
  {
    postId: { type: Schema.Types.ObjectId, ref: "Post", required: true, index: true },
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    authorName: { type: String, required: true },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    parentId: { type: Schema.Types.ObjectId, ref: "Comment", default: null },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

commentSchema.index({ postId: 1, createdAt: 1, _id: 1 });

export type CommentDoc = InferSchemaType<typeof commentSchema> & { _id: Types.ObjectId };
export const Comment = ((models.Comment as Model<CommentDoc>) ?? model<CommentDoc>("Comment", commentSchema)) as Model<CommentDoc>;
