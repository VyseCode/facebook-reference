import { test } from "node:test";
import assert from "node:assert/strict";
import {
  registerSchema, loginSchema, createPostSchema, updatePostSchema, reactSchema,
  commentSchema, storySchema, friendRequestSchema, updateProfileSchema,
  createGroupSchema, createListingSchema, settingsSchema, chatMessageSchema,
} from "../../lib/domain/validation";
import { clampLimit, encodeCursor, decodeCursor, escapeRegex } from "../../lib/pagination";
import { pairKey } from "../../lib/domain/users";

test("registerSchema accepts valid payload and lowercases email", () => {
  const v = registerSchema.parse({ email: "  Maya@Example.TEST ", password: "Demo1234!", name: "Maya Chen" });
  assert.equal(v.email, "maya@example.test");
});

test("registerSchema rejects weak password and unknown keys", () => {
  assert.throws(() => registerSchema.parse({ email: "a@b.co", password: "short", name: "A" }));
  assert.throws(() => registerSchema.parse({ email: "a@b.co", password: "longenough1", name: "A", role: "admin" }));
});

test("loginSchema rejects missing password", () => {
  assert.throws(() => loginSchema.parse({ email: "a@b.co" }));
});

test("createPostSchema requires text or media", () => {
  assert.throws(() => createPostSchema.parse({ text: "", mediaKind: "none" }));
  const ok = createPostSchema.parse({ text: "hello", mediaKind: "none" });
  assert.equal(ok.text, "hello");
  const photoOnly = createPostSchema.parse({ text: "", mediaKind: "photo" });
  assert.equal(photoOnly.mediaKind, "photo");
});

test("createPostSchema rejects bad audience enum", () => {
  assert.throws(() => createPostSchema.parse({ text: "hi", audience: "everyone" }));
});

test("updatePostSchema rejects empty patch and locked fields", () => {
  assert.throws(() => updatePostSchema.parse({}));
  assert.throws(() => updatePostSchema.parse({ authorId: "x" }));
  assert.equal(updatePostSchema.parse({ text: "new" }).text, "new");
});

test("reactSchema only allows known reaction types", () => {
  assert.equal(reactSchema.parse({ type: "love" }).type, "love");
  assert.throws(() => reactSchema.parse({ type: "meh" }));
});

test("commentSchema trims and enforces min length", () => {
  assert.equal(commentSchema.parse({ text: "  hi  " }).text, "hi");
  assert.throws(() => commentSchema.parse({ text: "   " }));
});

test("storySchema hue bounds", () => {
  assert.equal(storySchema.parse({ text: "x", hue: 360 }).hue, 360);
  assert.throws(() => storySchema.parse({ text: "x", hue: 361 }));
});

test("friendRequestSchema requires ObjectId", () => {
  assert.throws(() => friendRequestSchema.parse({ toUserId: "nope" }));
  assert.equal(friendRequestSchema.parse({ toUserId: "507f1f77bcf86cd799439011" }).toUserId, "507f1f77bcf86cd799439011");
});

test("updateProfileSchema locks identity fields", () => {
  assert.throws(() => updateProfileSchema.parse({ email: "new@x.co" }));
  assert.throws(() => updateProfileSchema.parse({}));
  assert.equal(updateProfileSchema.parse({ city: "Portland" }).city, "Portland");
});

test("createGroupSchema defaults privacy public", () => {
  const v = createGroupSchema.parse({ name: "Hikers" });
  assert.equal(v.privacy, "public");
});

test("createListingSchema validates price and category", () => {
  assert.equal(createListingSchema.parse({ title: "Bike", price: 100 }).category, "Other");
  assert.throws(() => createListingSchema.parse({ title: "Bike", price: -5 }));
  assert.throws(() => createListingSchema.parse({ title: "Bike", price: 10, category: "Spaceships" }));
});

test("settingsSchema rejects empty patch", () => {
  assert.throws(() => settingsSchema.parse({}));
  assert.equal(settingsSchema.parse({ notifyLikes: false }).notifyLikes, false);
});

test("chatMessageSchema rejects empty text", () => {
  assert.throws(() => chatMessageSchema.parse({ text: "" }));
});

test("clampLimit clamps to [1,100] with default 20", () => {
  assert.equal(clampLimit(null), 20);
  assert.equal(clampLimit("500"), 100);
  assert.equal(clampLimit("0"), 1);
  assert.equal(clampLimit("7"), 7);
  assert.equal(clampLimit("abc"), 20);
});

test("cursor encode/decode round-trips and rejects tampering", () => {
  const d = new Date("2026-01-15T10:00:00.000Z");
  const id = "507f1f77bcf86cd799439011";
  const decoded = decodeCursor(encodeCursor(d, id));
  assert.equal(decoded?.id, id);
  assert.equal(decoded?.createdAt.toISOString(), d.toISOString());
  assert.equal(decodeCursor("not-a-cursor"), null);
  assert.equal(decodeCursor(Buffer.from(JSON.stringify({ c: "x", i: "bad" })).toString("base64url")), null);
  assert.equal(decodeCursor(null), null);
});

test("escapeRegex neutralizes regex metacharacters", () => {
  assert.equal(escapeRegex(".*"), "\\.\\*");
  assert.equal(escapeRegex("a+b?"), "a\\+b\\?");
  assert.equal(escapeRegex("plain"), "plain");
});

test("pairKey orders ids canonically", () => {
  assert.deepEqual(pairKey("b", "a"), ["a", "b"]);
  assert.deepEqual(pairKey("a", "b"), ["a", "b"]);
});
