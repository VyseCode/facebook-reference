import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const eventSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: "", trim: true, maxlength: 2000 },
    hostId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    hostName: { type: String, required: true },
    location: { type: String, default: "", trim: true, maxlength: 160 },
    startsAt: { type: Date, required: true },
    hue: { type: Number, default: 210, min: 0, max: 360 },
    goingCount: { type: Number, default: 0, min: 0 },
    interestedCount: { type: Number, default: 0, min: 0 },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

eventSchema.index({ startsAt: 1, _id: 1 });
eventSchema.index({ title: "text", description: "text" });

export type EventDoc = InferSchemaType<typeof eventSchema> & { _id: Types.ObjectId };
export const EventModel = ((models.Event as Model<EventDoc>) ?? model<EventDoc>("Event", eventSchema)) as Model<EventDoc>;
