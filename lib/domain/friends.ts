import { Types } from "mongoose";
import { connectDB } from "../db";
import { Friendship } from "../../models/Friendship";
import { User } from "../../models/User";
import { getFriendIds, getUsersByIds, pairKey, toPublicUser } from "./users";
import { notify } from "./notifications";
import { publish } from "../events";
import { badRequest, conflict, notFound } from "../errors";
import type { FriendDTO } from "./types";

export async function sendFriendRequest(viewerId: string, toUserId: string) {
  await connectDB();
  if (viewerId === toUserId) throw badRequest("You cannot friend yourself");
  const target = await User.findById(toUserId).select("_id name").lean();
  if (!target) throw notFound("User not found");
  const [lo, hi] = pairKey(viewerId, toUserId);
  const existing = await Friendship.findOne({ userA: lo, userB: hi }).lean();
  if (existing) {
    if (existing.status === "accepted") throw conflict("Already friends");
    if (existing.status === "pending") {
      if (String(existing.requestedBy) === viewerId) throw conflict("Request already sent");
      // They already requested us — accept instead.
      await Friendship.updateOne({ _id: existing._id }, { $set: { status: "accepted" } });
      const me = await User.findById(viewerId).select("name").lean();
      await notify({ userId: toUserId, actorId: viewerId, actorName: me?.name ?? "", type: "friend_accept", text: `${me?.name ?? "Someone"} accepted your friend request`, link: `/profile/${viewerId}` });
      publish({ type: "friend.accepted", entity: "friendship", actorId: viewerId });
      return { status: "accepted" as const };
    }
    // declined — allow re-request
    await Friendship.updateOne({ _id: existing._id }, { $set: { status: "pending", requestedBy: new Types.ObjectId(viewerId) } });
  } else {
    await Friendship.create({
      userA: new Types.ObjectId(lo),
      userB: new Types.ObjectId(hi),
      status: "pending",
      requestedBy: new Types.ObjectId(viewerId),
    });
  }
  const me = await User.findById(viewerId).select("name").lean();
  await notify({ userId: toUserId, actorId: viewerId, actorName: me?.name ?? "", type: "friend_request", text: `${me?.name ?? "Someone"} sent you a friend request`, link: `/friends` });
  publish({ type: "friend.requested", entity: "friendship", actorId: viewerId });
  return { status: "pending" as const };
}

export async function respondToRequest(viewerId: string, otherUserId: string, accept: boolean) {
  await connectDB();
  const [lo, hi] = pairKey(viewerId, otherUserId);
  const doc = await Friendship.findOne({ userA: lo, userB: hi, status: "pending" }).lean();
  if (!doc) throw notFound("Friend request not found");
  if (String(doc.requestedBy) === viewerId) throw badRequest("You cannot respond to your own request");
  if (accept) {
    await Friendship.updateOne({ _id: doc._id }, { $set: { status: "accepted" } });
    const me = await User.findById(viewerId).select("name").lean();
    await notify({ userId: otherUserId, actorId: viewerId, actorName: me?.name ?? "", type: "friend_accept", text: `${me?.name ?? "Someone"} accepted your friend request`, link: `/profile/${viewerId}` });
    publish({ type: "friend.accepted", entity: "friendship", actorId: viewerId });
    return { status: "accepted" as const };
  }
  await Friendship.updateOne({ _id: doc._id }, { $set: { status: "declined" } });
  publish({ type: "friend.declined", entity: "friendship", actorId: viewerId });
  return { status: "declined" as const };
}

export async function listFriends(viewerId: string): Promise<FriendDTO[]> {
  await connectDB();
  const ids = await getFriendIds(viewerId);
  const users = await getUsersByIds(ids);
  return ids.map((id) => users.get(id)).filter(Boolean) as FriendDTO[];
}

export async function listIncomingRequests(viewerId: string) {
  await connectDB();
  const docs = await Friendship.find({ status: "pending", requestedBy: { $ne: viewerId }, $or: [{ userA: viewerId }, { userB: viewerId }] })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  const users = await getUsersByIds(docs.map((d) => String(d.requestedBy)));
  return docs.map((d) => ({
    fromUser: users.get(String(d.requestedBy)) ?? null,
    createdAt: new Date(d.createdAt).toISOString(),
  }));
}

export async function listOutgoingRequests(viewerId: string) {
  await connectDB();
  const docs = await Friendship.find({ status: "pending", requestedBy: viewerId }).sort({ createdAt: -1 }).limit(50).lean();
  const otherIds = docs.map((d) => (String(d.userA) === viewerId ? String(d.userB) : String(d.userA)));
  const users = await getUsersByIds(otherIds);
  return otherIds.map((id) => users.get(id)).filter(Boolean);
}

export async function listSuggestions(viewerId: string, limit = 10): Promise<FriendDTO[]> {
  await connectDB();
  const friendIds = new Set(await getFriendIds(viewerId));
  const pending = await Friendship.find({ status: "pending", $or: [{ userA: viewerId }, { userB: viewerId }] }).select("userA userB").lean();
  const pendingIds = new Set(pending.map((d) => (String(d.userA) === viewerId ? String(d.userB) : String(d.userA))));
  // Candidates: friends of friends.
  const fof = await Friendship.find({ status: "accepted", $or: [{ userA: { $in: [...friendIds] } }, { userB: { $in: [...friendIds] } }] })
    .select("userA userB")
    .lean();
  const mutual = new Map<string, number>();
  for (const d of fof) {
    for (const cand of [String(d.userA), String(d.userB)]) {
      if (cand === viewerId || friendIds.has(cand) || pendingIds.has(cand)) continue;
      mutual.set(cand, (mutual.get(cand) ?? 0) + 1);
    }
  }
  let candidateIds = [...mutual.keys()];
  if (candidateIds.length < limit) {
    const extra = await User.find({ _id: { $nin: [viewerId, ...friendIds, ...pendingIds, ...candidateIds] } })
      .select("_id")
      .sort({ createdAt: 1 })
      .limit(limit)
      .lean();
    candidateIds = [...candidateIds, ...extra.map((e) => String(e._id))];
  }
  const users = await getUsersByIds(candidateIds);
  const result: FriendDTO[] = [];
  for (const id of candidateIds) {
    const u = users.get(id);
    if (!u) continue;
    result.push({ ...u, mutualCount: mutual.get(id) ?? 0 });
  }
  result.sort((a, b) => (b.mutualCount ?? 0) - (a.mutualCount ?? 0));
  return result.slice(0, limit);
}

export async function getFriendshipState(viewerId: string, otherId: string) {
  await connectDB();
  if (viewerId === otherId) return { state: "self" as const };
  const [lo, hi] = pairKey(viewerId, otherId);
  const doc = await Friendship.findOne({ userA: lo, userB: hi }).lean();
  if (!doc) return { state: "none" as const };
  if (doc.status === "accepted") return { state: "friends" as const };
  if (doc.status === "declined") return { state: "declined" as const };
  return { state: String(doc.requestedBy) === viewerId ? ("outgoing" as const) : ("incoming" as const) };
}

export { toPublicUser };
