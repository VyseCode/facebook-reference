import { connectDB } from "../db";
import { User } from "../../models/User";
import { Post } from "../../models/Post";
import { Group } from "../../models/Group";
import { Listing } from "../../models/Listing";
import { getFriendIds, toPublicUser } from "./users";
import { hydratePosts } from "./posts";
import { escapeRegex } from "../pagination";
import { badRequest } from "../errors";

export async function globalSearch(viewerId: string, qRaw: string, type: string) {
  await connectDB();
  const q = qRaw.trim().slice(0, 100);
  if (q.length < 2) throw badRequest("Search needs at least 2 characters");
  const rx = new RegExp(escapeRegex(q), "i");
  const want = (t: string) => type === "all" || type === t;

  const [people, posts, groups, listings] = await Promise.all([
    want("people")
      ? User.find({ $or: [{ name: rx }, { city: rx }, { work: rx }], _id: { $ne: viewerId } }).select("_id email name bio city work coverHue avatarHue birthday joinedAt lastActiveAt").limit(10).lean()
      : Promise.resolve([]),
    want("posts")
      ? Post.find({ text: rx, groupId: null, $or: [{ audience: "public" }, { authorId: viewerId }] }).sort({ createdAt: -1 }).limit(10).lean()
      : Promise.resolve([]),
    want("groups")
      ? Group.find({ $or: [{ name: rx }, { description: rx }] }).limit(10).lean()
      : Promise.resolve([]),
    want("marketplace")
      ? Listing.find({ status: "active", $or: [{ title: rx }, { description: rx }] }).limit(10).lean()
      : Promise.resolve([]),
  ]);

  const friendIds = new Set(await getFriendIds(viewerId));
  const hydratedPosts = posts.length ? await hydratePosts(viewerId, posts as never, friendIds) : [];
  return {
    people: (people as never[]).map((p) => toPublicUser(p as never)),
    posts: hydratedPosts,
    groups: (groups as never[]).map((g) => {
      const r = g as unknown as Record<string, unknown>;
      return { id: String(r._id), name: String(r.name), description: String(r.description ?? ""), hue: Number(r.hue ?? 210), memberCount: Number(r.memberCount ?? 0), privacy: String(r.privacy) };
    }),
    marketplace: (listings as never[]).map((l) => {
      const r = l as unknown as Record<string, unknown>;
      return { id: String(r._id), title: String(r.title), priceMinor: Number(r.priceMinor), price: Number(r.priceMinor) / 100, category: String(r.category), hue: Number(r.hue ?? 210), sellerName: String(r.sellerName) };
    }),
  };
}
