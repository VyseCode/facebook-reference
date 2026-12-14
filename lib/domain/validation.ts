import { z } from "zod";

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const registerSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    password: z.string().min(8).max(128),
    name: z.string().trim().min(1).max(80),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    password: z.string().min(1).max(128),
  })
  .strict();

export const createPostSchema = z
  .object({
    text: z.string().trim().max(2000).default(""),
    mediaKind: z.enum(["none", "photo", "video"]).default("none"),
    mediaHue: z.number().int().min(0).max(360).optional(),
    mediaLabel: z.string().trim().max(120).default(""),
    audience: z.enum(["public", "friends", "private"]).default("public"),
    feeling: z.string().trim().max(40).default(""),
    groupId: objectId.nullable().optional(),
    category: z.string().trim().max(40).default(""),
    durationSec: z.number().int().min(0).max(86400).default(0),
  })
  .strict()
  .refine((v) => v.text.length > 0 || v.mediaKind !== "none", { message: "Post needs text or media" });

export const updatePostSchema = z
  .object({
    text: z.string().trim().min(1).max(2000).optional(),
    audience: z.enum(["public", "friends", "private"]).optional(),
    feeling: z.string().trim().max(40).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "Empty update" });

export const reactSchema = z
  .object({
    type: z.enum(["like", "love", "haha", "wow", "sad", "angry"]),
  })
  .strict();

export const commentSchema = z
  .object({
    text: z.string().trim().min(1).max(1000),
    parentId: objectId.nullable().optional(),
  })
  .strict();

export const shareSchema = z
  .object({
    text: z.string().trim().max(2000).default(""),
    audience: z.enum(["public", "friends", "private"]).default("public"),
  })
  .strict();

export const storySchema = z
  .object({
    text: z.string().trim().max(200).default(""),
    hue: z.number().int().min(0).max(360).optional(),
  })
  .strict();

export const friendRequestSchema = z.object({ toUserId: objectId }).strict();

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    bio: z.string().trim().max(300).optional(),
    city: z.string().trim().max(80).optional(),
    work: z.string().trim().max(120).optional(),
    coverHue: z.number().int().min(0).max(360).optional(),
    avatarHue: z.number().int().min(0).max(360).optional(),
    birthday: z.string().regex(/^\d{2}-\d{2}$/).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "Empty update" });

export const createGroupSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(1000).default(""),
    rules: z.string().trim().max(2000).default(""),
    privacy: z.enum(["public", "private"]).default("public"),
    hue: z.number().int().min(0).max(360).optional(),
  })
  .strict();

export const groupPostSchema = z
  .object({
    text: z.string().trim().max(2000).default(""),
    mediaKind: z.enum(["none", "photo", "video"]).default("none"),
    mediaHue: z.number().int().min(0).max(360).optional(),
    mediaLabel: z.string().trim().max(120).default(""),
    feeling: z.string().trim().max(40).default(""),
  })
  .strict()
  .refine((v) => v.text.length > 0 || v.mediaKind !== "none", { message: "Post needs text or media" });

export const memberRoleSchema = z.object({ role: z.enum(["admin", "member"]) }).strict();

export const createListingSchema = z
  .object({
    title: z.string().trim().min(1).max(140),
    description: z.string().trim().max(1500).default(""),
    price: z.number().min(0).max(1000000),
    category: z.enum(["Vehicles", "Electronics", "Home & Garden", "Clothing", "Books & Media", "Sports", "Toys & Games", "Other"]).default("Other"),
    condition: z.enum(["New", "Like new", "Good", "Fair"]).default("Good"),
    hue: z.number().int().min(0).max(360).optional(),
    location: z.string().trim().max(80).default(""),
  })
  .strict();

export const messageSellerSchema = z.object({ text: z.string().trim().min(1).max(2000) }).strict();

export const savedSearchSchema = z
  .object({
    query: z.string().trim().min(1).max(100),
    category: z.string().trim().max(40).default(""),
    maxPrice: z.number().min(0).max(1000000).optional(),
  })
  .strict();

export const chatMessageSchema = z.object({ text: z.string().trim().min(1).max(2000) }).strict();

export const openChatSchema = z.object({ userId: objectId }).strict();

export const rsvpSchema = z.object({ status: z.enum(["going", "interested"]) }).strict();

export const settingsSchema = z
  .object({
    notifyLikes: z.boolean().optional(),
    notifyComments: z.boolean().optional(),
    notifyFriendRequests: z.boolean().optional(),
    notifyMessages: z.boolean().optional(),
    notifyBirthdays: z.boolean().optional(),
    defaultAudience: z.enum(["public", "friends", "private"]).optional(),
    showOnlineStatus: z.boolean().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "Empty update" });

export const paginationQuery = z.object({
  cursor: z.string().max(500).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const searchQuery = z.object({
  q: z.string().trim().min(2).max(100),
  type: z.enum(["all", "people", "posts", "groups", "marketplace"]).default("all"),
});
