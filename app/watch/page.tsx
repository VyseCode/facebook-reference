"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PostDTO, PublicUser } from "@/lib/domain/types";
import { PostCard } from "@/components/feed/PostCard";
import { PostSkeleton, EmptyState, ErrorState } from "@/components/ui/States";
import { apiGet } from "@/lib/api-client";
import { WatchIcon } from "@/components/icons";

const CATEGORIES = ["All", "Comedy", "Cooking", "Travel", "Tech", "Nature", "Music", "DIY"];

export default function WatchPage() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const sentinelRef = useRef<HTMLDivElement>(null);

  const loadFirst = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [me, feed] = await Promise.all([
        apiGet<{ user: PublicUser | null }>("/api/auth/me"),
        apiGet<PostDTO[]>(`/api/watch?limit=8${category !== "All" ? `&category=${encodeURIComponent(category)}` : ""}`),
      ]);
      setUser(me.data.user);
      setPosts(feed.data);
      setCursor(feed.meta?.nextCursor ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load Watch");
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void loadFirst(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [loadFirst]);

  const loadMore = useCallback(async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const { data, meta } = await apiGet<PostDTO[]>(`/api/watch?limit=8&cursor=${encodeURIComponent(cursor)}${category !== "All" ? `&category=${encodeURIComponent(category)}` : ""}`);
      setPosts((p) => [...p, ...data]);
      setCursor(meta?.nextCursor ?? null);
    } catch {
      setCursor(null);
    } finally {
      setLoadingMore(false);
    }
  }, [cursor, loadingMore, category]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver((entries) => { if (entries[0]?.isIntersecting) void loadMore(); }, { rootMargin: "400px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, [loadMore]);

  if (loading) return <div className="mx-auto flex max-w-[590px] flex-col gap-3"><PostSkeleton /><PostSkeleton /></div>;
  if (error) return <div className="mx-auto max-w-[590px]"><ErrorState message={error} onRetry={() => void loadFirst()} /></div>;
  if (!user) return null;

  return (
    <div className="mx-auto flex max-w-[590px] flex-col gap-3 pb-16 md:pb-4">
      <div className="flex items-center gap-2">
        <WatchIcon size={28} className="text-accent" />
        <h1 className="text-2xl font-bold">Watch</h1>
        <span className="rounded bg-bg-secondary-btn px-1.5 py-0.5 text-[11px] font-semibold text-text-secondary">SIMULATED VIDEO</span>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Video categories">
        {CATEGORIES.map((c) => (
          <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${category === c ? "bg-accent text-white" : "bg-bg-secondary-btn hover:bg-border-subtle"}`}>
            {c}
          </button>
        ))}
      </div>
      {posts.length === 0 ? (
        <EmptyState icon={<WatchIcon size={40} />} title="No videos here yet" message="Try another category — simulated videos will appear here." />
      ) : (
        posts.map((p) => (
          <PostCard key={p.id} post={p} currentUserId={user.id} showWhy={false} onChanged={(u) => setPosts((prev) => prev.map((x) => (x.id === u.id ? u : x)))} onHidden={(id) => setPosts((prev) => prev.filter((x) => x.id !== id))} />
        ))
      )}
      <div ref={sentinelRef} aria-hidden="true" />
      {loadingMore ? <PostSkeleton /> : null}
      {!cursor && posts.length > 0 ? <p className="py-4 text-center text-sm text-text-secondary">You&apos;re all caught up on Watch.</p> : null}
    </div>
  );
}
