import { model, models, Schema, Types, type InferSchemaType, type Model } from "mongoose";

const eventRsvpSchema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["going", "interested"], required: true },
    seedKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true, strict: true }
);

eventRsvpSchema.index({ eventId: 1, userId: 1 }, { unique: true });
eventRsvpSchema.index({ eventId: 1, status: 1 });

export type EventRsvpDoc = InferSchemaType<typeof eventRsvpSchema> & { _id: Types.ObjectId };
export const EventRsvp = ((models.EventRsvp as Model<EventRsvpDoc>) ?? model<EventRsvpDoc>("EventRsvp", eventRsvpSchema)) as Model<EventRsvpDoc>;
