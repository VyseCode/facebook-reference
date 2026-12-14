import { Types } from "mongoose";
import { connectDB } from "../db";
import { Group } from "../../models/Group";
import { GroupMember } from "../../models/GroupMember";
import { Post } from "../../models/Post";
import { User } from "../../models/User";
import { getUsersByIds } from "./users";
import { hydratePosts } from "./posts";
import { getFriendIds } from "./users";
import { notify } from "./notifications";
import { publish } from "../events";
import { conflict, forbidden, notFound } from "../errors";
import { clampLimit, cursorFilter, decodeCursor, encodeCursor } from "../pagination";
import type { GroupDTO } from "./types";

async function toGroupDTO(g: Record<string, unknown>, viewerId: string): Promise<GroupDTO> {
  const member = await GroupMember.findOne({ groupId: g._id as never, userId: viewerId as never }).select("role").lean();
  return {
    id: String(g._id),
    name: String(g.name),
    description: String(g.description ?? ""),
    rules: String(g.rules ?? ""),
    privacy: g.privacy as "public" | "private",
    hue: Number(g.hue ?? 210),
    ownerId: String(g.ownerId),
    memberCount: Number(g.memberCount ?? 0),
    postCount: Number(g.postCount ?? 0),
    myRole: member ? (member.role as "admin" | "member") : null,
    createdAt: new Date(g.createdAt as string).toISOString(),
  };
}

export async function listGroups(viewerId: string, mineOnly = false) {
  await connectDB();
  let filter: Record<string, unknown> = {};
  if (mineOnly) {
    const memberships = await GroupMember.find({ userId: viewerId }).select("groupId").lean();
    filter = { _id: { $in: memberships.map((m) => m.groupId) } };
  } else {
    const memberships = await GroupMember.find({ userId: viewerId }).select("groupId").lean();
    const mine = new Set(memberships.map((m) => String(m.groupId)));
    filter = { $or: [{ privacy: "public" }, { _id: { $in: [...mine] } }] };
  }
  const docs = await Group.find(filter).sort({ memberCount: -1, createdAt: -1 }).limit(50).lean();
  return Promise.all(docs.map((d) => toGroupDTO(d as never, viewerId)));
}

export async function createGroup(viewerId: string, input: { name: string; description: string; rules: string; privacy: string; hue?: number }) {
  await connectDB();
  const me = await User.findById(viewerId).select("name").lean();
  if (!me) throw notFound("User not found");
  const group = await Group.create({
    name: input.name,
    description: input.description,
    rules: input.rules,
    privacy: input.privacy as "public" | "private",
    hue: input.hue ?? 210,
    ownerId: new Types.ObjectId(viewerId),
    memberCount: 1,
  });
  await GroupMember.create({ groupId: group._id, userId: new Types.ObjectId(viewerId), role: "admin" });
  publish({ type: "group.created", entity: "group", entityId: String(group._id), actorId: viewerId });
  return toGroupDTO(group.toObject() as never, viewerId);
}

async function loadVisibleGroup(viewerId: string, groupId: string) {
  await connectDB();
  const group = await Group.findById(groupId).lean();
  if (!group) throw notFound("Group not found");
  const member = await GroupMember.findOne({ groupId, userId: viewerId }).select("role").lean();
  if (group.privacy === "private" && !member) throw notFound("Group not found");
  return { group, member };
}

export async function getGroup(viewerId: string, groupId: string) {
  const { group } = await loadVisibleGroup(viewerId, groupId);
  return toGroupDTO(group as never, viewerId);
}

export async function joinGroup(viewerId: string, groupId: string) {
  await connectDB();
  const group = await Group.findById(groupId).lean();
  if (!group) throw notFound("Group not found");
  const existing = await GroupMember.findOne({ groupId, userId: viewerId }).lean();
  if (existing) throw conflict("Already a member");
  if (group.privacy === "private") throw notFound("Group not found");
  await GroupMember.create({ groupId: new Types.ObjectId(groupId), userId: new Types.ObjectId(viewerId), role: "member" });
  await Group.updateOne({ _id: groupId }, { $inc: { memberCount: 1 } });
  publish({ type: "group.joined", entity: "group", entityId: groupId, actorId: viewerId });
  return toGroupDTO({ ...group, memberCount: group.memberCount + 1 } as never, viewerId);
}

export async function leaveGroup(viewerId: string, groupId: string) {
  await connectDB();
  const group = await Group.findById(groupId).lean();
  if (!group) throw notFound("Group not found");
  const member = await GroupMember.findOne({ groupId, userId: viewerId }).lean();
  if (!member) throw notFound("Group not found");
  if (String(group.ownerId) === viewerId) throw forbidden("The group owner cannot leave; transfer ownership first (not supported in this reference)");
  await GroupMember.deleteOne({ _id: member._id });
  await Group.updateOne({ _id: groupId }, { $inc: { memberCount: -1 } });
  publish({ type: "group.left", entity: "group", entityId: groupId, actorId: viewerId });
  return { left: true };
}

export async function listGroupMembers(viewerId: string, groupId: string) {
  await loadVisibleGroup(viewerId, groupId);
  const members = await GroupMember.find({ groupId }).sort({ createdAt: 1 }).limit(200).lean();
  const users = await getUsersByIds(members.map((m) => String(m.userId)));
  return members.map((m) => ({
    user: users.get(String(m.userId)) ?? null,
    role: m.role,
    joinedAt: new Date(m.createdAt).toISOString(),
  }));
}

export async function setMemberRole(viewerId: string, groupId: string, targetUserId: string, role: "admin" | "member") {
  await connectDB();
  const { group, member } = await loadVisibleGroup(viewerId, groupId);
  const isOwner = String(group.ownerId) === viewerId;
  if (!isOwner && member?.role !== "admin") throw forbidden("Only group admins can change roles");
  const target = await GroupMember.findOne({ groupId, userId: targetUserId }).lean();
  if (!target) throw notFound("Member not found");
  if (String(target.userId) === String(group.ownerId) && role !== "admin") throw forbidden("The owner must remain an admin");
  await GroupMember.updateOne({ _id: target._id }, { $set: { role } });
  publish({ type: "group.role_changed", entity: "group", entityId: groupId, actorId: viewerId });
  return { role };
}

export async function removeMember(viewerId: string, groupId: string, targetUserId: string) {
  await connectDB();
  const { group, member } = await loadVisibleGroup(viewerId, groupId);
  const isOwner = String(group.ownerId) === viewerId;
  if (!isOwner && member?.role !== "admin") throw forbidden("Only group admins can remove members");
  if (String(group.ownerId) === targetUserId) throw forbidden("The owner cannot be removed");
  const target = await GroupMember.findOne({ groupId, userId: targetUserId }).lean();
  if (!target) throw notFound("Member not found");
  await GroupMember.deleteOne({ _id: target._id });
  await Group.updateOne({ _id: groupId }, { $inc: { memberCount: -1 } });
  publish({ type: "group.member_removed", entity: "group", entityId: groupId, actorId: viewerId });
  return { removed: true };
}

export async function createGroupPost(viewerId: string, groupId: string, input: { text: string; mediaKind: string; mediaHue?: number; mediaLabel: string; feeling: string }) {
  await connectDB();
  const { group, member } = await loadVisibleGroup(viewerId, groupId);
  if (!member) throw forbidden("You must join this group to post");
  const me = await User.findById(viewerId).select("name").lean();
  const post = await Post.create({
    authorId: new Types.ObjectId(viewerId),
    authorName: me?.name ?? "",
    text: input.text,
    mediaKind: input.mediaKind as "none" | "photo" | "video",
    mediaHue: input.mediaHue ?? 210,
    mediaLabel: input.mediaLabel,
    audience: "public" as const,
    feeling: input.feeling,
    groupId: new Types.ObjectId(groupId),
  });
  await Group.updateOne({ _id: groupId }, { $inc: { postCount: 1 } });
  // Notify admins (simulated fan-out).
  const admins = await GroupMember.find({ groupId, role: "admin", userId: { $ne: viewerId } }).select("userId").lean();
  for (const a of admins) {
    await notify({ userId: String(a.userId), actorId: viewerId, actorName: me?.name ?? "", type: "group_post", text: `${me?.name ?? "Someone"} posted in ${group.name}`, link: `/groups/${groupId}` });
  }
  publish({ type: "group.post_created", entity: "post", entityId: String(post._id), actorId: viewerId });
  const friendIds = new Set(await getFriendIds(viewerId));
  const [dto] = await hydratePosts(viewerId, [post.toObject() as never], friendIds);
  return dto;
}

export async function listGroupPosts(viewerId: string, groupId: string, cursorRaw: string | null, limitRaw: string | null) {
  await loadVisibleGroup(viewerId, groupId);
  const limit = clampLimit(limitRaw);
  const cursor = decodeCursor(cursorRaw);
  const filter: Record<string, unknown> = { groupId, ...(cursor ? cursorFilter(cursor) : {}) };
  const docs = (await Post.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit + 1).lean()) as never[];
  const page = (docs as unknown[]).slice(0, limit) as never[];
  const last = page[page.length - 1] as unknown as { createdAt: Date; _id: unknown } | undefined;
  const friendIds = new Set(await getFriendIds(viewerId));
  return {
    posts: await hydratePosts(viewerId, page as never, friendIds),
    nextCursor: (docs as unknown[]).length > limit && last ? encodeCursor(last.createdAt, String(last._id)) : null,
  };
}

/** Creative enhancement: simulated group admin insights computed from real group data. */
export async function getGroupInsights(viewerId: string, groupId: string) {
  const { group, member } = await loadVisibleGroup(viewerId, groupId);
  const isOwner = String(group.ownerId) === viewerId;
  if (!isOwner && member?.role !== "admin") throw forbidden("Only group admins can view insights");
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [postsThisWeek, topAuthors] = await Promise.all([
    Post.countDocuments({ groupId, createdAt: { $gte: since } }),
    Post.aggregate<{ _id: string; count: number }>([
      { $match: { groupId: new Types.ObjectId(groupId) } },
      { $group: { _id: "$authorId", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
  ]);
  const users = await getUsersByIds(topAuthors.map((t) => String(t._id)));
  return {
    memberCount: group.memberCount,
    postCount: group.postCount,
    postsThisWeek,
    topContributors: topAuthors.map((t) => ({
      userId: String(t._id),
      name: users.get(String(t._id))?.name ?? "Unknown",
      posts: t.count,
    })),
    simulated: true,
  };
}
