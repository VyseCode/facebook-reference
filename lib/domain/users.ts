import { Types } from "mongoose";
import { connectDB } from "../db";
import { User, type UserDoc } from "../../models/User";
import { Friendship } from "../../models/Friendship";
import type { PublicUser } from "./types";

export function toPublicUser(u: UserDoc | Record<string, unknown>): PublicUser {
  const r = u as unknown as Record<string, unknown>;
  return {
    id: String(r._id ?? r.id ?? ""),
    email: String(r.email ?? ""),
    name: String(r.name ?? ""),
    bio: String(r.bio ?? ""),
    city: String(r.city ?? ""),
    work: String(r.work ?? ""),
    coverHue: Number(r.coverHue ?? 210),
    avatarHue: Number(r.avatarHue ?? 210),
    birthday: String(r.birthday ?? ""),
    joinedAt: r.joinedAt ? new Date(r.joinedAt as string).toISOString() : "",
    lastActiveAt: r.lastActiveAt ? new Date(r.lastActiveAt as string).toISOString() : "",
  };
}

export async function getUserById(id: string): Promise<UserDoc | null> {
  await connectDB();
  if (!Types.ObjectId.isValid(id)) return null;
  return User.findById(id).lean() as Promise<UserDoc | null>;
}

export async function getUsersByIds(ids: string[]): Promise<Map<string, PublicUser>> {
  await connectDB();
  const map = new Map<string, PublicUser>();
  if (ids.length === 0) return map;
  const docs = await User.find({ _id: { $in: ids } })
    .select("_id email name bio city work coverHue avatarHue birthday joinedAt lastActiveAt")
    .lean();
  for (const d of docs) map.set(String(d._id), toPublicUser(d as never));
  return map;
}

export function pairKey(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export async function getFriendIds(userId: string): Promise<string[]> {
  await connectDB();
  const docs = await Friendship.find({
    status: "accepted",
    $or: [{ userA: userId }, { userB: userId }],
  })
    .select("userA userB")
    .lean();
  return docs.map((d) => (String(d.userA) === userId ? String(d.userB) : String(d.userA)));
}

export async function areFriends(a: string, b: string): Promise<boolean> {
  await connectDB();
  const [lo, hi] = pairKey(a, b);
  const doc = await Friendship.findOne({ userA: lo, userB: hi, status: "accepted" }).select("_id").lean();
  return !!doc;
}

export async function touchActive(userId: string): Promise<void> {
  await connectDB();
  await User.updateOne({ _id: userId }, { $set: { lastActiveAt: new Date() } });
}
