import { Types } from "mongoose";
import { connectDB } from "../db";
import { EventModel } from "../../models/Event";
import { EventRsvp } from "../../models/EventRsvp";
import { getUsersByIds } from "./users";
import { publish } from "../events";
import { notFound } from "../errors";
import type { EventDTO } from "./types";

export async function listEvents(viewerId: string): Promise<EventDTO[]> {
  await connectDB();
  const docs = await EventModel.find({ startsAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } })
    .sort({ startsAt: 1 })
    .limit(50)
    .lean();
  if (docs.length === 0) return [];
  const rsvps = await EventRsvp.find({ eventId: { $in: docs.map((d) => d._id) }, userId: viewerId }).lean();
  const mine = new Map(rsvps.map((r) => [String(r.eventId), r.status as "going" | "interested"]));
  return docs.map((d) => ({
    id: String(d._id),
    title: d.title,
    description: d.description,
    hostId: String(d.hostId),
    hostName: d.hostName,
    location: d.location,
    startsAt: new Date(d.startsAt).toISOString(),
    hue: d.hue,
    goingCount: d.goingCount,
    interestedCount: d.interestedCount,
    myRsvp: mine.get(String(d._id)) ?? null,
  }));
}

export async function rsvpEvent(viewerId: string, eventId: string, status: "going" | "interested") {
  await connectDB();
  const ev = await EventModel.findById(eventId).lean();
  if (!ev) throw notFound("Event not found");
  const existing = await EventRsvp.findOne({ eventId, userId: viewerId }).lean();
  if (existing) {
    if (existing.status === status) {
      await EventRsvp.deleteOne({ _id: existing._id });
      await EventModel.updateOne({ _id: eventId }, { $inc: { [status === "going" ? "goingCount" : "interestedCount"]: -1 } });
      publish({ type: "event.rsvp_removed", entity: "event", entityId: eventId, actorId: viewerId });
      return { myRsvp: null };
    }
    await EventRsvp.updateOne({ _id: existing._id }, { $set: { status } });
    await EventModel.updateOne(
      { _id: eventId },
      { $inc: { [existing.status === "going" ? "goingCount" : "interestedCount"]: -1, [status === "going" ? "goingCount" : "interestedCount"]: 1 } }
    );
  } else {
    await EventRsvp.create({ eventId: new Types.ObjectId(eventId), userId: new Types.ObjectId(viewerId), status });
    await EventModel.updateOne({ _id: eventId }, { $inc: { [status === "going" ? "goingCount" : "interestedCount"]: 1 } });
  }
  publish({ type: "event.rsvp", entity: "event", entityId: eventId, actorId: viewerId });
  return { myRsvp: status };
}

export async function listEventAttendees(viewerId: string, eventId: string) {
  await connectDB();
  const ev = await EventModel.findById(eventId).select("_id").lean();
  if (!ev) throw notFound("Event not found");
  const docs = await EventRsvp.find({ eventId }).sort({ createdAt: -1 }).limit(100).lean();
  const users = await getUsersByIds(docs.map((d) => String(d.userId)));
  return docs.map((d) => ({
    user: users.get(String(d.userId)) ?? null,
    status: d.status,
  }));
}
