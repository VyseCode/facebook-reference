"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { PostDTO, PublicUser } from "@/lib/domain/types";
import { apiGet } from "@/lib/api-client";
import { PostCard } from "@/components/feed/PostCard";
import { Composer } from "@/components/feed/Composer";
import { StoriesRail } from "@/components/feed/StoriesRail";
import { PostSkeleton, EmptyState, ErrorState } from "@/components/ui/States";
import { MemoriesIcon } from "@/components/icons";

export default function HomePage() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [memoriesCount, setMemoriesCount] = useState(0);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const loadFirst = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [{ data: me }, feed, mem] = await Promise.all([
        apiGet<{ user: PublicUser | null }>("/api/auth/me"),
        apiGet<PostDTO[]>("/api/feed?limit=10"),
        apiGet<PostDTO[]>("/api/memories").catch(() => ({ data: [] as PostDTO[] })),
      ]);
      setUser(me.user);
      setPosts(feed.data);
      setCursor(feed.meta?.nextCursor ?? null);
      setMemoriesCount(mem.data.length);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load feed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void loadFirst(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [loadFirst]);

  const loadMore = useCallback(async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const { data, meta } = await apiGet<PostDTO[]>(`/api/feed?limit=10&cursor=${encodeURIComponent(cursor)}`);
      setPosts((p) => [...p, ...data]);
      setCursor(meta?.nextCursor ?? null);
    } catch {
      setCursor(null);
    } finally {
      setLoadingMore(false);
    }
  }, [cursor, loadingMore]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) void loadMore();
    }, { rootMargin: "400px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, [loadMore]);

  function updatePost(updated: PostDTO) {
    setPosts((p) => p.map((x) => (x.id === updated.id ? updated : x)));
  }
  function removePost(id: string) {
    setPosts((p) => p.filter((x) => x.id !== id));
  }

  if (loading) {
    return (
      <div className="mx-auto flex max-w-[590px] flex-col gap-3">
        <div className="h-48 animate-pulse rounded-lg bg-bg-secondary-btn" aria-hidden="true" />
        <PostSkeleton /><PostSkeleton /><PostSkeleton />
      </div>
    );
  }
  if (error) return <div className="mx-auto max-w-[590px]"><ErrorState message={error} onRetry={() => void loadFirst()} /></div>;
  if (!user) return null;

  return (
    <div className="mx-auto flex max-w-[590px] flex-col gap-3 pb-16 md:pb-4">
      <StoriesRail currentUser={user} />
      <Composer currentUser={user} onCreated={(p) => setPosts((prev) => [p, ...prev])} />

      {memoriesCount > 0 ? (
        <Link href="/memories" className="flex items-center gap-3 rounded-lg border border-border-subtle bg-bg-panel p-3 shadow-[var(--shadow-card)] hover:bg-bg-hover">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-bg-active text-accent"><MemoriesIcon size={24} /></span>
          <span>
            <span className="block text-[15px] font-semibold">On this day</span>
            <span className="block text-[13px] text-text-secondary">You have {memoriesCount} {memoriesCount === 1 ? "memory" : "memories"} to look back on.</span>
          </span>
        </Link>
      ) : null}

      {posts.length === 0 ? (
        <EmptyState
          title="Your feed is quiet"
          message="Posts from your friends and public posts will appear here. Try creating your first post or finding friends."
          action={<Link href="/friends" className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover">Find friends</Link>}
        />
      ) : (
        posts.map((p) => (
          <PostCard key={p.id} post={p} currentUserId={user.id} onChanged={updatePost} onHidden={removePost} />
        ))
      )}

      <div ref={sentinelRef} aria-hidden="true" />
      {loadingMore ? <PostSkeleton /> : null}
      {!cursor && posts.length > 0 ? <p className="py-4 text-center text-sm text-text-secondary">You&apos;re all caught up.</p> : null}
    </div>
  );
}
