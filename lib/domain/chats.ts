import { Types } from "mongoose";
import { connectDB } from "../db";
import { Chat } from "../../models/Chat";
import { Message } from "../../models/Message";
import { User } from "../../models/User";
import { getUsersByIds } from "./users";
import { notify } from "./notifications";
import { publish } from "../events";
import { badRequest, notFound } from "../errors";
import type { ChatDTO, MessageDTO } from "./types";

export async function openOrCreateChat(viewerId: string, otherUserId: string): Promise<ChatDTO> {
  await connectDB();
  if (viewerId === otherUserId) throw badRequest("You cannot chat with yourself");
  const other = await User.findById(otherUserId).select("_id name avatarHue").lean();
  if (!other) throw notFound("User not found");
  let chat = await Chat.findOne({ participants: { $all: [viewerId, otherUserId] }, participants: { $size: 2 } }).lean();
  if (!chat) {
    const created = await Chat.create({ participants: [new Types.ObjectId(viewerId), new Types.ObjectId(otherUserId)] });
    chat = created.toObject();
  }
  return {
    id: String(chat._id),
    otherUserId,
    otherUserName: other.name,
    otherAvatarHue: other.avatarHue ?? 210,
    lastMessageAt: new Date(chat.lastMessageAt).toISOString(),
    lastMessageText: chat.lastMessageText ?? "",
    unreadCount: 0,
  };
}

export async function listChats(viewerId: string): Promise<ChatDTO[]> {
  await connectDB();
  const chats = await Chat.find({ participants: viewerId }).sort({ lastMessageAt: -1 }).limit(50).lean();
  if (chats.length === 0) return [];
  const otherIds = chats.map((c) => c.participants.map(String).find((p) => p !== viewerId) ?? "");
  const users = await getUsersByIds(otherIds);
  const unread = await Message.aggregate<{ _id: string; count: number }>([
    { $match: { chatId: { $in: chats.map((c) => c._id) }, senderId: { $ne: new Types.ObjectId(viewerId) } } },
    { $group: { _id: "$chatId", count: { $sum: 1 } } },
  ]);
  // unread = messages not read by viewer; approximate with readBy check in JS for accuracy on small sets
  const unreadByChat = new Map<string, number>();
  const msgs = await Message.find({ chatId: { $in: chats.map((c) => c._id) }, senderId: { $ne: viewerId } })
    .select("chatId readBy")
    .lean();
  for (const m of msgs) {
    if (!(m.readBy ?? []).map(String).includes(viewerId)) {
      unreadByChat.set(String(m.chatId), (unreadByChat.get(String(m.chatId)) ?? 0) + 1);
    }
  }
  void unread;
  return chats.map((c) => {
    const otherId = c.participants.map(String).find((p) => p !== viewerId) ?? "";
    const u = users.get(otherId);
    return {
      id: String(c._id),
      otherUserId: otherId,
      otherUserName: u?.name ?? "Unknown",
      otherAvatarHue: u?.avatarHue ?? 210,
      lastMessageAt: new Date(c.lastMessageAt).toISOString(),
      lastMessageText: c.lastMessageText ?? "",
      unreadCount: unreadByChat.get(String(c._id)) ?? 0,
    };
  });
}

async function loadChatForUser(viewerId: string, chatId: string) {
  await connectDB();
  const chat = await Chat.findById(chatId).lean();
  if (!chat) throw notFound("Chat not found");
  if (!chat.participants.map(String).includes(viewerId)) throw notFound("Chat not found");
  return chat;
}

export async function listMessages(viewerId: string, chatId: string): Promise<MessageDTO[]> {
  await loadChatForUser(viewerId, chatId);
  const docs = await Message.find({ chatId }).sort({ createdAt: 1, _id: 1 }).limit(200).lean();
  return docs.map((d) => ({
    id: String(d._id),
    chatId: String(d.chatId),
    senderId: String(d.senderId),
    senderName: d.senderName,
    text: d.text,
    read: (d.readBy ?? []).map(String).includes(viewerId) || String(d.senderId) === viewerId,
    createdAt: new Date(d.createdAt).toISOString(),
  }));
}

export async function sendMessage(viewerId: string, chatId: string, text: string): Promise<MessageDTO> {
  const chat = await loadChatForUser(viewerId, chatId);
  const me = await User.findById(viewerId).select("name").lean();
  const msg = await Message.create({
    chatId: new Types.ObjectId(chatId),
    senderId: new Types.ObjectId(viewerId),
    senderName: me?.name ?? "",
    text,
    readBy: [new Types.ObjectId(viewerId)],
  });
  await Chat.updateOne({ _id: chatId }, { $set: { lastMessageAt: new Date(), lastMessageText: text.slice(0, 300) } });
  const otherId = chat.participants.map(String).find((p) => p !== viewerId);
  if (otherId) {
    await notify({ userId: otherId, actorId: viewerId, actorName: me?.name ?? "", type: "message", text: `${me?.name ?? "Someone"} sent you a message`, link: `/messages` });
  }
  publish({ type: "message.created", entity: "message", entityId: String(msg._id), actorId: viewerId });
  return {
    id: String(msg._id),
    chatId,
    senderId: viewerId,
    senderName: me?.name ?? "",
    text,
    read: true,
    createdAt: new Date(msg.createdAt).toISOString(),
  };
}

export async function markChatRead(viewerId: string, chatId: string) {
  await loadChatForUser(viewerId, chatId);
  await Message.updateMany(
    { chatId, senderId: { $ne: viewerId } },
    { $addToSet: { readBy: new Types.ObjectId(viewerId) } }
  );
  return { read: true };
}
