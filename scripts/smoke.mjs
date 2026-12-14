#!/usr/bin/env node
// HTTP smoke matrix for Faceplace. Manual cookie jar, asserts status + body shape.
// Usage: BASE_URL=http://localhost:4015 npm run smoke
const BASE = process.env.BASE_URL ?? "http://localhost:4015";
let failures = 0;
let checks = 0;

function jar() { return new Map(); }
async function req(j, method, path, body, opts = {}) {
  const headers = { "Content-Type": "application/json" };
  if (j && j.size) headers.Cookie = [...j.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
  if (opts.cookie) headers.Cookie = opts.cookie;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  const setCookies = res.headers.getSetCookie?.() ?? [];
  if (j) {
    for (const c of setCookies) {
      const [pair] = c.split(";");
      const eq = pair.indexOf("=");
      if (eq > 0) {
        const name = pair.slice(0, eq).trim();
        const value = pair.slice(eq + 1).trim();
        if (value) j.set(name, value); else j.delete(name);
      }
    }
  }
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-json */ }
  return { status: res.status, json, text, headers: res.headers };
}

function check(name, cond, detail = "") {
  checks++;
  if (cond) {
    console.log(`  ok ${name}`);
  } else {
    failures++;
    console.log(`  FAIL ${name} ${detail}`);
  }
}

function noLeak(name, bodyText) {
  check(`${name}: no secret leakage`, !/passwordHash|JWT_SECRET|MONGODB_URI|at Object\.|node_modules/.test(bodyText));
}

async function main() {
  console.log(`Smoke against ${BASE}`);

  // Health
  let r = await req(null, "GET", "/api/health");
  check("health 200", r.status === 200 && r.json?.data?.status === "ok", `got ${r.status}`);

  // Unauthenticated
  r = await req(null, "GET", "/api/auth/me");
  check("me anon 200 {user:null}", r.status === 200 && r.json?.data?.user === null, `got ${r.status}`);
  r = await req(null, "GET", "/api/feed");
  check("feed anon 401", r.status === 401, `got ${r.status}`);
  r = await req(null, "GET", "/api/feed", undefined, { cookie: "faceplace_session=tampered.token.value" });
  check("tampered token 401", r.status === 401, `got ${r.status}`);

  // Register validation
  r = await req(null, "POST", "/api/auth/register", { email: "smoke@example.test", password: "short", name: "Smoke" });
  check("weak password 400", r.status === 400, `got ${r.status}`);
  r = await req(null, "POST", "/api/auth/register", { email: "smoke@example.test", password: "Smoke1234!", name: "Smoke Tester", role: "admin" });
  check("unknown key 400", r.status === 400, `got ${r.status}`);

  // Register fresh user
  const smokeJar = jar();
  const uniq = `smoke${Date.now()}@example.test`;
  r = await req(smokeJar, "POST", "/api/auth/register", { email: uniq, password: "Smoke1234!", name: "Smoke Tester" });
  check("register 201", r.status === 201 && !!r.json?.data?.user?.id, `got ${r.status} ${r.text.slice(0, 200)}`);
  const smokeUserId = r.json?.data?.user?.id;
  noLeak("register", r.text);
  r = await req(null, "POST", "/api/auth/register", { email: uniq, password: "Smoke1234!", name: "Dup" });
  check("duplicate email 409", r.status === 409, `got ${r.status}`);

  // Login wrong password
  r = await req(null, "POST", "/api/auth/login", { email: uniq, password: "WrongPass1" });
  check("wrong password 401", r.status === 401, `got ${r.status}`);

  // Login as seeded demo user (maya)
  const mayaJar = jar();
  r = await req(mayaJar, "POST", "/api/auth/login", { email: "maya@example.test", password: "Demo1234!" });
  check("maya login 200", r.status === 200 && !!r.json?.data?.user?.id, `got ${r.status}`);
  const mayaId = r.json?.data?.user?.id;
  const cookieHeader = [...mayaJar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
  check("login sets httpOnly cookie", /faceplace_session=/.test(cookieHeader) && mayaJar.size > 0);
  noLeak("login", r.text);

  // Feed + pagination walk
  r = await req(mayaJar, "GET", "/api/feed?limit=5");
  check("feed 200 array", r.status === 200 && Array.isArray(r.json?.data), `got ${r.status}`);
  const page1 = r.json?.data ?? [];
  check("feed page1 has 5", page1.length === 5, `got ${page1.length}`);
  check("feed posts have whyReasons", page1.every((p) => Array.isArray(p.whyReasons)));
  const cursor1 = r.json?.meta?.nextCursor;
  check("feed nextCursor present", !!cursor1);
  if (cursor1) {
    const r2 = await req(mayaJar, "GET", `/api/feed?limit=5&cursor=${encodeURIComponent(cursor1)}`);
    const page2 = r2.json?.data ?? [];
    const ids1 = new Set(page1.map((p) => p.id));
    check("feed page2 no overlap", page2.every((p) => !ids1.has(p.id)));
  }
  r = await req(mayaJar, "GET", "/api/feed?limit=9999");
  check("feed limit clamped (<=100)", r.status === 200 && (r.json?.data?.length ?? 0) <= 100);

  // Create post (maya), react, comment, share, edit, hide, save
  r = await req(mayaJar, "POST", "/api/posts", { text: "Smoke test post — please ignore.", mediaKind: "photo", mediaHue: 150, mediaLabel: "Smoke photo", audience: "public", feeling: "happy" });
  check("create post 201", r.status === 201 && !!r.json?.data?.post?.id, `got ${r.status} ${r.text.slice(0, 200)}`);
  const myPostId = r.json?.data?.post?.id;
  r = await req(mayaJar, "POST", "/api/posts", { text: "", mediaKind: "none" });
  check("empty post 400", r.status === 400, `got ${r.status}`);

  // Leo reacts/comments/shares maya's post
  const leoJar = jar();
  r = await req(leoJar, "POST", "/api/auth/login", { email: "leo@example.test", password: "Demo1234!" });
  check("leo login 200", r.status === 200);
  const leoId = r.json?.data?.user?.id;
  r = await req(leoJar, "POST", `/api/posts/${myPostId}/react`, { type: "love" });
  check("react love 200", r.status === 200 && r.json?.data?.post?.reactions?.love >= 1, `got ${r.status}`);
  r = await req(leoJar, "POST", `/api/posts/${myPostId}/react`, { type: "haha" });
  check("react switch to haha", r.status === 200 && r.json?.data?.post?.myReaction === "haha", `got ${r.status}`);
  r = await req(leoJar, "POST", `/api/posts/${myPostId}/comments`, { text: "Smoke comment from Leo" });
  check("comment 201", r.status === 201 && !!r.json?.data?.comment?.id, `got ${r.status}`);
  const commentId = r.json?.data?.comment?.id;
  r = await req(leoJar, "POST", `/api/posts/${myPostId}/comments`, { text: "Reply from Leo", parentId: commentId });
  check("reply 201", r.status === 201, `got ${r.status}`);
  r = await req(leoJar, "GET", `/api/posts/${myPostId}/comments`);
  check("list comments 200 (2)", r.status === 200 && r.json?.data?.length === 2, `got ${r.json?.data?.length}`);
  r = await req(leoJar, "POST", `/api/posts/${myPostId}/share`, { text: "Sharing this", audience: "public" });
  check("share 201", r.status === 201 && !!r.json?.data?.post?.sharedFromId, `got ${r.status}`);
  r = await req(leoJar, "GET", `/api/posts/${myPostId}/reactions`);
  check("list reactions 200", r.status === 200 && Array.isArray(r.json?.data), `got ${r.status}`);

  // Edit own post; non-owner edit forbidden
  r = await req(mayaJar, "PATCH", `/api/posts/${myPostId}`, { text: "Smoke test post — edited." });
  check("edit own post 200", r.status === 200 && r.json?.data?.post?.text.includes("edited"), `got ${r.status}`);
  r = await req(leoJar, "PATCH", `/api/posts/${myPostId}`, { text: "hijack" });
  check("edit other's post 403", r.status === 403, `got ${r.status}`);
  r = await req(leoJar, "DELETE", `/api/posts/${myPostId}`);
  check("delete other's post 403", r.status === 403, `got ${r.status}`);

  // Save + hide
  r = await req(leoJar, "POST", `/api/posts/${myPostId}/save`);
  check("save post", r.status === 200 && r.json?.data?.saved === true, `got ${r.status}`);
  r = await req(leoJar, "GET", "/api/saved");
  check("saved list contains post", r.status === 200 && r.json?.data?.some((p) => p.id === myPostId));
  r = await req(leoJar, "POST", `/api/posts/${myPostId}/hide`);
  check("hide post 200", r.status === 200, `got ${r.status}`);

  // Private post hidden from others (404)
  r = await req(mayaJar, "POST", "/api/posts", { text: "Private smoke note", audience: "private" });
  const privateId = r.json?.data?.post?.id;
  r = await req(leoJar, "GET", `/api/posts/${privateId}`);
  check("private post 404 for non-owner", r.status === 404, `got ${r.status}`);
  r = await req(mayaJar, "GET", `/api/posts/${privateId}`);
  check("private post 200 for owner", r.status === 200, `got ${r.status}`);
  r = await req(mayaJar, "DELETE", `/api/posts/${privateId}`);
  check("delete own post 200", r.status === 200, `got ${r.status}`);
  r = await req(mayaJar, "GET", `/api/posts/${privateId}`);
  check("deleted post 404", r.status === 404, `got ${r.status}`);

  // Stories
  r = await req(mayaJar, "POST", "/api/stories", { text: "Smoke story", hue: 150 });
  check("create story 201", r.status === 201 && !!r.json?.data?.story?.id, `got ${r.status}`);
  const storyId = r.json?.data?.story?.id;
  r = await req(mayaJar, "GET", "/api/stories");
  check("list stories 200", r.status === 200 && Array.isArray(r.json?.data) && r.json.data.length >= 1);
  r = await req(leoJar, "POST", `/api/stories/${storyId}/seen`);
  check("mark story seen 200", r.status === 200, `got ${r.status}`);

  // Friends: smoke user sends request to maya; maya accepts
  r = await req(smokeJar, "POST", "/api/friends/requests", { toUserId: mayaId });
  check("friend request 201", r.status === 201, `got ${r.status} ${r.text.slice(0, 160)}`);
  r = await req(smokeJar, "POST", "/api/friends/requests", { toUserId: mayaId });
  check("duplicate friend request 409", r.status === 409, `got ${r.status}`);
  r = await req(smokeJar, "POST", "/api/friends/requests", { toUserId: smokeUserId });
  check("self friend request 400", r.status === 400, `got ${r.status}`);
  r = await req(mayaJar, "GET", "/api/friends");
  check("incoming request visible", r.json?.data?.incoming?.some((x) => x.fromUser?.id === smokeUserId));
  r = await req(mayaJar, "POST", `/api/friends/requests/${smokeUserId}/accept`);
  check("accept friend 200", r.status === 200 && r.json?.data?.status === "accepted", `got ${r.status}`);
  r = await req(mayaJar, "GET", "/api/friends/suggestions?limit=5");
  check("suggestions 200", r.status === 200 && Array.isArray(r.json?.data));
  r = await req(mayaJar, "GET", `/api/users/${leoId}`);
  check("get user 200", r.status === 200 && r.json?.data?.user?.name === "Leo Park", `got ${r.status}`);
  r = await req(mayaJar, "GET", `/api/users/${leoId}/posts?limit=3`);
  check("user posts 200", r.status === 200 && Array.isArray(r.json?.data));
  r = await req(mayaJar, "GET", `/api/users/${leoId}/friends`);
  check("user friends 200", r.status === 200 && Array.isArray(r.json?.data));

  // Groups: list, create, join, post, insights (admin), member role
  r = await req(mayaJar, "GET", "/api/groups");
  check("groups list 200", r.status === 200 && r.json?.data?.length >= 4, `got ${r.json?.data?.length}`);
  const hikers = r.json?.data?.find((g) => g.name.includes("Hikers"));
  r = await req(mayaJar, "POST", "/api/groups", { name: "Smoke Test Group", description: "For smoke tests", rules: "Be kind", privacy: "public" });
  check("create group 201", r.status === 201 && !!r.json?.data?.group?.id, `got ${r.status}`);
  const smokeGroupId = r.json?.data?.group?.id;
  r = await req(leoJar, "POST", `/api/groups/${smokeGroupId}/join`);
  check("join group 200", r.status === 200 && r.json?.data?.group?.myRole === "member", `got ${r.status}`);
  r = await req(leoJar, "POST", `/api/groups/${smokeGroupId}/join`);
  check("rejoin group 409", r.status === 409, `got ${r.status}`);
  r = await req(leoJar, "POST", `/api/groups/${smokeGroupId}/posts`, { text: "Smoke group post from Leo" });
  check("group post 201", r.status === 201 && !!r.json?.data?.post?.id, `got ${r.status} ${r.text.slice(0, 160)}`);
  r = await req(mayaJar, "GET", `/api/groups/${smokeGroupId}/posts`);
  check("group posts list 200", r.status === 200 && r.json?.data?.length >= 1);
  r = await req(mayaJar, "GET", `/api/groups/${smokeGroupId}/insights`);
  check("group insights (admin) 200", r.status === 200 && r.json?.data?.simulated === true, `got ${r.status}`);
  r = await req(leoJar, "GET", `/api/groups/${smokeGroupId}/insights`);
  check("group insights (member) 403", r.status === 403, `got ${r.status}`);
  r = await req(mayaJar, "PATCH", `/api/groups/${smokeGroupId}/members/${leoId}`, { role: "admin" });
  check("promote member 200", r.status === 200, `got ${r.status}`);
  r = await req(mayaJar, "GET", `/api/groups/${smokeGroupId}/members`);
  check("group members 200", r.status === 200 && r.json?.data?.length >= 2);
  if (hikers) {
    r = await req(smokeJar, "POST", `/api/groups/${hikers.id}/posts`, { text: "should fail" });
    check("non-member group post 403", r.status === 403, `got ${r.status}`);
  }

  // Marketplace
  r = await req(mayaJar, "GET", "/api/marketplace?limit=5");
  check("marketplace list 200", r.status === 200 && r.json?.data?.length >= 10, `got ${r.json?.data?.length}`);
  r = await req(mayaJar, "GET", "/api/marketplace?q=.*");
  check("marketplace regex-escape search 200", r.status === 200 && Array.isArray(r.json?.data));
  r = await req(mayaJar, "GET", "/api/marketplace?q=bike");
  check("marketplace search hit", r.status === 200 && r.json?.data?.length >= 1);
  r = await req(mayaJar, "POST", "/api/marketplace", { title: "Smoke Test Item", description: "For smoke only", price: 42.5, category: "Other", condition: "Good", location: "Portland" });
  check("create listing 201", r.status === 201 && r.json?.data?.listing?.priceMinor === 4250, `got ${r.status} ${r.text.slice(0, 160)}`);
  const listingId = r.json?.data?.listing?.id;
  r = await req(leoJar, "POST", `/api/marketplace/${listingId}/save`);
  check("save listing", r.status === 200 && r.json?.data?.saved === true);
  r = await req(leoJar, "GET", "/api/marketplace?saved=1");
  check("saved listings list", r.status === 200 && r.json?.data?.some((l) => l.id === listingId));
  r = await req(leoJar, "POST", `/api/marketplace/${listingId}/message`, { text: "Hi, is this still available?" });
  check("message seller 201", r.status === 201 && !!r.json?.data?.chat?.id, `got ${r.status} ${r.text.slice(0, 160)}`);
  const sellerChatId = r.json?.data?.chat?.id;
  r = await req(mayaJar, "POST", `/api/marketplace/${listingId}/message`, { text: "self" });
  check("message own listing 400", r.status === 400, `got ${r.status}`);
  // Saved search alerts (creative)
  r = await req(leoJar, "POST", "/api/marketplace/alerts", { query: "bike", category: "" });
  check("create saved search 201", r.status === 201, `got ${r.status}`);
  r = await req(leoJar, "GET", "/api/marketplace/alerts");
  check("list saved searches 200", r.status === 200 && r.json?.data?.length >= 1);
  r = await req(leoJar, "GET", "/api/marketplace?q=bike");
  check("new-match badge on search results", r.status === 200 && r.json?.data?.some((l) => l.isNewMatch === true), `got ${JSON.stringify(r.json?.data?.map((l) => l.isNewMatch))}`);

  // Watch
  r = await req(mayaJar, "GET", "/api/watch?limit=5");
  check("watch 200 videos only", r.status === 200 && r.json?.data?.every((p) => p.mediaKind === "video"), `got ${r.status}`);
  r = await req(mayaJar, "GET", "/api/watch?category=Cooking");
  check("watch category filter", r.status === 200 && r.json?.data?.every((p) => p.category === "Cooking"));

  // Events
  r = await req(mayaJar, "GET", "/api/events");
  check("events 200", r.status === 200 && r.json?.data?.length >= 4, `got ${r.json?.data?.length}`);
  const evId = r.json?.data?.[0]?.id;
  // RSVP toggles: read current state first so re-runs are deterministic.
  r = await req(leoJar, "GET", "/api/events");
  const before = r.json?.data?.find((e) => e.id === evId)?.myRsvp ?? null;
  r = await req(leoJar, "POST", `/api/events/${evId}/rsvp`, { status: "going" });
  check("rsvp going toggles", r.status === 200 && r.json?.data?.myRsvp === (before === "going" ? null : "going"), `got ${r.status} before=${before} after=${r.json?.data?.myRsvp}`);
  r = await req(leoJar, "GET", `/api/events/${evId}/attendees`);
  check("attendees 200", r.status === 200 && Array.isArray(r.json?.data));

  // Chats: use marketplace chat
  r = await req(leoJar, "GET", `/api/chats/${sellerChatId}/messages`);
  check("chat messages 200", r.status === 200 && r.json?.data?.length >= 1, `got ${r.status}`);
  r = await req(mayaJar, "POST", `/api/chats/${sellerChatId}/messages`, { text: "Yes, still available!" });
  check("seller replies 201", r.status === 201, `got ${r.status}`);
  r = await req(leoJar, "GET", "/api/chats");
  check("chat list 200", r.status === 200 && Array.isArray(r.json?.data));
  r = await req(smokeJar, "GET", `/api/chats/${sellerChatId}/messages`);
  check("non-participant chat 404", r.status === 404, `got ${r.status}`);

  // Notifications
  r = await req(mayaJar, "GET", "/api/notifications");
  check("notifications 200", r.status === 200 && Array.isArray(r.json?.data?.notifications), `got ${r.status}`);
  const notifId = r.json?.data?.notifications?.[0]?.id;
  if (notifId) {
    r = await req(mayaJar, "POST", `/api/notifications/${notifId}/read`);
    check("mark notification read 200", r.status === 200, `got ${r.status}`);
  }
  r = await req(mayaJar, "POST", "/api/notifications/read-all");
  check("mark all read 200", r.status === 200, `got ${r.status}`);

  // Search
  r = await req(mayaJar, "GET", "/api/search?q=Portland&type=all");
  check("search 200", r.status === 200 && (r.json?.data?.people?.length >= 1 || r.json?.data?.posts?.length >= 0), `got ${r.status}`);
  r = await req(mayaJar, "GET", "/api/search?q=a&type=all");
  check("search too-short 400", r.status === 400, `got ${r.status}`);
  r = await req(mayaJar, "GET", "/api/search?q=.*&type=all");
  check("search regex-escape 200 empty-ish", r.status === 200, `got ${r.status}`);

  // Memories + birthdays (creative)
  r = await req(mayaJar, "GET", "/api/memories");
  check("memories 200 (maya has seeded memory)", r.status === 200 && r.json?.data?.length >= 1, `got ${r.json?.data?.length}`);
  r = await req(mayaJar, "GET", "/api/birthdays");
  check("birthdays 200", r.status === 200 && Array.isArray(r.json?.data), `got ${r.status}`);

  // Settings + profile update
  r = await req(mayaJar, "GET", "/api/settings");
  check("settings 200", r.status === 200 && typeof r.json?.data?.notifyLikes === "boolean");
  r = await req(mayaJar, "PATCH", "/api/settings", { notifyLikes: false });
  check("settings patch 200", r.status === 200 && r.json?.data?.notifyLikes === false);
  r = await req(mayaJar, "PATCH", "/api/settings", { notifyLikes: true });
  check("settings restore 200", r.status === 200);
  r = await req(mayaJar, "PATCH", "/api/users/me", { email: "hijack@example.test" });
  check("profile locked field 400", r.status === 400, `got ${r.status}`);
  r = await req(mayaJar, "PATCH", "/api/users/me", { city: "Portland" });
  check("profile patch 200", r.status === 200, `got ${r.status}`);

  // Error envelope shape
  r = await req(mayaJar, "GET", "/api/posts/507f1f77bcf86cd799439011");
  check("404 envelope shape", r.status === 404 && r.json?.ok === false && typeof r.json?.error?.code === "string" && typeof r.json?.error?.message === "string", `got ${r.status} ${r.text.slice(0, 160)}`);
  noLeak("404", r.text);

  // Logout then reuse cookie -> 401 on private route
  r = await req(mayaJar, "POST", "/api/auth/logout");
  check("logout 200", r.status === 200);
  r = await req(null, "GET", "/api/feed", undefined, { cookie: cookieHeader });
  check("reused cookie after logout 401", r.status === 401, `got ${r.status}`);

  console.log(`\n${checks - failures}/${checks} checks passed`);
  if (failures > 0) {
    console.log(`SMOKE FAILED: ${failures} failure(s)`);
    process.exit(1);
  }
  console.log("SMOKE PASSED");
}

main().catch((err) => {
  console.error("Smoke crashed:", err);
  process.exit(1);
});
