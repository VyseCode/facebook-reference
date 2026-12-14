import { Types } from "mongoose";
import { connectDB } from "../db";
import { Story } from "../../models/Story";
import { User } from "../../models/User";
import { getFriendIds, getUsersByIds } from "./users";
import { publish } from "../events";
import { notFound } from "../errors";
import type { StoryDTO } from "./types";

export async function createStory(viewerId: string, text: string, hue?: number) {
  await connectDB();
  const me = await User.findById(viewerId).select("name avatarHue").lean();
  if (!me) throw notFound("User not found");
  const story = await Story.create({
    authorId: new Types.ObjectId(viewerId),
    authorName: me.name,
    text,
    hue: hue ?? me.avatarHue ?? 210,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });
  publish({ type: "story.created", entity: "story", entityId: String(story._id), actorId: viewerId });
  return {
    id: String(story._id),
    authorId: viewerId,
    authorName: me.name,
    authorAvatarHue: me.avatarHue ?? 210,
    text: story.text,
    hue: story.hue,
    seen: false,
    mine: true,
    createdAt: new Date(story.createdAt).toISOString(),
    expiresAt: new Date(story.expiresAt).toISOString(),
  } satisfies StoryDTO;
}

export async function listStories(viewerId: string): Promise<StoryDTO[]> {
  await connectDB();
  const friendIds = await getFriendIds(viewerId);
  const docs = await Story.find({
    expiresAt: { $gt: new Date() },
    authorId: { $in: [viewerId, ...friendIds] },
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  const users = await getUsersByIds(docs.map((d) => String(d.authorId)));
  return docs.map((d) => ({
    id: String(d._id),
    authorId: String(d.authorId),
    authorName: d.authorName,
    authorAvatarHue: users.get(String(d.authorId))?.avatarHue ?? 210,
    text: d.text,
    hue: d.hue,
    seen: (d.seenBy ?? []).map(String).includes(viewerId),
    mine: String(d.authorId) === viewerId,
    createdAt: new Date(d.createdAt).toISOString(),
    expiresAt: new Date(d.expiresAt).toISOString(),
  }));
}

export async function markStorySeen(viewerId: string, storyId: string) {
  await connectDB();
  const story = await Story.findById(storyId).lean();
  if (!story || new Date(story.expiresAt).getTime() < Date.now()) throw notFound("Story not found");
  await Story.updateOne({ _id: storyId }, { $addToSet: { seenBy: new Types.ObjectId(viewerId) } });
  publish({ type: "story.seen", entity: "story", entityId: storyId, actorId: viewerId });
  return { seen: true };
}
