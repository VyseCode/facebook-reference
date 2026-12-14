"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import type { FriendDTO, PostDTO, PublicUser } from "@/lib/domain/types";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Textarea } from "@/components/ui/Input";
import { PostCard } from "@/components/feed/PostCard";
import { Composer } from "@/components/feed/Composer";
import { EmptyState, ErrorState, PostSkeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { apiGet, apiPost, apiPatch } from "@/lib/api-client";
import { PinIcon, BriefcaseIcon, CakeIcon, EditIcon, MessengerIcon } from "@/components/icons";

type ProfileData = { user: PublicUser; friendship: string };

export default function ProfilePage() {
  const params = useParams<{ id: string }>();
  const userId = params.id;
  const router = useRouter();
  const toast = useToast();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [me, setMe] = useState<PublicUser | null>(null);
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [friends, setFriends] = useState<FriendDTO[]>([]);
  const [tab, setTab] = useState<"posts" | "about" | "friends">("posts");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [city, setCity] = useState("");
  const [work, setWork] = useState("");
  const [birthday, setBirthday] = useState("");
  const [coverHue, setCoverHue] = useState(210);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, meRes, postRes, friendRes] = await Promise.all([
        apiGet<ProfileData>(`/api/users/${userId}`),
        apiGet<{ user: PublicUser | null }>("/api/auth/me"),
        apiGet<PostDTO[]>(`/api/users/${userId}/posts?limit=20`),
        apiGet<FriendDTO[]>(`/api/users/${userId}/friends`),
      ]);
      setProfile(p.data);
      setMe(meRes.data.user);
      setPosts(postRes.data);
      setFriends(friendRes.data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load profile");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void load(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [load]);

  useEffect(() => {
    if (!profile) return;
    const t = setTimeout(() => {
      setName(profile.user.name);
      setBio(profile.user.bio);
      setCity(profile.user.city);
      setWork(profile.user.work);
      setBirthday(profile.user.birthday);
      setCoverHue(profile.user.coverHue);
    }, 0);
    return () => clearTimeout(t);
  }, [profile]);

  async function saveProfile() {
    setBusy(true);
    try {
      await apiPatch("/api/users/me", { name: name.trim(), bio: bio.trim(), city: city.trim(), work: work.trim(), birthday: birthday || undefined, coverHue });
      setEditOpen(false);
      toast("Profile updated");
      void load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not update profile", "error");
    } finally {
      setBusy(false);
    }
  }

  async function friendAction() {
    if (!profile) return;
    try {
      if (profile.friendship === "incoming") {
        await apiPost(`/api/friends/requests/${userId}/accept`);
        toast("Friend added");
      } else if (profile.friendship === "none" || profile.friendship === "declined") {
        await apiPost("/api/friends/requests", { toUserId: userId });
        toast("Friend request sent");
      } else {
        return;
      }
      void load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Action failed", "error");
    }
  }

  async function message() {
    try {
      const { data } = await apiPost<{ chat: { id: string } }>("/api/chats/open", { userId });
      router.push(`/messages?chat=${data.chat.id}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not open chat", "error");
    }
  }

  if (loading) return <div className="mx-auto flex max-w-3xl flex-col gap-3"><div className="h-64 animate-pulse rounded-lg bg-bg-secondary-btn" aria-hidden="true" /><PostSkeleton /></div>;
  if (error || !profile) return <ErrorState message={error || "Profile not found"} onRetry={() => void load()} />;

  const u = profile.user;
  const isSelf = me?.id === u.id;
  const joined = u.joinedAt ? new Date(u.joinedAt).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "";

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3 pb-16 md:pb-4">
      <div className="overflow-hidden rounded-lg border border-border-subtle bg-bg-panel shadow-[var(--shadow-card)]">
        <div className="relative h-48 sm:h-56" style={{ background: `linear-gradient(120deg, hsl(${u.coverHue} 65% 52%), hsl(${(u.coverHue + 60) % 360} 65% 38%))` }}>
          <span className="absolute bottom-2 right-2 rounded bg-black/45 px-2 py-0.5 text-[11px] font-semibold text-white">Simulated cover</span>
        </div>
        <div className="relative px-4 pb-3">
          <div className="-mt-16 mb-2 sm:-mt-20">
            <Avatar name={u.name} hue={u.avatarHue} size="xxl" className="ring-4 ring-white" />
          </div>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-3xl font-bold leading-tight">{u.name}</h1>
              <p className="text-[15px] text-text-secondary">{friends.length} friends{joined ? ` · Joined ${joined}` : ""}</p>
              {u.bio ? <p className="mt-1 max-w-md text-[15px]">{u.bio}</p> : null}
            </div>
            <div className="flex gap-2">
              {isSelf ? (
                <Button variant="secondary" onClick={() => setEditOpen(true)}><EditIcon size={16} /> Edit profile</Button>
              ) : (
                <>
                  {profile.friendship === "friends" ? (
                    <span className="inline-flex items-center rounded-md bg-bg-active px-3 py-2 text-sm font-semibold text-accent">Friends</span>
                  ) : profile.friendship === "outgoing" ? (
                    <span className="inline-flex items-center rounded-md bg-bg-secondary-btn px-3 py-2 text-sm font-semibold text-text-secondary">Request sent</span>
                  ) : (
                    <Button onClick={() => void friendAction()}>{profile.friendship === "incoming" ? "Confirm friend" : "Add friend"}</Button>
                  )}
                  <Button variant="secondary" onClick={() => void message()}><MessengerIcon size={16} /> Message</Button>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="flex border-t border-border-subtle" role="tablist" aria-label="Profile sections">
          {(["posts", "about", "friends"] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`flex-1 py-2.5 text-sm font-semibold capitalize ${tab === t ? "border-b-[3px] border-accent text-accent" : "text-text-secondary hover:bg-bg-hover"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === "posts" ? (
        <div className="flex flex-col gap-3">
          {isSelf && me ? <Composer currentUser={me} onCreated={(p) => setPosts((prev) => [p, ...prev])} /> : null}
          {posts.length === 0 ? (
            <EmptyState title={isSelf ? "No posts yet" : "No public posts"} message={isSelf ? "Share your first update with the composer above." : "Posts this person shares publicly or with friends will appear here."} />
          ) : me ? (
            posts.map((p) => (
              <PostCard key={p.id} post={p} currentUserId={me.id} onChanged={(upd) => setPosts((prev) => prev.map((x) => (x.id === upd.id ? upd : x)))} onHidden={(id) => setPosts((prev) => prev.filter((x) => x.id !== id))} />
            ))
          ) : null}
        </div>
      ) : null}

      {tab === "about" ? (
        <div className="rounded-lg border border-border-subtle bg-bg-panel p-4 shadow-[var(--shadow-card)]">
          <h2 className="mb-3 text-xl font-bold">About</h2>
          <ul className="flex flex-col gap-2.5 text-[15px]">
            {u.work ? <li className="flex items-center gap-2.5"><BriefcaseIcon size={18} className="text-text-secondary" /> Works at {u.work}</li> : null}
            {u.city ? <li className="flex items-center gap-2.5"><PinIcon size={18} className="text-text-secondary" /> Lives in {u.city}</li> : null}
            {u.birthday ? <li className="flex items-center gap-2.5"><CakeIcon size={18} className="text-text-secondary" /> Birthday {u.birthday}</li> : null}
            {joined ? <li className="flex items-center gap-2.5"><span className="text-text-secondary">Joined</span> {joined}</li> : null}
            {!u.work && !u.city && !u.birthday ? <li className="text-text-secondary">Nothing here yet.</li> : null}
          </ul>
        </div>
      ) : null}

      {tab === "friends" ? (
        <div className="rounded-lg border border-border-subtle bg-bg-panel p-4 shadow-[var(--shadow-card)]">
          <h2 className="mb-3 text-xl font-bold">Friends ({friends.length})</h2>
          {friends.length === 0 ? (
            <p className="text-sm text-text-secondary">No friends to show yet.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {friends.map((f) => (
                <li key={f.id} className="flex items-center gap-3 rounded-md p-1.5 hover:bg-bg-hover">
                  <Link href={`/profile/${f.id}`}><Avatar name={f.name} hue={f.avatarHue} size="lg" /></Link>
                  <div className="min-w-0">
                    <Link href={`/profile/${f.id}`} className="font-semibold hover:underline">{f.name}</Link>
                    <p className="truncate text-[13px] text-text-secondary">{f.city || f.work || "Faceplace member"}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit profile">
        <div className="flex flex-col gap-3">
          <Field label="Name" htmlFor="edit-name"><Input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></Field>
          <Field label="Bio" htmlFor="edit-bio"><Textarea id="edit-bio" value={bio} onChange={(e) => setBio(e.target.value)} rows={3} maxLength={300} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="City" htmlFor="edit-city"><Input id="edit-city" value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} /></Field>
            <Field label="Work" htmlFor="edit-work"><Input id="edit-work" value={work} onChange={(e) => setWork(e.target.value)} maxLength={120} /></Field>
          </div>
          <Field label="Birthday (MM-DD)" htmlFor="edit-bday" hint="Used for birthday reminders. Leave blank to clear.">
            <Input id="edit-bday" value={birthday} onChange={(e) => setBirthday(e.target.value)} placeholder="MM-DD" maxLength={10} />
          </Field>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Cover color</p>
            <div className="flex gap-1.5" role="group" aria-label="Cover color">
              {[210, 150, 280, 20, 340, 45, 180, 260].map((h) => (
                <button key={h} onClick={() => setCoverHue(h)} aria-label={`Cover color ${h}`} aria-pressed={coverHue === h} className={`h-8 w-8 rounded-full border-2 ${coverHue === h ? "border-text-primary" : "border-transparent"}`} style={{ background: `linear-gradient(135deg, hsl(${h} 65% 52%), hsl(${(h + 50) % 360} 65% 40%))` }} />
              ))}
            </div>
          </div>
          <Button onClick={() => void saveProfile()} loading={busy} disabled={!name.trim()} className="w-full">Save changes</Button>
        </div>
      </Modal>
    </div>
  );
}
