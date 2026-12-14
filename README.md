# Faceplace — Reference Clone

**Faceplace** is an independent reference implementation inspired by Facebook web, built for learning. It is **not affiliated with or endorsed by Facebook or Meta**. The brand, logo mark, people, companies, and all data are fictional; media is simulated with gradient cards (no copied logos, photos, or assets).

A deep, scalable social-network clone: auth, feed, posts with reactions/comments/shares, stories, friends, groups, marketplace, watch, events, notifications, messenger-lite chats, profiles, settings, search — plus creative enhancements beyond the reference product.

## Features

### Core
- **Auth** — register/login with bcryptjs (cost 12) + `jose` JWT in an httpOnly cookie; server-side revocation via per-user `tokenVersion` (logout invalidates old cookies); `GET /api/auth/me` returns `{user:null}` with 200 when signed out.
- **Home feed** — friends + own + public posts, cursor pagination (opaque base64 `{createdAt,_id}`), hidden-post filtering, infinite scroll.
- **Posts** — create text/photo/video-simulated posts with audience (public/friends/private) and feeling check-ins; edit/delete own; hide; save; share/repost with embedded original.
- **Reactions** — like/love/haha/wow/sad/angry with toggle + switch semantics, denormalized counters, and a "who reacted" list.
- **Comments** — threaded replies, live counts.
- **Stories** — create simulated stories (24h expiry), viewer modal, seen tracking.
- **Friends** — suggestions ranked by mutual friends, requests (send/accept/decline, duplicate-safe), friend lists.
- **Groups** — create/join/leave, group feed posts, member roles (admin/member), group rules, private-group hiding (404).
- **Marketplace** — listings create/browse/search/filter/sort, save items, message seller (opens a chat).
- **Watch** — simulated video feed with category filters and durations.
- **Events** — upcoming events with going/interested RSVPs and attendee lists.
- **Notifications** — bell badge, list, mark read / mark all read, deep links; respects per-user notification preferences.
- **Messenger-lite** — 1:1 chats, send/list messages, unread counts, read receipts, polling refresh.
- **Profiles** — cover gradient, about (city/work/birthday), posts/friends tabs, edit profile.
- **Settings** — profile fields, notification toggles, default audience, online-status visibility, session logout.
- **Search** — global search across people/posts/groups/marketplace with regex-escaped queries.
- **Saved** — saved posts collection page.

### Creative enhancements
1. **On This Day memories** — your posts from the same calendar day in past years resurface in a home-feed card and a dedicated `/memories` page. The seed includes a memory post for the demo account (Maya), dated exactly 2 years ago today.
2. **"Why this post?" explainer** — every feed post shows its ranking reasons (friend, group, public, popular, video, feeling), computed from real signals in the feed service.
3. **Birthday reminders panel** — friends with birthdays in the next 7 days appear in the right rail with a one-click "Wish" action that opens a chat. Seeded birthdays make this live on first load (Leo in 3 days, Priya in 6).
4. **Group admin insights (simulated)** — group admins see member/post counts, posts-this-week, and top contributors computed from real group data, clearly badged SIMULATED.
5. **Marketplace saved-search alerts (simulated)** — save a search; matching listings get a "New match" badge and the alerts panel shows live match counts.
6. **Mood check-in composer** — optional feeling chip ("feeling grateful") attached to posts, shown in the post meta line.

## Scalability notes

- **Modular monolith**: thin routes (`app/api/**`) → domain services (`lib/domain/**`, business logic + authorization) → repositories/models (`models/**`). UI never touches Mongo.
- **Indexes match queries**: compound feed cursor `{createdAt:-1,_id:-1}`, `{authorId,createdAt,_id}`, `{groupId,createdAt,_id}`, unique pairs for reactions/friendships/memberships/saves, text indexes for search.
- **Cursor pagination** everywhere feeds appear; server clamps `limit` to [1,100]; offset only where appropriate.
- **Lean + batched hydration**: `.lean()` + projections, one `$in` query per related collection, `Map` lookups — constant query count as data grows (≤5/request budget).
- **Atomic counters** for reaction/comment/share counts and group membership; denormalized counters have a recompute path in the seed.
- **Stateless auth**: JWT cookie + `tokenVersion` revocation; no server-side sessions.
- **Ownership-hiding 404s**: private posts/groups/chats return 404 to non-members; 403 only when the resource is visible but the action is forbidden.
- **Central error envelope**: `{ok:true,data,meta}` / `{ok:false,error:{code,message,details?}}`; Mongoose 11000 → 409, CastError → 400.
- **Realtime-ready**: services `publish()` event-shaped payloads via `lib/events.ts` (currently a logged no-op seam); clients poll with backoff-friendly intervals.
- **Idempotent seeding**: every seed doc carries a unique `seedKey`, upserted with `$setOnInsert`; running `npm run seed` twice is a no-op (verified).
- Production changes: swap simulated adapters for real email/storage/search, add rate limiting, CDN caching for public reads, and extract the event seam to SSE/WebSocket.

## Setup

Prerequisites: Node 20+, local MongoDB on `127.0.0.1:27017`.

```bash
npm install
cp .env.example .env.local   # then set a real JWT_SECRET (32+ chars)
npm run seed                 # idempotent; prints per-collection counts
npm run dev                  # http://localhost:4015
# or production:
npm run build && npm run start
```

## Environment

| Variable | Required | Example | Purpose |
|----------|----------|---------|---------|
| `PORT` | No (default 4015) | `4015` | Server port (pinned for this clone) |
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/facebook_ref` | Mongo connection string (own `_ref` database) |
| `JWT_SECRET` | Yes (≥32 chars) | `replace-with-a-random-secret-...` | Signs session JWTs |
| `COOKIE_SECURE` | No | `1` | Set `Secure` on the session cookie (HTTPS only) |

## Demo accounts

Uniform password: **`Demo1234!`** (bcrypt-hashed in DB; plaintext only here and in the seed source).

| Email | Role | Try first |
|-------|------|-----------|
| `maya@example.test` | Demo owner (18-user graph hub) | Home feed, Memories (seeded memory post), notifications, group admin insights |
| `leo@example.test` | Member | React/comment/share Maya's posts, chats, birthday panel (his birthday is in 3 days) |
| `priya@example.test` | Member, Home Bakers Circle admin | Group posts, marketplace saved searches |

Seeded world: **18 users, 35 friendships, 54 posts** (30 feed + 10 video + 10 group + 1 memory + smoke leftovers excluded from fresh seed), **150 reactions, 104 comments, 8 stories, 4 groups (23 members), 16 marketplace listings, 4 events, 3 chats, 5 notifications**.

## Checks

```bash
npm run lint
npm run typecheck
npm test          # 25 unit tests (node:test, no DB)
npm run build
npm run seed      # record counts
npm run seed      # identical counts — idempotence proof
PORT=4015 npm run start &
BASE_URL=http://localhost:4015 npm run smoke   # 99 HTTP checks
```

## API

All responses use the envelope `{ok, data, meta?}` / `{ok:false, error:{code,message,details?}}`. Auth = httpOnly `faceplace_session` cookie (required unless noted).

| Method | Path | Auth | Summary |
|--------|------|------|---------|
| GET | `/api/health` | No | `{status:"ok", db:"connected"}` |
| POST | `/api/auth/register` | No | Create account → 201 + cookie |
| POST | `/api/auth/login` | No | Login → cookie |
| POST | `/api/auth/logout` | Yes | Revoke token version + clear cookie |
| GET | `/api/auth/me` | No | `{user}` or `{user:null}` (200) |
| PATCH | `/api/users/me` | Yes | Update profile (identity fields locked → 400) |
| GET | `/api/users/:id` | Yes | Public profile + friendship state |
| GET | `/api/users/:id/posts` | Yes | User's visible posts (cursor) |
| GET | `/api/users/:id/friends` | Yes | Friend list |
| GET | `/api/feed?cursor&limit` | Yes | Home feed (cursor paged) |
| POST | `/api/posts` | Yes | Create post |
| GET/PATCH/DELETE | `/api/posts/:id` | Yes | Read / edit own / delete own |
| POST | `/api/posts/:id/react` | Yes | Toggle/switch reaction |
| GET | `/api/posts/:id/reactions` | Yes | Who reacted |
| GET/POST | `/api/posts/:id/comments` | Yes | List / add comment or reply |
| POST | `/api/posts/:id/share` | Yes | Repost |
| POST | `/api/posts/:id/hide` | Yes | Hide from feed |
| POST | `/api/posts/:id/save` | Yes | Toggle save |
| GET/POST | `/api/stories` | Yes | List active / create story |
| POST | `/api/stories/:id/seen` | Yes | Mark seen |
| GET | `/api/friends` | Yes | Friends + incoming/outgoing requests |
| GET | `/api/friends/suggestions` | Yes | People you may know (mutual-ranked) |
| POST | `/api/friends/requests` | Yes | Send request |
| POST | `/api/friends/requests/:userId/accept` | Yes | Accept |
| POST | `/api/friends/requests/:userId/decline` | Yes | Decline |
| GET/POST | `/api/groups` | Yes | List (public + mine) / create |
| GET | `/api/groups/:id` | Yes | Group detail (private → 404 for non-members) |
| POST | `/api/groups/:id/join` · `/leave` | Yes | Membership |
| GET/POST | `/api/groups/:id/posts` | Yes | Group feed / post (members only) |
| GET | `/api/groups/:id/members` | Yes | Member list with roles |
| PATCH/DELETE | `/api/groups/:id/members/:userId` | Yes | Set role / remove (admins) |
| GET | `/api/groups/:id/insights` | Yes | Admin insights (simulated) |
| GET/POST | `/api/marketplace` | Yes | Browse/search/filter/sort · create listing |
| GET | `/api/marketplace/:id` | Yes | Listing detail |
| POST | `/api/marketplace/:id/save` | Yes | Toggle save |
| POST | `/api/marketplace/:id/message` | Yes | Message seller → chat |
| GET/POST | `/api/marketplace/alerts` | Yes | Saved searches (simulated alerts) |
| DELETE | `/api/marketplace/alerts/:id` | Yes | Remove saved search |
| GET | `/api/watch?category&cursor` | Yes | Simulated video feed |
| GET | `/api/events` | Yes | Upcoming events |
| POST | `/api/events/:id/rsvp` | Yes | Going/interested toggle |
| GET | `/api/events/:id/attendees` | Yes | Attendee list |
| GET | `/api/notifications` | Yes | List + unread count |
| POST | `/api/notifications/:id/read` · `/read-all` | Yes | Mark read |
| GET | `/api/chats` | Yes | Chat list with unread counts |
| POST | `/api/chats/open` | Yes | Open/create 1:1 chat |
| GET/POST | `/api/chats/:id/messages` | Yes | List / send (participants only) |
| POST | `/api/chats/:id/read` | Yes | Mark read |
| GET | `/api/search?q&type` | Yes | People/posts/groups/marketplace |
| GET | `/api/saved` | Yes | Saved posts |
| GET/PATCH | `/api/settings` | Yes | Notification + privacy settings |
| GET | `/api/memories` | Yes | On-this-day posts |
| GET | `/api/birthdays` | Yes | Upcoming friend birthdays (7 days) |

Error codes: `400` validation · `401` unauthenticated · `403` visible-but-forbidden · `404` not found or hidden · `409` conflict · `503` DB unavailable.

## Simulation boundary

- **Real**: auth (bcrypt + JWT + revocation), authorization, CRUD, reactions/comments/shares, friendships, groups/roles, marketplace listings, events/RSVPs, notifications (with preference checks), chats/messages, search, pagination, counters.
- **Simulated** (labeled in UI with badges/copy): photos/videos (gradient cards, no uploads), stories (24h expiry, no media files), marketplace payments/messaging delivery (chat is real within the demo DB; no payment processing), group insights forecasting, saved-search alert matching (computed on read), sponsored cards (external example links), realtime (polling instead of push; `lib/events.ts` is the seam).
- Adapters/seams: `lib/events.ts#publish` for realtime fan-out; media is represented by `mediaKind/mediaHue/mediaLabel` fields so a real storage adapter can replace gradient rendering without schema changes.

## Known limitations

- No real media upload/playback — photos and videos are gradient cards with captions/durations.
- No realtime push — chats/notifications poll (8–20s); the event seam is ready for SSE/WebSocket.
- Marketplace has no checkout/payment; "message seller" opens a real in-app chat.
- Group ownership transfer is not supported (owner cannot leave; documented in the API error).
- Search uses escaped regex/prefix matching, not a full-text engine.
- Single-device sessions: logout revokes all cookies for the user (token-version bump).
- Emoji appear only inside fictional post/comment content, never as UI icons.
