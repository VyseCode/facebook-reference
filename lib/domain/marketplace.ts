import { Types } from "mongoose";
import { connectDB } from "../db";
import { Listing, LISTING_CATEGORIES } from "../../models/Listing";
import { SavedItem } from "../../models/SavedItem";
import { SavedSearch } from "../../models/SavedSearch";
import { User } from "../../models/User";
import { openOrCreateChat } from "./chats";
import { notify } from "./notifications";
import { publish } from "../events";
import { badRequest, notFound } from "../errors";
import { escapeRegex } from "../pagination";
import type { ListingDTO } from "./types";

function toDTO(l: Record<string, unknown>, savedSet: Set<string>, matchSet: Set<string>): ListingDTO {
  const priceMinor = Number(l.priceMinor ?? 0);
  return {
    id: String(l._id),
    sellerId: String(l.sellerId),
    sellerName: String(l.sellerName),
    title: String(l.title),
    description: String(l.description ?? ""),
    priceMinor,
    price: priceMinor / 100,
    category: String(l.category),
    condition: String(l.condition),
    hue: Number(l.hue ?? 210),
    location: String(l.location ?? ""),
    status: String(l.status),
    saved: savedSet.has(String(l._id)),
    isNewMatch: matchSet.has(String(l._id)),
    createdAt: new Date(l.createdAt as string).toISOString(),
  };
}

async function savedSetFor(viewerId: string, ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const docs = await SavedItem.find({ userId: viewerId, kind: "listing", refId: { $in: ids } }).select("refId").lean();
  return new Set(docs.map((d) => String(d.refId)));
}

async function matchSetFor(viewerId: string, listings: Record<string, unknown>[]): Promise<Set<string>> {
  const searches = await SavedSearch.find({ userId: viewerId }).limit(20).lean();
  const set = new Set<string>();
  if (searches.length === 0) return set;
  for (const l of listings) {
    for (const s of searches) {
      const q = s.query.toLowerCase();
      const hay = `${l.title} ${l.description}`.toLowerCase();
      const qOk = !q || hay.includes(q);
      const cOk = !s.category || s.category === l.category;
      const pOk = !s.maxPriceMinor || Number(l.priceMinor) <= s.maxPriceMinor;
      if (qOk && cOk && pOk) { set.add(String(l._id)); break; }
    }
  }
  return set;
}

export async function listListings(viewerId: string, opts: { q?: string; category?: string; sort?: string; savedOnly?: boolean }) {
  await connectDB();
  const filter: Record<string, unknown> = { status: "active" };
  if (opts.category && (LISTING_CATEGORIES as readonly string[]).includes(opts.category)) filter.category = opts.category;
  if (opts.q) {
    const rx = new RegExp(escapeRegex(opts.q.trim().slice(0, 100)), "i");
    filter.$or = [{ title: rx }, { description: rx }];
  }
  let docs: Record<string, unknown>[];
  if (opts.savedOnly) {
    const saved = await SavedItem.find({ userId: viewerId, kind: "listing" }).select("refId").lean();
    filter._id = { $in: saved.map((s) => s.refId) };
    docs = (await Listing.find(filter).sort({ createdAt: -1 }).limit(100).lean()) as never[];
  } else {
    const sort = (opts.sort === "price_asc" ? { priceMinor: 1, createdAt: -1 } : opts.sort === "price_desc" ? { priceMinor: -1, createdAt: -1 } : { createdAt: -1, _id: -1 }) as Record<string, 1 | -1>;
    docs = (await Listing.find(filter).sort(sort).limit(60).lean()) as never[];
  }
  const savedSet = await savedSetFor(viewerId, docs.map((d) => String(d._id)));
  const matchSet = await matchSetFor(viewerId, docs);
  return docs.map((d) => toDTO(d, savedSet, matchSet));
}

export async function createListing(viewerId: string, input: {
  title: string; description: string; price: number; category: string; condition: string; hue?: number; location: string;
}) {
  await connectDB();
  const me = await User.findById(viewerId).select("name").lean();
  if (!me) throw notFound("User not found");
  const listing = await Listing.create({
    sellerId: new Types.ObjectId(viewerId),
    sellerName: me.name,
    title: input.title,
    description: input.description,
    priceMinor: Math.round(input.price * 100),
    category: input.category as typeof LISTING_CATEGORIES[number],
    condition: input.condition as "New" | "Like new" | "Good" | "Fair",
    hue: input.hue ?? 210,
    location: input.location,
  });
  publish({ type: "listing.created", entity: "listing", entityId: String(listing._id), actorId: viewerId });
  return toDTO(listing.toObject() as never, new Set(), new Set());
}

export async function getListing(viewerId: string, id: string): Promise<ListingDTO> {
  await connectDB();
  const doc = await Listing.findById(id).lean();
  if (!doc) throw notFound("Listing not found");
  const savedSet = await savedSetFor(viewerId, [id]);
  const matchSet = await matchSetFor(viewerId, [doc as never]);
  return toDTO(doc as never, savedSet, matchSet);
}

export async function toggleSaveListing(viewerId: string, id: string) {
  await connectDB();
  const doc = await Listing.findById(id).select("_id").lean();
  if (!doc) throw notFound("Listing not found");
  const existing = await SavedItem.findOne({ userId: viewerId, kind: "listing", refId: id }).lean();
  if (existing) {
    await SavedItem.deleteOne({ _id: existing._id });
    return { saved: false };
  }
  await SavedItem.create({ userId: new Types.ObjectId(viewerId), kind: "listing", refId: new Types.ObjectId(id) });
  return { saved: true };
}

export async function messageSeller(viewerId: string, listingId: string, text: string) {
  await connectDB();
  const listing = await Listing.findById(listingId).lean();
  if (!listing) throw notFound("Listing not found");
  if (String(listing.sellerId) === viewerId) throw badRequest("You cannot message yourself about your own listing");
  const chat = await openOrCreateChat(viewerId, String(listing.sellerId));
  const { sendMessage } = await import("./chats");
  const msg = await sendMessage(viewerId, chat.id, text);
  const me = await User.findById(viewerId).select("name").lean();
  await notify({ userId: String(listing.sellerId), actorId: viewerId, actorName: me?.name ?? "", type: "message", text: `${me?.name ?? "Someone"} messaged you about "${listing.title}"`, link: `/messages` });
  publish({ type: "listing.messaged", entity: "listing", entityId: listingId, actorId: viewerId });
  return { chat, message: msg };
}

/** Creative enhancement: saved searches with simulated new-match alerts. */
export async function createSavedSearch(viewerId: string, input: { query: string; category: string; maxPrice?: number }) {
  await connectDB();
  const doc = await SavedSearch.create({
    userId: new Types.ObjectId(viewerId),
    query: input.query,
    category: input.category as typeof LISTING_CATEGORIES[number],
    maxPriceMinor: input.maxPrice ? Math.round(input.maxPrice * 100) : 0,
  });
  return { id: String(doc._id), query: doc.query, category: doc.category, maxPriceMinor: doc.maxPriceMinor, createdAt: new Date(doc.createdAt).toISOString() };
}

export async function listSavedSearches(viewerId: string) {
  await connectDB();
  const docs = await SavedSearch.find({ userId: viewerId }).sort({ createdAt: -1 }).limit(20).lean();
  // Simulated alert check: count current matches per search.
  const result = [];
  for (const s of docs) {
    const filter: Record<string, unknown> = { status: "active" };
    if (s.category) filter.category = s.category;
    if (s.maxPriceMinor) filter.priceMinor = { $lte: s.maxPriceMinor };
    if (s.query) {
      const rx = new RegExp(escapeRegex(s.query), "i");
      filter.$or = [{ title: rx }, { description: rx }];
    }
    const matches = await Listing.countDocuments(filter);
    result.push({ id: String(s._id), query: s.query, category: s.category, maxPriceMinor: s.maxPriceMinor, matches, simulated: true });
  }
  return result;
}

export async function deleteSavedSearch(viewerId: string, id: string) {
  await connectDB();
  const res = await SavedSearch.deleteOne({ _id: id, userId: viewerId });
  if (res.deletedCount === 0) throw notFound("Saved search not found");
  return { deleted: true };
}
