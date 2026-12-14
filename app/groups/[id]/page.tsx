"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import type { GroupDTO, PostDTO, PublicUser } from "@/lib/domain/types";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { PostCard } from "@/components/feed/PostCard";
import { Composer } from "@/components/feed/Composer";
import { EmptyState, ErrorState, PostSkeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { apiGet, apiPost, apiPatch, apiDelete } from "@/lib/api-client";
import { LockIcon, GlobeIcon, UsersIcon, InfoIcon } from "@/components/icons";

type Member = { user: PublicUser | null; role: string; joinedAt: string };
type Insights = { memberCount: number; postCount: number; postsThisWeek: number; topContributors: { userId: string; name: string; posts: number }[]; simulated: boolean };

export default function GroupDetailPage() {
  const params = useParams<{ id: string }>();
  const groupId = params.id;
  const toast = useToast();
  const [group, setGroup] = useState<GroupDTO | null>(null);
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [insights, setInsights] = useState<Insights | null>(null);
  const [me, setMe] = useState<PublicUser | null>(null);
  const [tab, setTab] = useState<"posts" | "members" | "about">("posts");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [g, p, m, meRes] = await Promise.all([
        apiGet<{ group: GroupDTO }>(`/api/groups/${groupId}`),
        apiGet<PostDTO[]>(`/api/groups/${groupId}/posts?limit=20`),
        apiGet<Member[]>(`/api/groups/${groupId}/members`),
        apiGet<{ user: PublicUser | null }>("/api/auth/me"),
      ]);
      setGroup(g.data.group);
      setPosts(p.data);
      setMembers(m.data);
      setMe(meRes.data.user);
      setError("");
      if (g.data.group.myRole === "admin") {
        try {
          const ins = await apiGet<Insights>(`/api/groups/${groupId}/insights`);
          setInsights(ins.data);
        } catch { setInsights(null); }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load group");
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void load(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [load]);

  async function join() {
    try {
      const { data } = await apiPost<{ group: GroupDTO }>(`/api/groups/${groupId}/join`);
      setGroup(data.group);
      toast("Joined group");
      void load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not join", "error");
    }
  }

  async function leave() {
    if (!confirm("Leave this group?")) return;
    try {
      await apiPost(`/api/groups/${groupId}/leave`);
      toast("Left group");
      void load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not leave", "error");
    }
  }

  async function setRole(userId: string, role: "admin" | "member") {
    try {
      await apiPatch(`/api/groups/${groupId}/members/${userId}`, { role });
      toast(role === "admin" ? "Member promoted to admin" : "Admin demoted to member");
      void load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not change role", "error");
    }
  }

  async function removeMember(userId: string, name: string) {
    if (!confirm(`Remove ${name} from the group?`)) return;
    try {
      await apiDelete(`/api/groups/${groupId}/members/${userId}`);
      toast("Member removed");
      void load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not remove member", "error");
    }
  }

  if (loading) return <div className="mx-auto flex max-w-[590px] flex-col gap-3"><PostSkeleton /><PostSkeleton /></div>;
  if (error || !group) return <ErrorState message={error || "Group not found"} onRetry={() => void load()} />;

  const isAdmin = group.myRole === "admin";

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3 pb-16 md:pb-4">
      <div className="overflow-hidden rounded-lg border border-border-subtle bg-bg-panel shadow-[var(--shadow-card)]">
        <div className="flex h-40 items-center justify-center text-5xl font-bold text-white" style={{ background: `linear-gradient(120deg, hsl(${group.hue} 65% 50%), hsl(${(group.hue + 60) % 360} 65% 38%))` }} aria-hidden="true">
          {group.name.slice(0, 1)}
        </div>
        <div className="p-4">
          <h1 className="text-2xl font-bold">{group.name}</h1>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-text-secondary">
            {group.privacy === "private" ? <LockIcon size={14} /> : <GlobeIcon size={14} />}
            {group.privacy === "private" ? "Private group" : "Public group"} · {group.memberCount} members
          </p>
          <div className="mt-3 flex gap-2">
            {group.myRole ? (
              <>
                <Button variant="secondary" onClick={() => void leave()}>Leave group</Button>
                {isAdmin ? <span className="inline-flex items-center rounded-md bg-bg-active px-3 py-2 text-sm font-semibold text-accent">You&apos;re an admin</span> : null}
              </>
            ) : (
              <Button onClick={() => void join()}>Join group</Button>
            )}
          </div>
        </div>
        <div className="flex border-t border-border-subtle" role="tablist" aria-label="Group sections">
          {(["posts", "members", "about"] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2.5 text-sm font-semibold capitalize ${tab === t ? "border-b-[3px] border-accent text-accent" : "text-text-secondary hover:bg-bg-hover"}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {insights && isAdmin ? (
        <section aria-label="Group insights" className="rounded-lg border border-border-subtle bg-bg-panel p-4 shadow-[var(--shadow-card)]">
          <h2 className="flex items-center gap-2 text-[17px] font-bold"><InfoIcon size={18} className="text-accent" /> Admin insights <span className="rounded bg-bg-secondary-btn px-1.5 py-0.5 text-[11px] font-semibold text-text-secondary">SIMULATED</span></h2>
          <div className="mt-3 grid grid-cols-3 gap-3 text-center">
            <div><p className="text-2xl font-bold">{insights.memberCount}</p><p className="text-[13px] text-text-secondary">Members</p></div>
            <div><p className="text-2xl font-bold">{insights.postCount}</p><p className="text-[13px] text-text-secondary">Total posts</p></div>
            <div><p className="text-2xl font-bold">{insights.postsThisWeek}</p><p className="text-[13px] text-text-secondary">Posts this week</p></div>
          </div>
          {insights.topContributors.length > 0 ? (
            <div className="mt-3">
              <p className="text-sm font-semibold">Top contributors</p>
              <ul className="mt-1 flex flex-col gap-1">
                {insights.topContributors.map((c) => (
                  <li key={c.userId} className="flex items-center justify-between text-sm">
                    <Link href={`/profile/${c.userId}`} className="hover:underline">{c.name}</Link>
                    <span className="text-text-secondary">{c.posts} posts</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="mt-2 text-xs text-text-muted">Computed live from group activity; forecasting is simulated.</p>
        </section>
      ) : null}

      {tab === "posts" ? (
        <div className="flex flex-col gap-3">
          {group.myRole && me ? (
            <Composer currentUser={me} groupId={group.id} groupName={group.name} onCreated={(p) => setPosts((prev) => [p, ...prev])} />
          ) : (
            <p className="rounded-lg border border-border-subtle bg-bg-panel p-4 text-center text-sm text-text-secondary">Join this group to post and comment.</p>
          )}
          {posts.length === 0 ? (
            <EmptyState icon={<UsersIcon size={40} />} title="No posts yet" message="Be the first to share something with this group." />
          ) : me ? (
            posts.map((p) => (
              <PostCard key={p.id} post={p} currentUserId={me.id} onChanged={(u) => setPosts((prev) => prev.map((x) => (x.id === u.id ? u : x)))} onHidden={(id) => setPosts((prev) => prev.filter((x) => x.id !== id))} />
            ))
          ) : null}
        </div>
      ) : null}

      {tab === "members" ? (
        <div className="rounded-lg border border-border-subtle bg-bg-panel p-4 shadow-[var(--shadow-card)]">
          <h2 className="mb-3 text-[17px] font-bold">Members ({members.length})</h2>
          <ul className="flex flex-col gap-2">
            {members.map((m) => m.user ? (
              <li key={m.user.id} className="flex items-center gap-3 rounded-md p-1.5 hover:bg-bg-hover">
                <Link href={`/profile/${m.user.id}`}><Avatar name={m.user.name} hue={m.user.avatarHue} size="md" /></Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/profile/${m.user.id}`} className="font-semibold hover:underline">{m.user.name}</Link>
                  <p className="text-[13px] capitalize text-text-secondary">{m.role}</p>
                </div>
                {isAdmin && me && m.user.id !== me.id ? (
                  <div className="flex gap-1.5">
                    <button onClick={() => void setRole(m.user!.id, m.role === "admin" ? "member" : "admin")} className="rounded-md bg-bg-secondary-btn px-2.5 py-1.5 text-[13px] font-semibold hover:bg-border-subtle">
                      {m.role === "admin" ? "Demote" : "Make admin"}
                    </button>
                    <button onClick={() => void removeMember(m.user!.id, m.user!.name)} className="rounded-md bg-bg-secondary-btn px-2.5 py-1.5 text-[13px] font-semibold text-danger hover:bg-border-subtle">Remove</button>
                  </div>
                ) : null}
              </li>
            ) : null)}
          </ul>
        </div>
      ) : null}

      {tab === "about" ? (
        <div className="flex flex-col gap-3">
          <div className="rounded-lg border border-border-subtle bg-bg-panel p-4 shadow-[var(--shadow-card)]">
            <h2 className="mb-2 text-[17px] font-bold">About</h2>
            <p className="whitespace-pre-wrap text-[15px]">{group.description || "No description yet."}</p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-panel p-4 shadow-[var(--shadow-card)]">
            <h2 className="mb-2 text-[17px] font-bold">Group rules</h2>
            <p className="whitespace-pre-wrap text-[15px]">{group.rules || "No rules posted yet. Be kind and stay on topic."}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
