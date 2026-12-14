import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const messageSchema = new Schema(
  {
    chatId: { type: Schema.Types.ObjectId, ref: "Chat", required: true, index: true },
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    senderName: { type: String, required: true },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    readBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

messageSchema.index({ chatId: 1, createdAt: 1, _id: 1 });

export type MessageDoc = InferSchemaType<typeof messageSchema> & { _id: Types.ObjectId };
export const Message = ((models.Message as Model<MessageDoc>) ?? model<MessageDoc>("Message", messageSchema)) as Model<MessageDoc>;
