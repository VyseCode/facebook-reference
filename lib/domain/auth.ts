import { Types } from "mongoose";
import { connectDB } from "../db";
import { User } from "../../models/User";
import { UserSettings } from "../../models/UserSettings";
import { hashPassword, verifyPassword } from "../auth";
import { toPublicUser } from "./users";
import { badRequest, conflict, unauthorized } from "../errors";
import { publish } from "../events";

export async function registerUser(email: string, password: string, name: string) {
  await connectDB();
  const existing = await User.findOne({ email }).select("_id").lean();
  if (existing) throw conflict("An account with this email already exists");
  const passwordHash = await hashPassword(password);
  const user = await User.create({ email, passwordHash, name });
  await UserSettings.create({ userId: user._id });
  publish({ type: "user.registered", entity: "user", entityId: String(user._id) });
  return { ...toPublicUser(user.toObject() as never), tokenVersion: user.tokenVersion ?? 0 };
}

export async function loginUser(email: string, password: string) {
  await connectDB();
  const user = await User.findOne({ email }).select("+passwordHash").lean();
  if (!user) throw unauthorized("Invalid email or password");
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) throw unauthorized("Invalid email or password");
  await User.updateOne({ _id: user._id }, { $set: { lastActiveAt: new Date() } });
  publish({ type: "user.logged_in", entity: "user", entityId: String(user._id) });
  return { ...toPublicUser(user as never), tokenVersion: user.tokenVersion ?? 0 };
}

export async function getMe(userId: string) {
  await connectDB();
  const user = await User.findById(userId).lean();
  if (!user) return null;
  return toPublicUser(user as never);
}

export async function updateMe(userId: string, patch: Record<string, unknown>) {
  await connectDB();
  const allowed = ["name", "bio", "city", "work", "coverHue", "avatarHue", "birthday"];
  const set: Record<string, unknown> = {};
  for (const k of allowed) if (k in patch) set[k] = patch[k];
  if (Object.keys(set).length === 0) throw badRequest("No updatable fields");
  const updated = await User.findByIdAndUpdate(userId, { $set: set }, { new: true }).lean();
  if (!updated) throw unauthorized();
  publish({ type: "user.updated", entity: "user", entityId: userId, actorId: userId });
  return toPublicUser(updated as never);
}

export async function getSettings(userId: string) {
  await connectDB();
  let settings = await UserSettings.findOne({ userId }).lean();
  if (!settings) {
    const created = await UserSettings.create({ userId: new Types.ObjectId(userId) });
    settings = created.toObject();
  }
  const s = settings as unknown as Record<string, unknown>;
  return {
    notifyLikes: Boolean(s.notifyLikes ?? true),
    notifyComments: Boolean(s.notifyComments ?? true),
    notifyFriendRequests: Boolean(s.notifyFriendRequests ?? true),
    notifyMessages: Boolean(s.notifyMessages ?? true),
    notifyBirthdays: Boolean(s.notifyBirthdays ?? true),
    defaultAudience: String(s.defaultAudience ?? "public"),
    showOnlineStatus: Boolean(s.showOnlineStatus ?? true),
  };
}

export async function updateSettings(userId: string, patch: Record<string, unknown>) {
  await connectDB();
  await UserSettings.updateOne({ userId }, { $set: patch }, { upsert: true });
  return getSettings(userId);
}
