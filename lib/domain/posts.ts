import { Types } from "mongoose";
import { connectDB } from "../db";
import { Post, type PostDoc } from "../../models/Post";
import { Reaction } from "../../models/Reaction";
import { Comment } from "../../models/Comment";
import { HiddenPost } from "../../models/HiddenPost";
import { SavedItem } from "../../models/SavedItem";
import { Group } from "../../models/Group";
import { User } from "../../models/User";
import { getFriendIds, getUsersByIds } from "./users";
import { notify } from "./notifications";
import { publish } from "../events";
import { badRequest, forbidden, notFound } from "../errors";
import { clampLimit, cursorFilter, decodeCursor, encodeCursor } from "../pagination";
import type { CommentDTO, PostDTO, ReactionCounts } from "./types";

const COUNT_FIELD: Record<string, string> = {
  like: "likeCount", love: "loveCount", haha: "hahaCount", wow: "wowCount", sad: "sadCount", angry: "angryCount",
};

function countsOf(p: PostDoc): ReactionCounts {
  return { like: p.likeCount, love: p.loveCount, haha: p.hahaCount, wow: p.wowCount, sad: p.sadCount, angry: p.angryCount };
}

export async function canViewPost(viewerId: string, post: PostDoc, friendIds?: Set<string>): Promise<boolean> {
  if (String(post.authorId) === viewerId) return true;
  if (post.groupId) {
    const g = await Group.findById(post.groupId).select("privacy").lean();
    if (g?.privacy === "private") {
      const { GroupMember } = await import("../../models/GroupMember");
      const m = await GroupMember.findOne({ groupId: post.groupId, userId: viewerId }).select("_id").lean();
      if (!m) return false;
    }
    return true;
  }
  if (post.audience === "public") return true;
  if (post.audience === "friends") {
    const friends = friendIds ?? new Set(await getFriendIds(viewerId));
    return friends.has(String(post.authorId));
  }
  return false; // private
}

export async function hydratePosts(viewerId: string, posts: PostDoc[], friendIds: Set<string>): Promise<PostDTO[]> {
  if (posts.length === 0) return [];
  const ids = posts.map((p) => String(p._id));
  const [reactions, saved, groupIds] = await Promise.all([
    Reaction.find({ postId: { $in: ids }, userId: viewerId }).select("postId type").lean(),
    SavedItem.find({ userId: viewerId, kind: "post", refId: { $in: ids } }).select("refId").lean(),
    Group.find({ _id: { $in: posts.filter((p) => p.groupId).map((p) => p.groupId as Types.ObjectId) } }).select("_id name").lean(),
  ]);
  const myReaction = new Map(reactions.map((r) => [String(r.postId), r.type as string]));
  const savedSet = new Set(saved.map((s) => String(s.refId)));
  const groupName = new Map(groupIds.map((g) => [String(g._id), g.name as string]));
  const authorIds = [...new Set(posts.map((p) => String(p.authorId)))];
  const users = await getUsersByIds(authorIds);

  const sharedIds = posts.filter((p) => p.sharedFromId).map((p) => String(p.sharedFromId));
  let sharedMap = new Map<string, PostDTO>();
  if (sharedIds.length > 0) {
    const shared = await Post.find({ _id: { $in: sharedIds } }).lean() as unknown as PostDoc[];
    const hydrated = await hydratePosts(viewerId, shared, friendIds);
    sharedMap = new Map(hydrated.map((h) => [h.id, h]));
  }

  return posts.map((p) => {
    const c = countsOf(p);
    const total = c.like + c.love + c.haha + c.wow + c.sad + c.angry;
    const why: string[] = [];
    if (String(p.authorId) === viewerId) why.push("Your post");
    else if (friendIds.has(String(p.authorId))) why.push("From a friend");
    if (p.groupId) why.push(`Posted in ${groupName.get(String(p.groupId)) ?? "a group"}`);
    if (p.audience === "public") why.push("Public post");
    if (total >= 10) why.push("Popular with your friends");
    if (p.mediaKind === "video") why.push("Video you might like");
    if (p.feeling) why.push(`Feeling ${p.feeling}`);
    return {
      id: String(p._id),
      authorId: String(p.authorId),
      authorName: p.authorName,
      authorAvatarHue: users.get(String(p.authorId))?.avatarHue ?? 210,
      text: p.text,
      mediaKind: p.mediaKind,
      mediaHue: p.mediaHue,
      mediaLabel: p.mediaLabel,
      audience: p.audience,
      feeling: p.feeling,
      groupId: p.groupId ? String(p.groupId) : null,
      groupName: p.groupId ? groupName.get(String(p.groupId)) : undefined,
      sharedFromId: p.sharedFromId ? String(p.sharedFromId) : null,
      sharedFrom: p.sharedFromId ? sharedMap.get(String(p.sharedFromId)) ?? null : null,
      category: p.category,
      durationSec: p.durationSec,
      reactions: c,
      totalReactions: total,
      myReaction: myReaction.get(String(p._id)) ?? null,
      commentCount: p.commentCount,
      shareCount: p.shareCount,
      saved: savedSet.has(String(p._id)),
      whyReasons: why,
      createdAt: new Date(p.createdAt).toISOString(),
      updatedAt: new Date(p.updatedAt).toISOString(),
    } satisfies PostDTO;
  });
}

export async function listFeed(viewerId: string, cursorRaw: string | null, limitRaw: string | null) {
  await connectDB();
  const limit = clampLimit(limitRaw);
  const cursor = decodeCursor(cursorRaw);
  const friendIds = new Set(await getFriendIds(viewerId));
  const hidden = await HiddenPost.find({ userId: viewerId }).select("postId").lean();
  const hiddenSet = new Set(hidden.map((h) => String(h.postId)));
  const authorScope = [viewerId, ...friendIds];
  const filter: Record<string, unknown> = {
    groupId: null,
    $and: [
      { $or: [{ authorId: { $in: authorScope } }, { audience: "public" }] },
      { $or: [{ audience: { $ne: "private" } }, { authorId: viewerId }] },
    ],
    ...(cursor ? cursorFilter(cursor) : {}),
  };
  const docs = (await Post.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit + 1)
    .lean()) as unknown as PostDoc[];
  const visible = docs.filter((d) => !hiddenSet.has(String(d._id)));
  const page = visible.slice(0, limit);
  const hasMore = visible.length > limit || docs.length > limit;
  const last = page[page.length - 1];
  return {
    posts: await hydratePosts(viewerId, page, friendIds),
    nextCursor: hasMore && last ? encodeCursor(last.createdAt, String(last._id)) : null,
  };
}

export async function createPost(viewerId: string, input: {
  text: string; mediaKind: string; mediaHue?: number; mediaLabel: string;
  audience: string; feeling: string; groupId?: string | null; category?: string; durationSec?: number;
}) {
  await connectDB();
  const author = await User.findById(viewerId).select("name").lean();
  if (!author) throw notFound("User not found");
  let groupId: Types.ObjectId | null = null;
  if (input.groupId) {
    const { GroupMember } = await import("../../models/GroupMember");
    const member = await GroupMember.findOne({ groupId: input.groupId, userId: viewerId }).select("_id").lean();
    if (!member) throw forbidden("You must be a group member to post");
    groupId = new Types.ObjectId(input.groupId);
  }
  const post = await Post.create({
    authorId: new Types.ObjectId(viewerId),
    authorName: author.name,
    text: input.text,
    mediaKind: input.mediaKind as "none" | "photo" | "video",
    mediaHue: input.mediaHue ?? 210,
    mediaLabel: input.mediaLabel,
    audience: (groupId ? "public" : input.audience) as "public" | "friends" | "private",
    feeling: input.feeling,
    groupId,
    category: input.category ?? "",
    durationSec: input.durationSec ?? 0,
  });
  if (groupId) await Group.updateOne({ _id: groupId }, { $inc: { postCount: 1 } });
  publish({ type: "post.created", entity: "post", entityId: String(post._id), actorId: viewerId });
  const friendIds = new Set(await getFriendIds(viewerId));
  const [dto] = await hydratePosts(viewerId, [post.toObject() as PostDoc], friendIds);
  return dto;
}

export async function getPostForViewer(viewerId: string, postId: string): Promise<PostDTO> {
  await connectDB();
  const post = (await Post.findById(postId).lean()) as unknown as PostDoc | null;
  if (!post) throw notFound("Post not found");
  const friendIds = new Set(await getFriendIds(viewerId));
  if (!(await canViewPost(viewerId, post, friendIds))) throw notFound("Post not found");
  const [dto] = await hydratePosts(viewerId, [post], friendIds);
  return dto;
}

export async function updatePost(viewerId: string, postId: string, patch: { text?: string; audience?: string; feeling?: string }) {
  await connectDB();
  const post = (await Post.findById(postId).lean()) as unknown as PostDoc | null;
  if (!post) throw notFound("Post not found");
  if (String(post.authorId) !== viewerId) {
    const friendIds = new Set(await getFriendIds(viewerId));
    if (await canViewPost(viewerId, post, friendIds)) throw forbidden("You can only edit your own posts");
    throw notFound("Post not found");
  }
  const updated = await Post.findByIdAndUpdate(postId, { $set: patch }, { new: true }).lean() as unknown as PostDoc;
  const friendIds = new Set(await getFriendIds(viewerId));
  const [dto] = await hydratePosts(viewerId, [updated], friendIds);
  publish({ type: "post.updated", entity: "post", entityId: postId, actorId: viewerId });
  return dto;
}

export async function deletePost(viewerId: string, postId: string) {
  await connectDB();
  const post = (await Post.findById(postId).lean()) as unknown as PostDoc | null;
  if (!post) throw notFound("Post not found");
  if (String(post.authorId) !== viewerId) {
    const friendIds = new Set(await getFriendIds(viewerId));
    if (await canViewPost(viewerId, post, friendIds)) throw forbidden("You can only delete your own posts");
    throw notFound("Post not found");
  }
  await Post.deleteOne({ _id: postId });
  await Reaction.deleteMany({ postId });
  await Comment.deleteMany({ postId });
  await SavedItem.deleteMany({ kind: "post", refId: postId });
  if (post.groupId) await Group.updateOne({ _id: post.groupId }, { $inc: { postCount: -1 } });
  publish({ type: "post.deleted", entity: "post", entityId: postId, actorId: viewerId });
}

export async function reactToPost(viewerId: string, postId: string, type: string) {
  await connectDB();
  const post = (await Post.findById(postId).lean()) as unknown as PostDoc | null;
  if (!post) throw notFound("Post not found");
  const friendIds = new Set(await getFriendIds(viewerId));
  if (!(await canViewPost(viewerId, post, friendIds))) throw notFound("Post not found");
  const existing = await Reaction.findOne({ postId, userId: viewerId }).lean();
  if (existing && existing.type === type) {
    await Reaction.deleteOne({ _id: existing._id });
    await Post.updateOne({ _id: postId }, { $inc: { [COUNT_FIELD[type]]: -1 } });
  } else if (existing) {
    await Post.updateOne({ _id: postId }, { $inc: { [COUNT_FIELD[existing.type]]: -1, [COUNT_FIELD[type]]: 1 } });
    await Reaction.updateOne({ _id: existing._id }, { $set: { type } });
  } else {
    await Reaction.create({ postId: new Types.ObjectId(postId), userId: new Types.ObjectId(viewerId), type: type as "like" | "love" | "haha" | "wow" | "sad" | "angry" });
    await Post.updateOne({ _id: postId }, { $inc: { [COUNT_FIELD[type]]: 1 } });
    const me = await User.findById(viewerId).select("name").lean();
    await notify({ userId: String(post.authorId), actorId: viewerId, actorName: me?.name ?? "", type: "like", text: `${me?.name ?? "Someone"} reacted to your post`, link: `/posts/${postId}` });
  }
  publish({ type: "post.reacted", entity: "post", entityId: postId, actorId: viewerId });
  return getPostForViewer(viewerId, postId);
}

export async function listReactions(viewerId: string, postId: string) {
  await connectDB();
  const post = (await Post.findById(postId).lean()) as unknown as PostDoc | null;
  if (!post) throw notFound("Post not found");
  const friendIds = new Set(await getFriendIds(viewerId));
  if (!(await canViewPost(viewerId, post, friendIds))) throw notFound("Post not found");
  const docs = await Reaction.find({ postId }).sort({ createdAt: -1 }).limit(100).lean();
  const users = await getUsersByIds(docs.map((d) => String(d.userId)));
  return docs.map((d) => ({
    userId: String(d.userId),
    name: users.get(String(d.userId))?.name ?? "Unknown",
    avatarHue: users.get(String(d.userId))?.avatarHue ?? 210,
    type: d.type,
  }));
}

export async function addComment(viewerId: string, postId: string, text: string, parentId?: string | null) {
  await connectDB();
  const post = (await Post.findById(postId).lean()) as unknown as PostDoc | null;
  if (!post) throw notFound("Post not found");
  const friendIds = new Set(await getFriendIds(viewerId));
  if (!(await canViewPost(viewerId, post, friendIds))) throw notFound("Post not found");
  if (parentId) {
    const parent = await Comment.findOne({ _id: parentId, postId }).select("_id").lean();
    if (!parent) throw badRequest("Parent comment not found on this post");
  }
  const me = await User.findById(viewerId).select("name").lean();
  const comment = await Comment.create({
    postId: new Types.ObjectId(postId),
    authorId: new Types.ObjectId(viewerId),
    authorName: me?.name ?? "",
    text,
    parentId: parentId ? new Types.ObjectId(parentId) : null,
  });
  await Post.updateOne({ _id: postId }, { $inc: { commentCount: 1 } });
  await notify({ userId: String(post.authorId), actorId: viewerId, actorName: me?.name ?? "", type: "comment", text: `${me?.name ?? "Someone"} commented on your post`, link: `/posts/${postId}` });
  publish({ type: "comment.created", entity: "comment", entityId: String(comment._id), actorId: viewerId });
  return toCommentDTO(comment.toObject(), viewerId);
}

export function toCommentDTO(c: Record<string, unknown>, _viewerId?: string): CommentDTO {
  return {
    id: String(c._id),
    postId: String(c.postId),
    authorId: String(c.authorId),
    authorName: String(c.authorName),
    authorAvatarHue: 210,
    text: String(c.text),
    parentId: c.parentId ? String(c.parentId) : null,
    createdAt: new Date(c.createdAt as string).toISOString(),
  };
}

export async function listComments(viewerId: string, postId: string) {
  await connectDB();
  const post = (await Post.findById(postId).lean()) as unknown as PostDoc | null;
  if (!post) throw notFound("Post not found");
  const friendIds = new Set(await getFriendIds(viewerId));
  if (!(await canViewPost(viewerId, post, friendIds))) throw notFound("Post not found");
  const docs = await Comment.find({ postId }).sort({ createdAt: 1, _id: 1 }).limit(200).lean();
  const users = await getUsersByIds(docs.map((d) => String(d.authorId)));
  return docs.map((d) => {
    const dto = toCommentDTO(d as never);
    dto.authorAvatarHue = users.get(String(d.authorId))?.avatarHue ?? 210;
    return dto;
  });
}

export async function sharePost(viewerId: string, postId: string, text: string, audience: string) {
  await connectDB();
  const original = (await Post.findById(postId).lean()) as unknown as PostDoc | null;
  if (!original) throw notFound("Post not found");
  const friendIds = new Set(await getFriendIds(viewerId));
  if (!(await canViewPost(viewerId, original, friendIds))) throw notFound("Post not found");
  const me = await User.findById(viewerId).select("name").lean();
  const shared = await Post.create({
    authorId: new Types.ObjectId(viewerId),
    authorName: me?.name ?? "",
    text,
    mediaKind: "none",
    audience: audience as "public" | "friends" | "private",
    sharedFromId: new Types.ObjectId(postId),
  });
  await Post.updateOne({ _id: postId }, { $inc: { shareCount: 1 } });
  await notify({ userId: String(original.authorId), actorId: viewerId, actorName: me?.name ?? "", type: "share", text: `${me?.name ?? "Someone"} shared your post`, link: `/posts/${postId}` });
  publish({ type: "post.shared", entity: "post", entityId: String(shared._id), actorId: viewerId });
  const [dto] = await hydratePosts(viewerId, [shared.toObject() as PostDoc], friendIds);
  return dto;
}

export async function hidePost(viewerId: string, postId: string) {
  await connectDB();
  const post = await Post.findById(postId).select("_id").lean();
  if (!post) throw notFound("Post not found");
  await HiddenPost.updateOne({ userId: viewerId, postId }, { $setOnInsert: { userId: viewerId, postId } }, { upsert: true });
}

export async function toggleSavePost(viewerId: string, postId: string) {
  await connectDB();
  const post = (await Post.findById(postId).lean()) as unknown as PostDoc | null;
  if (!post) throw notFound("Post not found");
  const friendIds = new Set(await getFriendIds(viewerId));
  if (!(await canViewPost(viewerId, post, friendIds))) throw notFound("Post not found");
  const existing = await SavedItem.findOne({ userId: viewerId, kind: "post", refId: postId }).lean();
  if (existing) {
    await SavedItem.deleteOne({ _id: existing._id });
    return { saved: false };
  }
  await SavedItem.create({ userId: new Types.ObjectId(viewerId), kind: "post", refId: new Types.ObjectId(postId) });
  return { saved: true };
}

export async function listSavedPosts(viewerId: string) {
  await connectDB();
  const saved = await SavedItem.find({ userId: viewerId, kind: "post" }).sort({ createdAt: -1 }).limit(100).lean();
  if (saved.length === 0) return [];
  const posts = (await Post.find({ _id: { $in: saved.map((s) => s.refId) } }).lean()) as unknown as PostDoc[];
  const friendIds = new Set(await getFriendIds(viewerId));
  const visible: PostDoc[] = [];
  for (const p of posts) {
    if (await canViewPost(viewerId, p, friendIds)) visible.push(p);
  }
  visible.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return hydratePosts(viewerId, visible, friendIds);
}

export async function listUserPosts(viewerId: string, targetId: string, cursorRaw: string | null, limitRaw: string | null) {
  await connectDB();
  const target = await User.findById(targetId).select("_id").lean();
  if (!target) throw notFound("User not found");
  const limit = clampLimit(limitRaw);
  const cursor = decodeCursor(cursorRaw);
  const friendIds = new Set(await getFriendIds(viewerId));
  const isSelf = viewerId === targetId;
  const filter: Record<string, unknown> = {
    authorId: targetId,
    groupId: null,
    ...(isSelf ? {} : { $or: [{ audience: "public" }, ...(friendIds.has(targetId) ? [{ audience: "friends" }] : [])] }),
    ...(cursor ? cursorFilter(cursor) : {}),
  };
  const docs = (await Post.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit + 1).lean()) as unknown as PostDoc[];
  const page = docs.slice(0, limit);
  const last = page[page.length - 1];
  return {
    posts: await hydratePosts(viewerId, page, friendIds),
    nextCursor: docs.length > limit && last ? encodeCursor(last.createdAt, String(last._id)) : null,
  };
}

export async function listWatch(viewerId: string, cursorRaw: string | null, limitRaw: string | null, category?: string) {
  await connectDB();
  const limit = clampLimit(limitRaw);
  const cursor = decodeCursor(cursorRaw);
  const friendIds = new Set(await getFriendIds(viewerId));
  const filter: Record<string, unknown> = {
    mediaKind: "video",
    groupId: null,
    $or: [{ audience: "public" }, { authorId: viewerId }, ...(friendIds.size ? [{ audience: "friends", authorId: { $in: [...friendIds] } }] : [])],
    ...(category ? { category } : {}),
    ...(cursor ? cursorFilter(cursor) : {}),
  };
  const docs = (await Post.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit + 1).lean()) as unknown as PostDoc[];
  const page = docs.slice(0, limit);
  const last = page[page.length - 1];
  return {
    posts: await hydratePosts(viewerId, page, friendIds),
    nextCursor: docs.length > limit && last ? encodeCursor(last.createdAt, String(last._id)) : null,
  };
}

export async function listMemories(viewerId: string) {
  await connectDB();
  const now = new Date();
  const mmdd = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const friendIds = new Set(await getFriendIds(viewerId));
  const docs = (await Post.find({ authorId: viewerId, groupId: null })
    .sort({ createdAt: -1 })
    .limit(200)
    .lean()) as unknown as PostDoc[];
  const memories = docs.filter((p) => {
    const d = new Date(p.createdAt);
    const m = `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return m === mmdd && d.getFullYear() < now.getFullYear();
  });
  return hydratePosts(viewerId, memories, friendIds);
}
