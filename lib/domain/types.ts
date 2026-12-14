export type PublicUser = {
  id: string;
  email: string;
  name: string;
  bio: string;
  city: string;
  work: string;
  coverHue: number;
  avatarHue: number;
  birthday: string;
  joinedAt: string;
  lastActiveAt: string;
};

export type ReactionCounts = { like: number; love: number; haha: number; wow: number; sad: number; angry: number };

export type PostDTO = {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarHue: number;
  text: string;
  mediaKind: "none" | "photo" | "video";
  mediaHue: number;
  mediaLabel: string;
  audience: "public" | "friends" | "private";
  feeling: string;
  groupId: string | null;
  groupName?: string;
  sharedFromId: string | null;
  sharedFrom?: PostDTO | null;
  category: string;
  durationSec: number;
  reactions: ReactionCounts;
  totalReactions: number;
  myReaction: string | null;
  commentCount: number;
  shareCount: number;
  saved: boolean;
  whyReasons: string[];
  createdAt: string;
  updatedAt: string;
};

export type CommentDTO = {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorAvatarHue: number;
  text: string;
  parentId: string | null;
  createdAt: string;
};

export type StoryDTO = {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarHue: number;
  text: string;
  hue: number;
  seen: boolean;
  mine: boolean;
  createdAt: string;
  expiresAt: string;
};

export type GroupDTO = {
  id: string;
  name: string;
  description: string;
  rules: string;
  privacy: "public" | "private";
  hue: number;
  ownerId: string;
  memberCount: number;
  postCount: number;
  myRole: "admin" | "member" | null;
  createdAt: string;
};

export type ListingDTO = {
  id: string;
  sellerId: string;
  sellerName: string;
  title: string;
  description: string;
  priceMinor: number;
  price: number;
  category: string;
  condition: string;
  hue: number;
  location: string;
  status: string;
  saved: boolean;
  isNewMatch: boolean;
  createdAt: string;
};

export type NotificationDTO = {
  id: string;
  actorId: string | null;
  actorName: string;
  type: string;
  text: string;
  link: string;
  read: boolean;
  createdAt: string;
};

export type ChatDTO = {
  id: string;
  otherUserId: string;
  otherUserName: string;
  otherAvatarHue: number;
  lastMessageAt: string;
  lastMessageText: string;
  unreadCount: number;
};

export type MessageDTO = {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  text: string;
  read: boolean;
  createdAt: string;
};

export type EventDTO = {
  id: string;
  title: string;
  description: string;
  hostId: string;
  hostName: string;
  location: string;
  startsAt: string;
  hue: number;
  goingCount: number;
  interestedCount: number;
  myRsvp: "going" | "interested" | null;
};

export type FriendDTO = PublicUser & { mutualCount?: number; online?: boolean };
