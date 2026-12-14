import { loadEnvLocal } from "./load-env";
loadEnvLocal();

import { Types } from "mongoose";
import { connectDB, dbName } from "../lib/db";
import { hashPassword } from "../lib/auth";
import { User, type UserDoc } from "../models/User";
import { UserSettings } from "../models/UserSettings";
import { Post, type PostDoc } from "../models/Post";
import { Reaction } from "../models/Reaction";
import { Comment } from "../models/Comment";
import { Friendship } from "../models/Friendship";
import { Story } from "../models/Story";
import { Group, type GroupDoc } from "../models/Group";
import { GroupMember } from "../models/GroupMember";
import { Listing } from "../models/Listing";
import { SavedItem } from "../models/SavedItem";
import { Notification } from "../models/Notification";
import { Chat, type ChatDoc } from "../models/Chat";
import { Message } from "../models/Message";
import { EventModel, type EventDoc } from "../models/Event";
import { EventRsvp } from "../models/EventRsvp";
import { pairKey } from "../lib/domain/users";

// Deterministic PRNG (mulberry32, seed 42) — no Math.random in data generation.
function mulberry32(seed: number) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(42);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

const DEMO_PASSWORD = "Demo1234!";

type SeedUser = { key: string; name: string; email: string; city: string; work: string; bio: string; hue: number; birthday: string; activeMinsAgo: number };

const now = new Date();
const mmdd = (offsetDays: number) => {
  const d = new Date(now.getTime() + offsetDays * 86400000);
  return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const USERS: SeedUser[] = [
  { key: "maya", name: "Maya Chen", email: "maya@example.test", city: "Portland", work: "Product Designer at Fernway Studio", bio: "Designing calm software. Trail runner, film photographer, sourdough enthusiast.", hue: 280, birthday: mmdd(0), activeMinsAgo: 5 },
  { key: "leo", name: "Leo Park", email: "leo@example.test", city: "Austin", work: "Software Engineer at Northwind", bio: "Building developer tools by day, synthwave playlists by night.", hue: 210, birthday: mmdd(3), activeMinsAgo: 12 },
  { key: "priya", name: "Priya Nair", email: "priya@example.test", city: "Seattle", work: "Data Scientist at Harbor Health", bio: "Turning messy data into clear stories. Home baker.", hue: 150, birthday: mmdd(6), activeMinsAgo: 40 },
  { key: "sam", name: "Sam Okafor", email: "sam@example.test", city: "Chicago", work: "Teacher at Lincoln High", bio: "History teacher. Weekend soccer coach. Dad jokes on request.", hue: 20, birthday: "03-14", activeMinsAgo: 90 },
  { key: "zoe", name: "Zoe Alvarez", email: "zoe@example.test", city: "Denver", work: "Photographer", bio: "Chasing golden hour in the Rockies. Prints available.", hue: 340, birthday: "07-22", activeMinsAgo: 200 },
  { key: "marcus", name: "Marcus Webb", email: "marcus@example.test", city: "Atlanta", work: "Chef at Ember & Oak", bio: "Seasonal menus, open fire. Recipes every Sunday.", hue: 45, birthday: "11-02", activeMinsAgo: 30 },
  { key: "ines", name: "Ines Dubois", email: "ines@example.test", city: "Portland", work: "Architect at Studio Meridian", bio: "Restoring old buildings, sketching new ones.", hue: 180, birthday: "05-30", activeMinsAgo: 500 },
  { key: "kenji", name: "Kenji Tanaka", email: "kenji@example.test", city: "San Francisco", work: "Robotics Engineer", bio: "Robots that help, not hype. Bouldering grade: V5.", hue: 260, birthday: "09-09", activeMinsAgo: 15 },
  { key: "fatima", name: "Fatima Haddad", email: "fatima@example.test", city: "Dearborn", work: "Nurse Practitioner", bio: "Community health advocate. Book club host.", hue: 320, birthday: "01-18", activeMinsAgo: 1440 },
  { key: "tom", name: "Tom Becker", email: "tom@example.test", city: "Minneapolis", work: "Carpenter", bio: "Handmade furniture from reclaimed wood.", hue: 100, birthday: "06-11", activeMinsAgo: 60 },
  { key: "aisha", name: "Aisha Bello", email: "aisha@example.test", city: "Houston", work: "Marketing Lead at Brightpath", bio: "Storyteller for good causes. Marathoner.", hue: 290, birthday: "12-05", activeMinsAgo: 25 },
  { key: "diego", name: "Diego Fuentes", email: "diego@example.test", city: "San Diego", work: "Marine Biologist", bio: "Kelp forests and tide pools. Surf before work.", hue: 195, birthday: "04-27", activeMinsAgo: 300 },
  { key: "hannah", name: "Hannah Kim", email: "hannah@example.test", city: "Boston", work: "Grad Student, Linguistics", bio: "Studying how languages change. Violinist.", hue: 130, birthday: "08-15", activeMinsAgo: 8 },
  { key: "omar", name: "Omar Farouk", email: "omar@example.test", city: "Phoenix", work: "Real Estate Agent", bio: "Helping families find home. Desert hiker.", hue: 35, birthday: "10-19", activeMinsAgo: 2880 },
  { key: "lucy", name: "Lucy Moreau", email: "lucy@example.test", city: "New Orleans", work: "Jazz Vocalist", bio: "Singing standards and originals. Vinyl collector.", hue: 300, birthday: "02-08", activeMinsAgo: 45 },
  { key: "raj", name: "Raj Patel", email: "raj@example.test", city: "San Jose", work: "Founder at Loopwork", bio: "Building tools for remote teams. Chess, badly.", hue: 225, birthday: "06-25", activeMinsAgo: 180 },
  { key: "emma", name: "Emma Lindqvist", email: "emma@example.test", city: "Portland", work: "UX Researcher", bio: "Interviewing users, knitting sweaters.", hue: 165, birthday: "09-28", activeMinsAgo: 720 },
  { key: "noah", name: "Noah Williams", email: "noah@example.test", city: "Nashville", work: "Session Musician", bio: "Guitarist for hire. Vinyl > streaming, fight me.", hue: 15, birthday: "05-05", activeMinsAgo: 55 },
];

const POST_TEXTS: { text: string; feeling?: string }[] = [
  { text: "Golden hour over the ridge today. No filter needed when the light does all the work. 🌄", feeling: "grateful" },
  { text: "Finally finished the bookshelf build! Three weekends, one very patient neighbor, zero leftover screws. Photos don't do the joinery justice." },
  { text: "Our community garden just hit 200 volunteer hours this season. Tomatoes incoming for everyone. 🍅" },
  { text: "Hot take: the best meetings are the ones that could have been a short message. Who's with me?" },
  { text: "Ran my first 10K this morning! Six months ago I couldn't run to the mailbox. Progress is progress. 🏃" },
  { text: "New menu drops Friday — charred peach salad is back. Book your table before it's gone." },
  { text: "Restoring this 1920s facade has been a masterclass in patience. Original brickwork underneath 4 layers of paint!" },
  { text: "Shipped our accessibility audit results today. 94/100 and climbing. Inclusive design isn't a feature, it's the foundation." },
  { text: "Tide pool finds from this morning: a nudibranch the color of a sunset. Nature's tiny fireworks. 🐌" },
  { text: "Book club pick for August is in: 'The Left Hand of Darkness'. Discussion night is the 28th — bring snacks." },
  { text: "Our robot vacuum learned to avoid the cat. The cat has escalated. Arms race continues. 🤖" },
  { text: "First snow on the peaks! Ski season can't come soon enough. Who's joining for opening weekend?" },
  { text: "Homemade ramen night — 12-hour broth, hand-pulled noodles. Recipe in the comments for anyone brave enough. 🍜" },
  { text: "We raised $4,200 at the bake sale for the library roof fund. This town shows up. Thank you! ❤️" },
  { text: "Unpopular opinion: vinyl actually does sound warmer. Fight me in the comments." },
  { text: "Just signed the lease on our first studio space! Dream big, start small, grow steady." },
  { text: "Language fact of the day: 'serendipity' was coined from a Persian fairy tale about three princes. Etymology is wild." },
  { text: "Morning surf report: glassy, 3-4ft, offshore winds. Best conditions of the month. Get out there! 🏄" },
  { text: "Our chess club's junior team won regionals! These kids calculate better than I ever will. ♟️" },
  { text: "Studio tour day — come see where the furniture magic happens. Coffee's on me. ☕" },
  { text: "Plant swap was a huge success. I now own 14 succulents and zero regrets." },
  { text: "New research published! Three years of fieldwork distilled into 40 pages. Link in comments." },
  { text: "Sunset from the ferry last night. Sometimes you just have to stop and watch. 🌅" },
  { text: "Garage band practice #47: we finally nailed the bridge. Only took all summer. 🎸" },
  { text: "Volunteer orientation for the fall festival is Saturday. We need 20 more hands — sign up below!" },
  { text: "My grandmother's soup recipe, finally written down properly. Some things are too good to keep in my head." },
  { text: "Trail conditions update: the north loop is clear after yesterday's storm. Muddy but passable." },
  { text: "Just booked the venue for our 10-year reunion. Class of '16, see you in June!" },
  { text: "The farmers market haul: heirloom tomatoes, stone fruit, and flowers taller than my kid. 🌻" },
  { text: "Deep work day: phone off, door closed, headphones on. Shipped more by noon than all last week." },
];

const VIDEO_POSTS: { text: string; label: string; category: string; durationSec: number }[] = [
  { text: "60-second sourdough starter rescue — it works every time.", label: "Sourdough rescue in 60s", category: "Cooking", durationSec: 62 },
  { text: "Drone flight over the coastal cliffs at dawn. Sound on for the waves.", label: "Coastal cliffs at dawn", category: "Travel", durationSec: 184 },
  { text: "We built a tiny cabin in 9 days. Full timelapse inside.", label: "Tiny cabin timelapse", category: "DIY", durationSec: 612 },
  { text: "The funniest blooper reel from our office improv night.", label: "Improv night bloopers", category: "Comedy", durationSec: 95 },
  { text: "How mechanical keyboards got so loud — a deep dive.", label: "Why keyboards click", category: "Tech", durationSec: 428 },
  { text: "A year in the life of a backyard beehive, month by month.", label: "Beekeeping year", category: "Nature", durationSec: 540 },
  { text: "Lo-fi beats to restore furniture to. New mix every Friday.", label: "Lo-fi furniture mix", category: "Music", durationSec: 1800 },
  { text: "Street food tour: night market edition. Come hungry.", label: "Night market tour", category: "Travel", durationSec: 720 },
  { text: "5-minute weeknight pasta that tastes like Sunday sauce.", label: "Weeknight pasta", category: "Cooking", durationSec: 305 },
  { text: "Our robot dog learns to fetch. Chaos ensues.", label: "Robot dog fetch fail", category: "Comedy", durationSec: 143 },
];

const COMMENT_TEXTS = [
  "This is wonderful, thank you for sharing!",
  "Love this. Saving for later. ❤️",
  "We were just talking about this yesterday!",
  "The light in this is unreal. Great shot.",
  "Count me in for next time.",
  "This made my morning. 😊",
  "Can you share more details? Would love to try this.",
  "Classic. Never change.",
  "Showing this to everyone I know.",
  "The effort shows. Beautiful work.",
];

const LISTINGS: { title: string; description: string; price: number; category: string; condition: string; location: string }[] = [
  { title: "2019 Subaru Outback — low miles", description: "One owner, full service history, new tires last spring. AWD, heated seats, roof rack included.", price: 18900, category: "Vehicles", condition: "Good", location: "Portland" },
  { title: "Mid-century walnut dresser", description: "Solid walnut, dovetail drawers, beautifully refinished. 62\" wide.", price: 450, category: "Home & Garden", condition: "Like new", location: "Austin" },
  { title: "Sony mirrorless camera + 35mm lens", description: "Barely used, shutter count under 5k. Includes two batteries and a camera bag.", price: 780, category: "Electronics", condition: "Like new", location: "Seattle" },
  { title: "Vintage film camera collection", description: "Three working 35mm bodies from the 70s. CLA'd last year. Great starter set.", price: 320, category: "Electronics", condition: "Good", location: "Denver" },
  { title: "Road bike — carbon frame, size 56", description: "Full carbon, Shimano 105 groupset, freshly tuned. Ready to ride.", price: 1100, category: "Sports", condition: "Good", location: "Chicago" },
  { title: "Leather armchair, cognac", description: "Full-grain leather, incredibly comfortable. Small scuff on one arm (adds character).", price: 275, category: "Home & Garden", condition: "Fair", location: "Atlanta" },
  { title: "Box of 40 vinyl records — jazz & soul", description: "Mostly 60s/70s pressings, VG+ or better. Selling as a lot only.", price: 180, category: "Books & Media", condition: "Good", location: "Nashville" },
  { title: "Standing desk, electric, 60x30", description: "Dual motor, memory presets, cable tray included. Moves like a dream.", price: 340, category: "Home & Garden", condition: "Like new", location: "San Francisco" },
  { title: "Kids' balance bike + helmet", description: "Outgrown quickly! Helmet included, both in great shape.", price: 65, category: "Toys & Games", location: "Boston", condition: "Good" },
  { title: "Wool winter coat — size M", description: "Worn twice. Beautiful charcoal wool, fully lined.", price: 85, category: "Clothing", condition: "Like new", location: "Minneapolis" },
  { title: "Mechanical keyboard, custom build", description: "65% layout, lubed linear switches, PBT keycaps. Thock guaranteed.", price: 140, category: "Electronics", condition: "New", location: "San Jose" },
  { title: "Kayak — 10ft sit-on-top", description: "Stable and fun, includes paddle and life vest. Garage kept.", price: 290, category: "Sports", condition: "Good", location: "San Diego" },
  { title: "First-edition sci-fi paperbacks (set of 12)", description: "Classic golden-age sci-fi, readable condition, great shelf display.", price: 95, category: "Books & Media", condition: "Fair", location: "Portland" },
  { title: "Espresso machine — prosumer", description: "Dual boiler, PID control, pulls beautiful shots. Descaled monthly.", price: 620, category: "Home & Garden", condition: "Good", location: "Seattle" },
  { title: "Electric guitar + practice amp", description: "S-style guitar in sunburst, 15W amp with reverb. Perfect starter bundle.", price: 210, category: "Books & Media", condition: "Good", location: "Nashville" },
  { title: "Camping gear bundle — tent, packs, stove", description: "Everything for a weekend trip: 2-person tent, two 65L packs, stove, filters.", price: 260, category: "Sports", condition: "Good", location: "Denver" },
];

async function upsert<T extends Record<string, unknown>>(model: { updateOne: (f: unknown, u: unknown, o?: unknown) => Promise<unknown>; findOne: (f: unknown) => { lean: () => Promise<T | null> } }, seedKey: string, doc: Record<string, unknown>, naturalKey?: Record<string, unknown>): Promise<T> {
  const { createdAt, updatedAt, ...rest } = doc as { createdAt?: Date; updatedAt?: Date; [k: string]: unknown };
  try {
    await model.updateOne({ seedKey }, { $setOnInsert: { ...rest, seedKey } }, { upsert: true });
  } catch (err) {
    // A doc with the same natural unique key already exists (e.g. created via API during smoke).
    // Adopt it by stamping the seedKey so re-runs stay idempotent.
    if ((err as { code?: number }).code === 11000 && naturalKey) {
      await model.updateOne(naturalKey, { $set: { seedKey } });
    } else {
      throw err;
    }
  }
  if (createdAt || updatedAt) {
    const set: Record<string, unknown> = {};
    if (createdAt) set.createdAt = createdAt;
    if (updatedAt) set.updatedAt = updatedAt;
    // Bypass Mongoose timestamps (which overwrite createdAt on update) via the raw driver.
    const collName = (model as unknown as { modelName: string }).modelName.toLowerCase() + "s";
    const { default: mongoose } = await import("mongoose");
    await mongoose.connection.collection(collName).updateOne({ seedKey }, { $set: set });
  }
  const found = await model.findOne({ seedKey }).lean();
  return found as T;
}

async function main() {
  await connectDB();
  const name = dbName();
  if (!name.endsWith("_ref") || process.env.NODE_ENV === "production") {
    throw new Error(`Refusing to seed unexpected database: ${name}`);
  }
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const userIds = new Map<string, Types.ObjectId>();

  for (const u of USERS) {
    const doc = await upsert<UserDoc>(User as never, `user:${u.key}`, {
      email: u.email, passwordHash, name: u.name, bio: u.bio, city: u.city, work: u.work,
      coverHue: u.hue, avatarHue: u.hue, birthday: u.birthday,
      joinedAt: new Date(Date.now() - int(200, 900) * 86400000),
      lastActiveAt: new Date(Date.now() - u.activeMinsAgo * 60000),
    });
    userIds.set(u.key, doc._id as Types.ObjectId);
    await UserSettings.updateOne({ userId: doc._id }, { $setOnInsert: { userId: doc._id } }, { upsert: true });
  }
  const uid = (k: string) => userIds.get(k)!;
  const uname = (k: string) => USERS.find((u) => u.key === k)!.name;

  // Friendships: maya connected to most; a realistic graph.
  const friendPairs: [string, string][] = [
    ["maya", "leo"], ["maya", "priya"], ["maya", "sam"], ["maya", "zoe"], ["maya", "marcus"],
    ["maya", "ines"], ["maya", "kenji"], ["maya", "fatima"], ["maya", "tom"], ["maya", "aisha"],
    ["maya", "diego"], ["maya", "hannah"], ["maya", "lucy"], ["maya", "emma"],
    ["leo", "priya"], ["leo", "kenji"], ["leo", "raj"], ["leo", "noah"],
    ["priya", "aisha"], ["priya", "hannah"], ["priya", "emma"],
    ["sam", "marcus"], ["sam", "tom"], ["zoe", "ines"], ["zoe", "diego"],
    ["marcus", "lucy"], ["kenji", "raj"], ["fatima", "aisha"], ["tom", "emma"],
    ["diego", "hannah"], ["lucy", "noah"], ["omar", "raj"], ["omar", "maya"],
  ];
  for (const [a, b] of friendPairs) {
    const [lo, hi] = pairKey(String(uid(a)), String(uid(b)));
    await upsert(Friendship as never, `friend:${a}-${b}`, {
      userA: new Types.ObjectId(lo), userB: new Types.ObjectId(hi), status: "accepted", requestedBy: uid(a),
    }, { userA: new Types.ObjectId(lo), userB: new Types.ObjectId(hi) });
  }
  // Pending requests for maya: raj -> maya, noah -> maya (incoming); maya -> omar is accepted above, maya -> kenji accepted.
  for (const [from, to] of [["raj", "maya"], ["noah", "maya"]] as [string, string][]) {
    const [lo, hi] = pairKey(String(uid(from)), String(uid(to)));
    await upsert(Friendship as never, `friend-pending:${from}-${to}`, {
      userA: new Types.ObjectId(lo), userB: new Types.ObjectId(hi), status: "pending", requestedBy: uid(from),
    });
  }

  // Groups
  const groupDefs = [
    { key: "hikers", name: "Weekend Hikers of the Pacific Northwest", description: "Trail reports, gear swaps, and sunrise summit plans for the greater Portland area.", rules: "1. Leave no trace.\n2. Post trail conditions with dates.\n3. No gear spam — use the marketplace.", privacy: "public", hue: 150, owner: "maya" },
    { key: "bakers", name: "Home Bakers Circle", description: "Sourdough science, cake fails, and Sunday bake-alongs. All skill levels welcome.", rules: "1. Share your recipe or method.\n2. Be kind about flops — we've all been there.\n3. Tag your bakes #SundayBake.", privacy: "public", hue: 35, owner: "priya" },
    { key: "film", name: "Analog Film Photography", description: "35mm, medium format, and everything with a shutter. Darkroom tips welcome.", rules: "1. Include camera + film stock in posts.\n2. Critique kindly.\n3. No digital-only posts.", privacy: "private", hue: 280, owner: "zoe" },
    { key: "chess", name: "Casual Chess Club", description: "Friendly games, puzzles of the day, and post-mortems without the ego.", rules: "1. Puzzles welcome daily.\n2. No engine analysis in casual threads.", privacy: "public", hue: 210, owner: "raj" },
  ];
  const groupIds = new Map<string, Types.ObjectId>();
  for (const g of groupDefs) {
    const doc = await upsert<GroupDoc>(Group as never, `group:${g.key}`, {
      name: g.name, description: g.description, rules: g.rules, privacy: g.privacy, hue: g.hue, ownerId: uid(g.owner), memberCount: 0, postCount: 0,
    });
    groupIds.set(g.key, doc._id as Types.ObjectId);
  }
  const memberships: [string, string, string][] = [
    ["hikers", "maya", "admin"], ["hikers", "leo", "member"], ["hikers", "zoe", "member"], ["hikers", "ines", "member"], ["hikers", "tom", "member"], ["hikers", "diego", "member"], ["hikers", "emma", "member"],
    ["bakers", "priya", "admin"], ["bakers", "maya", "member"], ["bakers", "marcus", "member"], ["bakers", "fatima", "member"], ["bakers", "hannah", "member"], ["bakers", "aisha", "member"],
    ["film", "zoe", "admin"], ["film", "maya", "member"], ["film", "ines", "member"], ["film", "kenji", "member"], ["film", "lucy", "member"],
    ["chess", "raj", "admin"], ["chess", "kenji", "member"], ["chess", "leo", "member"], ["chess", "hannah", "member"], ["chess", "sam", "member"],
  ];
  for (const [g, u, role] of memberships) {
    await upsert(GroupMember as never, `gm:${g}:${u}`, { groupId: groupIds.get(g), userId: uid(u), role }, { groupId: groupIds.get(g), userId: uid(u) });
  }
  // Recompute denormalized counts (owner function for the denormalized fields).
  for (const [key, gid] of groupIds) {
    const mc = await GroupMember.countDocuments({ groupId: gid });
    await Group.updateOne({ _id: gid }, { $set: { memberCount: mc } });
    void key;
  }

  // Posts (feed) — 30 text/photo posts spread over past 60 days.
  const postIds: Types.ObjectId[] = [];
  const authorKeys = USERS.map((u) => u.key);
  for (let i = 0; i < POST_TEXTS.length; i++) {
    const author = authorKeys[i % authorKeys.length];
    const daysAgo = int(0, 60);
    const doc = await upsert<PostDoc>(Post as never, `post:${i}`, {
      authorId: uid(author), authorName: uname(author), text: POST_TEXTS[i].text,
      mediaKind: i % 3 === 0 ? "photo" : "none", mediaHue: USERS[i % USERS.length].hue,
      mediaLabel: i % 3 === 0 ? pick(["Golden hour", "Weekend project", "From the trail", "Studio day", "Market morning"]) : "",
      audience: i % 11 === 5 ? "friends" : "public", feeling: POST_TEXTS[i].feeling ?? "",
      groupId: null, createdAt: new Date(Date.now() - daysAgo * 86400000 - int(0, 80000) * 1000),
      updatedAt: new Date(Date.now() - daysAgo * 86400000),
    });
    postIds.push(doc._id as Types.ObjectId);
  }
  // Video posts for Watch.
  for (let i = 0; i < VIDEO_POSTS.length; i++) {
    const v = VIDEO_POSTS[i];
    const author = authorKeys[(i * 3 + 1) % authorKeys.length];
    const doc = await upsert<PostDoc>(Post as never, `video:${i}`, {
      authorId: uid(author), authorName: uname(author), text: v.text,
      mediaKind: "video", mediaHue: int(0, 360), mediaLabel: v.label, category: v.category, durationSec: v.durationSec,
      audience: "public", groupId: null, createdAt: new Date(Date.now() - int(1, 30) * 86400000),
      updatedAt: new Date(Date.now() - int(1, 30) * 86400000),
    });
    postIds.push(doc._id as Types.ObjectId);
  }
  // Group posts.
  const groupPostDefs: [string, string, string][] = [
    ["hikers", "maya", "Trail report: Multnomah loop is clear and gorgeous after the rain. Fall colors peaking this week! 🍂"],
    ["hikers", "zoe", "Sunrise summit photos are up. We left at 4am and it was worth every minute."],
    ["hikers", "tom", "Lost & found: blue water bottle at the trailhead parking lot. It's at the ranger station."],
    ["bakers", "priya", "My sourdough finally ears! Six months of starter drama finally paid off. 🍞"],
    ["bakers", "marcus", "Sunday bake-along: cardamom knots. Recipe thread below — post your results!"],
    ["bakers", "fatima", "Date-filled ma'amoul for the book club. The semolina dough trick works every time."],
    ["film", "zoe", "Portra 400 at golden hour never misses. Shot on the rangefinder, pushed one stop."],
    ["film", "ines", "Developed my first roll at home. Grain for days and I love it."],
    ["chess", "raj", "Puzzle of the day: White to play and mate in 3. No engines!"],
    ["chess", "kenji", "Played my first OTB tournament game yesterday. Drew against a 1900. I'll take it."],
  ];
  for (let i = 0; i < groupPostDefs.length; i++) {
    const [g, u, text] = groupPostDefs[i];
    const doc = await upsert<PostDoc>(Post as never, `gpost:${i}`, {
      authorId: uid(u), authorName: uname(u), text, mediaKind: i % 2 === 0 ? "photo" : "none",
      mediaHue: USERS.find((x) => x.key === u)!.hue, mediaLabel: i % 2 === 0 ? "Group photo" : "",
      audience: "public", groupId: groupIds.get(g), createdAt: new Date(Date.now() - int(0, 20) * 86400000),
      updatedAt: new Date(Date.now() - int(0, 20) * 86400000),
    });
    postIds.push(doc._id as Types.ObjectId);
  }
  for (const gid of groupIds.values()) {
    const pc = await Post.countDocuments({ groupId: gid });
    await Group.updateOne({ _id: gid }, { $set: { postCount: pc } });
  }

  // Creative enhancement seed: a "memory" post for maya on today's month/day, 2 years ago.
  const memDate = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate(), 10, 30);
  const memDoc = await upsert<PostDoc>(Post as never, "post:memory-maya", {
    authorId: uid("maya"), authorName: uname("maya"),
    text: "Two years ago today we opened the Fernway studio doors for the first time. Look how far we've come! Throwback to day one. ❤️",
    mediaKind: "photo", mediaHue: 280, mediaLabel: "Studio opening day", audience: "public", feeling: "nostalgic",
    groupId: null, createdAt: memDate, updatedAt: memDate,
  });
  postIds.push(memDoc._id as Types.ObjectId);

  // Reactions + comments on a subset of posts; recompute denormalized counts.
  const reactionTypes = ["like", "love", "haha", "wow", "sad", "angry"] as const;
  for (let i = 0; i < postIds.length; i++) {
    const postId = postIds[i];
    const post = await Post.findById(postId).select("authorId").lean();
    if (!post) continue;
    const reactorCount = int(0, 6);
    const used = new Set<string>();
    for (let r = 0; r < reactorCount; r++) {
      const rk = pick(authorKeys);
      if (rk === USERS.find((u) => String(uid(u.key)) === String(post.authorId))?.key || used.has(rk)) continue;
      used.add(rk);
      await upsert(Reaction as never, `reaction:${postId}:${rk}`, {
        postId, userId: uid(rk), type: pick([...reactionTypes]),
      }, { postId, userId: uid(rk) });
    }
    const commentCount = int(0, 3);
    for (let c = 0; c < commentCount; c++) {
      const ck = pick(authorKeys);
      await upsert(Comment as never, `comment:${postId}:${c}`, {
        postId, authorId: uid(ck), authorName: uname(ck), text: pick(COMMENT_TEXTS), parentId: null,
        createdAt: new Date(Date.now() - int(0, 10) * 86400000),
      });
    }
  }
  // One reply thread for realism.
  const firstComment = await Comment.findOne({ seedKey: `comment:${postIds[0]}:0` }).lean();
  if (firstComment) {
    await upsert(Comment as never, `comment:${postIds[0]}:reply`, {
      postId: postIds[0], authorId: uid("leo"), authorName: uname("leo"),
      text: "Completely agree — this deserves way more love.", parentId: firstComment._id,
      createdAt: new Date(Date.now() - 3600000),
    });
  }
  // Recompute counts from source collections (repair path for denormalized counters).
  for (const postId of postIds) {
    const reactions = await Reaction.find({ postId }).select("type").lean();
    const counts: Record<string, number> = { likeCount: 0, loveCount: 0, hahaCount: 0, wowCount: 0, sadCount: 0, angryCount: 0 };
    for (const r of reactions) counts[`${r.type}Count`] = (counts[`${r.type}Count`] ?? 0) + 1;
    const cc = await Comment.countDocuments({ postId });
    await Post.updateOne({ _id: postId }, { $set: { ...counts, commentCount: cc } });
  }

  // Stories (active within 24h).
  const storyDefs: [string, string][] = [
    ["maya", "Studio morning light ☀️"],
    ["leo", "New synth setup day"],
    ["zoe", "Golden hour shoot"],
    ["marcus", "Plating tonight's special"],
    ["priya", "Sourdough, day 214"],
    ["kenji", "Robotics demo day"],
    ["lucy", "Soundcheck vibes 🎶"],
    ["hannah", "Library marathon session"],
  ];
  for (let i = 0; i < storyDefs.length; i++) {
    const [k, text] = storyDefs[i];
    await upsert(Story as never, `story:${k}`, {
      authorId: uid(k), authorName: uname(k), text, hue: USERS.find((u) => u.key === k)!.hue,
      seenBy: i % 2 === 0 ? [uid("maya")] : [],
      expiresAt: new Date(Date.now() + 20 * 3600000), createdAt: new Date(Date.now() - int(1, 10) * 3600000),
    });
  }

  // Marketplace listings.
  for (let i = 0; i < LISTINGS.length; i++) {
    const l = LISTINGS[i];
    const seller = authorKeys[(i * 2 + 3) % authorKeys.length];
    await upsert(Listing as never, `listing:${i}`, {
      sellerId: uid(seller), sellerName: uname(seller), title: l.title, description: l.description,
      priceMinor: Math.round(l.price * 100), category: l.category, condition: l.condition, hue: int(0, 360),
      location: l.location, status: "active", createdAt: new Date(Date.now() - int(0, 25) * 86400000),
    });
  }
  // Maya saves two listings.
  const savedListings = await Listing.find({ seedKey: { $in: ["listing:2", "listing:7"] } }).select("_id").lean();
  for (const s of savedListings) {
    await SavedItem.updateOne(
      { userId: uid("maya"), kind: "listing", refId: s._id },
      { $setOnInsert: { userId: uid("maya"), kind: "listing", refId: s._id } },
      { upsert: true, setDefaultsOnInsert: false }
    );
  }

  // Events (upcoming).
  const eventDefs = [
    { key: "fest", title: "Riverside Fall Festival", description: "Food trucks, local makers, and live music on the riverwalk. Bring a blanket and stay for sunset.", host: "sam", location: "Riverside Park", days: 6, hue: 35 },
    { key: "bakeoff", title: "Community Bake-Off Finals", description: "Twelve bakers, one trophy. Judging by the Home Bakers Circle. Tastings for attendees!", host: "priya", location: "Community Hall", days: 12, hue: 280 },
    { key: "hike", title: "Sunrise Summit Hike", description: "Headlamps on at 4:30am, coffee at the top by 7. Moderate 6-mile loop. All levels welcome.", host: "maya", location: "Trailhead Parking, North Ridge", days: 3, hue: 150 },
    { key: "chessnight", title: "Chess Club Social Night", description: "Casual boards, puzzles, and the monthly ladder. Boards provided, egos checked at the door.", host: "raj", location: "The Daily Grind Café", days: 9, hue: 210 },
  ];
  for (const e of eventDefs) {
    const doc = await upsert<EventDoc>(EventModel as never, `event:${e.key}`, {
      title: e.title, description: e.description, hostId: uid(e.host), hostName: uname(e.host),
      location: e.location, startsAt: new Date(Date.now() + e.days * 86400000), hue: e.hue, goingCount: 0, interestedCount: 0,
    });
    const eid = doc._id as Types.ObjectId;
    const rsvpDefs: [string, string][] = [[e.host, "going"], ["maya", "going"], ["leo", "interested"], ["priya", "going"]];
    for (const [u, status] of rsvpDefs) {
      if (u === e.host && status === "going") continue; // host counted below via goingCount seed
      await upsert(EventRsvp as never, `rsvp:${e.key}:${u}`, { eventId: eid, userId: uid(u), status }, { eventId: eid, userId: uid(u) });
    }
    const going = await EventRsvp.countDocuments({ eventId: eid, status: "going" });
    const interested = await EventRsvp.countDocuments({ eventId: eid, status: "interested" });
    await EventModel.updateOne({ _id: eid }, { $set: { goingCount: going + 1, interestedCount: interested } });
  }

  // Chats + messages.
  const chatDefs: [string, string, [string, string][]][] = [
    ["maya", "leo", [["leo", "Hey! Did you see the new trail photos Zoe posted?"], ["maya", "Yes — absolutely stunning. We should plan a sunrise hike soon."], ["leo", "Saturday? I'll bring coffee."]]],
    ["maya", "priya", [["priya", "The sourdough starter finally behaved today 🍞"], ["maya", "Teach me your ways. Mine is still sulking."]]],
    ["maya", "marcus", [["marcus", "Table for two Friday? The peach salad is back."], ["maya", "Booked. See you at 7!"]]],
  ];
  for (let i = 0; i < chatDefs.length; i++) {
    const [a, b, msgs] = chatDefs[i];
    const chat = await upsert<ChatDoc>(Chat as never, `chat:${a}-${b}`, {
      participants: [uid(a), uid(b)],
      lastMessageAt: new Date(Date.now() - int(1, 30) * 3600000),
      lastMessageText: msgs[msgs.length - 1][1].slice(0, 300),
    });
    const chatId = chat._id as Types.ObjectId;
    for (let m = 0; m < msgs.length; m++) {
      const [sender, text] = msgs[m];
      await upsert(Message as never, `msg:${a}-${b}:${m}`, {
        chatId, senderId: uid(sender), senderName: uname(sender), text,
        readBy: [uid(sender), uid(sender === a ? b : a)],
        createdAt: new Date(Date.now() - (msgs.length - m) * 3600000),
      });
    }
  }

  // Notifications for maya.
  const notifDefs: [string, string, string, string][] = [
    ["leo", "like", "Leo Park reacted to your post", `/posts/${postIds[0]}`],
    ["priya", "comment", "Priya Nair commented on your post", `/posts/${postIds[1]}`],
    ["raj", "friend_request", "Raj Patel sent you a friend request", "/friends"],
    ["marcus", "message", "Marcus Webb sent you a message", "/messages"],
    ["zoe", "share", "Zoe Alvarez shared your post", `/posts/${postIds[2]}`],
  ];
  for (let i = 0; i < notifDefs.length; i++) {
    const [actor, type, text, link] = notifDefs[i];
    await upsert(Notification as never, `notif:maya:${i}`, {
      userId: uid("maya"), actorId: uid(actor), actorName: uname(actor), type, text, link,
      read: i >= 3, createdAt: new Date(Date.now() - int(1, 48) * 3600000),
    });
  }

  // Counts table.
  const counts: [string, number][] = [];
  for (const [label, model] of [
    ["users", User], ["friendships", Friendship], ["posts", Post], ["reactions", Reaction],
    ["comments", Comment], ["stories", Story], ["groups", Group], ["groupMembers", GroupMember],
    ["listings", Listing], ["events", EventModel], ["eventRsvps", EventRsvp],
    ["chats", Chat], ["messages", Message], ["notifications", Notification], ["savedItems", SavedItem],
  ] as [string, { countDocuments: (f?: unknown) => Promise<number> }][]) {
    counts.push([label, await model.countDocuments({})]);
  }
  console.log("Faceplace seed complete (idempotent, seedKey upserts):");
  for (const [label, n] of counts) console.log(`  ${label}: ${n}`);
  console.log(`Demo accounts (password ${DEMO_PASSWORD}): maya@example.test (owner), leo@example.test, priya@example.test`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
