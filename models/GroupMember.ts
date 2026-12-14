import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const groupMemberSchema = new Schema(
  {
    groupId: { type: Schema.Types.ObjectId, ref: "Group", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["admin", "member"], default: "member" },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

groupMemberSchema.index({ groupId: 1, userId: 1 }, { unique: true });
groupMemberSchema.index({ userId: 1, groupId: 1 });

export type GroupMemberDoc = InferSchemaType<typeof groupMemberSchema> & { _id: Types.ObjectId };
export const GroupMember = ((models.GroupMember as Model<GroupMemberDoc>) ?? model<GroupMemberDoc>("GroupMember", groupMemberSchema)) as Model<GroupMemberDoc>;
