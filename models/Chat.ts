import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const chatSchema = new Schema(
  {
    participants: [{ type: Schema.Types.ObjectId, ref: "User", required: true }],
    lastMessageAt: { type: Date, default: Date.now },
    lastMessageText: { type: String, default: "", maxlength: 300 },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

chatSchema.index({ participants: 1, lastMessageAt: -1 });

export type ChatDoc = InferSchemaType<typeof chatSchema> & { _id: Types.ObjectId };
export const Chat = ((models.Chat as Model<ChatDoc>) ?? model<ChatDoc>("Chat", chatSchema)) as Model<ChatDoc>;
