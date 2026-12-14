# Faceplace — Feature Matrix

Fictional brand **Faceplace** (inspired by Facebook web, not affiliated). Every row is a contract:
`Feature | Actor | Workflow | Data/API | UI surface | Edge cases | Tier`.
Tick `[x]` only when verified live (smoke + browser-equivalent curl flows).

## Core workflows (Tier 0)

| # | Feature | Actor | Workflow | Data/API | UI surface | Edge cases | Tier | Done |
|---|---------|-------|----------|----------|------------|------------|------|------|
| 1 | Register | Guest | Form → validate → hash → cookie → home | POST /api/auth/register | /login register card | dup email 409, weak pw 400, unknown keys 400 | 0 | [ ] |
| 2 | Login / logout | Guest/User | Credentials → JWT httpOnly cookie; logout clears | POST /api/auth/login, POST /api/auth/logout | /login, avatar menu | wrong pw 401, tampered token 401 | 0 | [ ] |
| 3 | Session boot | Any | GET /me returns {user:null} 200 when anon | GET /api/auth/me | AppShell boot check | never 401 on /me | 0 | [ ] |
| 4 | Home feed | User | Friends+self+public posts, cursor paged, newest first | GET /api/feed?cursor&limit | Center feed column | private posts hidden, hidden posts excluded, limit clamp | 0 | [ ] |
| 5 | Create post | User | Composer → text/photo-simulated gradient, audience picker | POST /api/posts | Composer card | empty text 400, audience enum | 0 | [ ] |
| 6 | Post actions | User | Like toggle, reaction types, comment, reply, share | POST /api/posts/:id/react, /comments, /share | PostCard action bar | react replaces prior, share of private 404 | 0 | [ ] |
| 7 | Edit/delete own post | Owner | Menu → edit inline / delete confirm | PATCH/DELETE /api/posts/:id | PostCard menu | non-owner 403 visible / 404 hidden | 0 | [ ] |
| 8 | Hide post | User | Menu → hide from feed (per-user) | POST /api/posts/:id/hide | PostCard menu | idempotent | 0 | [ ] |
| 9 | Comments thread | User | Expand → list, add, reply nested | GET/POST /api/posts/:id/comments | CommentThread | empty 400, parent reply | 0 | [ ] |
| 10 | Stories rail | User | Create simulated story, viewer modal, mark seen | GET/POST /api/stories, POST /api/stories/:id/seen | Stories row + viewer | expired excluded, seen state | 0 | [ ] |
| 11 | Friends suggestions | User | People-you-may-know cards, add friend | GET /api/friends/suggestions, POST /api/friends/requests | Right rail + /friends | already friends excluded | 0 | [ ] |
| 12 | Friend requests | User | Send/accept/decline/cancel | POST /api/friends/requests, /:id/accept, /:id/decline | /friends requests | self-request 400, dup 409 | 0 | [ ] |
| 13 | Friend list | User | Friends grid on profile + /friends | GET /api/friends | /friends, profile tab | counts | 0 | [ ] |
| 14 | Notifications | User | Bell badge, list, mark read/all | GET /api/notifications, POST /:id/read, /read-all | Bell dropdown + /notifications | unread count | 0 | [ ] |
| 15 | Messenger-lite | User | Chat list, open 1:1, send message | GET /api/chats, GET/POST /api/chats/:id/messages | /messages + chat panel | non-friend allowed, empty 400 | 0 | [ ] |
| 16 | Profile/timeline | Visitor | Cover gradient, avatar, about, posts tab | GET /api/users/:id, /api/users/:id/posts | /profile/:id | private posts hidden from non-friends | 0 | [ ] |
| 17 | Edit profile | Owner | Name/bio/city/work/cover hue | PATCH /api/users/me | Profile edit modal | identity fields locked 400 | 0 | [ ] |

## Secondary features (Tier 1)

| # | Feature | Actor | Workflow | Data/API | UI surface | Edge cases | Tier | Done |
|---|---------|-------|----------|----------|------------|------------|------|------|
| 18 | Groups list/discover | User | Browse groups, join/leave | GET /api/groups, POST /:id/join, /:id/leave | /groups | already member 409 | 1 | [ ] |
| 19 | Create group | User | Name, description, rules, privacy | POST /api/groups | /groups create modal | name required | 1 | [ ] |
| 20 | Group feed posts | Member | Post into group, list group posts | POST /api/groups/:id/posts, GET same | Group detail | non-member 404 (private) / 403 | 1 | [ ] |
| 21 | Group roles | Admin | Admin/member roles, admin can remove member | PATCH /api/groups/:id/members/:uid | Group detail members | non-admin 403 | 1 | [ ] |
| 22 | Marketplace browse/search | User | Category chips, text search, price sort | GET /api/marketplace?q&category&sort | /marketplace | escapeRegex, empty state | 1 | [ ] |
| 23 | Marketplace listing create | Seller | Title, price, category, condition, gradient | POST /api/marketplace | /marketplace sell modal | price >0 | 1 | [ ] |
| 24 | Listing detail + save | Buyer | Detail modal, save/unsave, message seller → chat | GET /api/marketplace/:id, POST /:id/save, /:id/message | Listing modal | own listing message 400 | 1 | [ ] |
| 25 | Watch feed | User | Video-simulated posts (gradient + duration), like/comment | GET /api/watch | /watch | cursor paged | 1 | [ ] |
| 26 | Events | User | List events, RSVP going/interested | GET /api/events, POST /:id/rsvp | /events | rsvp replaces | 1 | [ ] |
| 27 | Search people/posts | User | Global search box → results tabs | GET /api/search?q&type | Top nav search dropdown | q<2 chars 400, escape | 1 | [ ] |
| 28 | Saved posts | User | Save from post menu, saved list | POST /api/posts/:id/save, GET /api/saved | /saved | toggle | 1 | [ ] |
| 29 | Settings | User | Profile fields, notification toggles, privacy defaults | PATCH /api/users/me, GET/PATCH /api/settings | /settings | toggles persist | 1 | [ ] |
| 30 | Left rail shortcuts | User | Nav links to all surfaces, shortcuts list | client routes | Left rail | active state | 1 | [ ] |
| 31 | Right rail contacts | User | Sponsored cards + contacts with presence, click → chat | GET /api/friends (contacts) | Right rail | presence dot | 1 | [ ] |
| 32 | Post detail page | User | Permalink with comments | GET /api/posts/:id | /posts/:id | hidden/private 404 | 1 | [ ] |

## Discover / admin / depth (Tier 2)

| # | Feature | Actor | Workflow | Data/API | UI surface | Edge cases | Tier | Done |
|---|---------|-------|----------|----------|------------|------------|------|------|
| 33 | Friend suggestions ranking | System | Mutual-friend count ordering | GET /api/friends/suggestions | Cards show mutual count | — | 2 | [ ] |
| 34 | Group member list | Member | Members tab with roles | GET /api/groups/:id/members | Group detail | — | 2 | [ ] |
| 35 | Marketplace saved items | User | Saved listings tab | GET /api/marketplace?saved=1 | /marketplace tab | — | 2 | [ ] |
| 36 | Watch categories | User | Filter chips | GET /api/watch?category | /watch | — | 2 | [ ] |
| 37 | Event detail | User | Attendees list | GET /api/events/:id | Event modal | — | 2 | [ ] |
| 38 | Profile friends tab | Visitor | Friends grid | GET /api/users/:id/friends | Profile tab | — | 2 | [ ] |
| 39 | Activity: who reacted | User | Reaction summary tooltip/list on post | GET /api/posts/:id/reactions | PostCard hover | — | 2 | [ ] |

## Creative enhancements (Tier 2/3 — beyond the reference product)

| # | Feature | Actor | Workflow | Data/API | UI surface | Edge cases | Tier | Done |
|---|---------|-------|----------|----------|------------|------------|------|------|
| 40 | **On This Day memories** | User | Posts from same calendar day in past years resurface in a Memories card + /memories page | GET /api/memories | Home card + /memories | none today → honest empty state | 2 | [ ] |
| 41 | **"Why this post?" explainer** | User | Each feed post shows ranking reasons (friend, recent, group, popular) | computed in feed service, returned per post | PostCard info line + popover | reasons derived from real signals | 2 | [ ] |
| 42 | **Birthday reminders panel** | User | Friends with birthdays this week (seeded) in right rail + wish action → chat/notification | GET /api/birthdays | Right rail panel | none → hidden | 2 | [ ] |
| 43 | **Group admin insights (simulated)** | Group admin | Member count, posts/week, top contributors computed from real group data | GET /api/groups/:id/insights | Group detail admin card | non-admin 403 | 2 | [ ] |
| 44 | **Marketplace saved-search alerts (simulated)** | User | Save a search; new matching listings flagged "New match" badge | POST/GET /api/marketplace/alerts | /marketplace alerts panel | simulated matching on read | 2 | [ ] |
| 45 | **Mood check-in composer** | User | Optional feeling/activity chip attached to post ("feeling grateful") | posts.feeling field | Composer + PostCard | enum-validated | 3 | [ ] |

## Platform polish (Tier 3)

| # | Feature | Actor | Workflow | Data/API | UI surface | Edge cases | Tier | Done |
|---|---------|-------|----------|----------|------------|------------|------|------|
| 46 | Toasts | User | Success/error feedback on mutations | client | Toast stack | aria-live | 3 | [ ] |
| 47 | Skeletons | User | Feed/profile loading geometry | client | Skeleton components | — | 3 | [ ] |
| 48 | Empty/error states | User | Every list has empty + error+retry | client | EmptyState/ErrorState | — | 3 | [ ] |
| 49 | Keyboard/a11y | User | Focus rings, aria labels, Escape closes menus | client | global | — | 3 | [ ] |
| 50 | Responsive | User | ≥1024 full rails; <1024 rails collapse; <768 single pane | CSS | layout | no h-scroll | 3 | [ ] |
| 51 | Health endpoint | Ops | GET /api/health 200 + db ping | GET /api/health | — | 503 when DB down | 3 | [ ] |
| 52 | Idempotent seed | Ops | seed twice = no-op, counts printed | scripts/seed.ts | CLI | wrong-DB guard | 3 | [ ] |
