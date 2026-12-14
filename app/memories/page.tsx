"use client";

import { useCallback, useEffect, useState } from "react";
import type { PostDTO, PublicUser } from "@/lib/domain/types";
import { PostCard } from "@/components/feed/PostCard";
import { EmptyState, ErrorState, PostSkeleton } from "@/components/ui/States";
import { apiGet } from "@/lib/api-client";
import { MemoriesIcon } from "@/components/icons";

export default function MemoriesPage() {
  const [me, setMe] = useState<PublicUser | null>(null);
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [meRes, mem] = await Promise.all([
        apiGet<{ user: PublicUser | null }>("/api/auth/me"),
        apiGet<PostDTO[]>("/api/memories"),
      ]);
      setMe(meRes.data.user);
      setPosts(mem.data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load memories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void load(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [load]);

  if (loading) return <div className="mx-auto flex max-w-[590px] flex-col gap-3"><PostSkeleton /><PostSkeleton /></div>;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!me) return null;

  const today = new Date().toLocaleDateString(undefined, { month: "long", day: "numeric" });

  return (
    <div className="mx-auto flex max-w-[590px] flex-col gap-3 pb-16 md:pb-4">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><MemoriesIcon size={28} className="text-accent" /> On this day</h1>
      <p className="text-sm text-text-secondary">Posts you shared on {today} in previous years, resurfaced automatically.</p>
      {posts.length === 0 ? (
        <EmptyState icon={<MemoriesIcon size={40} />} title="No memories for today" message="When you have posts from this day in past years, they will appear here. The demo seed includes a memory post for the demo account — try logging in as Maya." />
      ) : (
        posts.map((p) => (
          <PostCard key={p.id} post={p} currentUserId={me.id} onChanged={(u) => setPosts((prev) => prev.map((x) => (x.id === u.id ? u : x)))} onHidden={(id) => setPosts((prev) => prev.filter((x) => x.id !== id))} />
        ))
      )}
    </div>
  );
}
