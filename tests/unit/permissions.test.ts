import { test } from "node:test";
import assert from "node:assert/strict";
import { toPublicUser } from "../../lib/domain/users";
import { initials } from "../../components/ui/Avatar";
import { timeAgo, formatMoney, formatCount } from "../../lib/format";
import { formatDuration } from "../../components/ui/GradientMedia";

test("toPublicUser never leaks passwordHash", () => {
  const dto = toPublicUser({
    _id: "507f1f77bcf86cd799439011",
    email: "maya@example.test",
    passwordHash: "$2a$12$secretsecretsecret",
    name: "Maya Chen",
    bio: "", city: "Portland", work: "", coverHue: 280, avatarHue: 280, birthday: "01-01",
    joinedAt: new Date("2024-01-01"), lastActiveAt: new Date("2026-01-01"),
  } as never);
  assert.equal("passwordHash" in dto, false);
  assert.equal(dto.id, "507f1f77bcf86cd799439011");
  assert.equal(dto.name, "Maya Chen");
});

test("initials handles one-word and multi-word names", () => {
  assert.equal(initials("Maya Chen"), "MC");
  assert.equal(initials("Madonna"), "MA");
  assert.equal(initials("  Jean Luc Picard "), "JP");
});

test("timeAgo buckets correctly", () => {
  const now = Date.now();
  assert.equal(timeAgo(new Date(now - 30_000).toISOString()), "Just now");
  assert.equal(timeAgo(new Date(now - 5 * 60_000).toISOString()), "5m");
  assert.equal(timeAgo(new Date(now - 3 * 3600_000).toISOString()), "3h");
  assert.equal(timeAgo(new Date(now - 2 * 86400_000).toISOString()), "2d");
});

test("formatMoney renders dollars from minor units", () => {
  assert.equal(formatMoney(1890000), "$18,900");
  assert.equal(formatMoney(45000), "$450");
  assert.equal(formatMoney(1999), "$19.99");
  assert.equal(formatMoney(0), "$0");
});

test("formatCount abbreviates thousands and millions", () => {
  assert.equal(formatCount(42), "42");
  assert.equal(formatCount(1500), "1.5K");
  assert.equal(formatCount(2000000), "2M");
});

test("formatDuration renders m:ss", () => {
  assert.equal(formatDuration(62), "1:02");
  assert.equal(formatDuration(600), "10:00");
  assert.equal(formatDuration(5), "0:05");
});
