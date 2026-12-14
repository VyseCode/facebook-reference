"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { PostDTO, PublicUser } from "@/lib/domain/types";
import { PostCard } from "@/components/feed/PostCard";
import { EmptyState, ErrorState, PostSkeleton } from "@/components/ui/States";
import { apiGet } from "@/lib/api-client";
import { SavedIcon } from "@/components/icons";

export default function SavedPage() {
  const [me, setMe] = useState<PublicUser | null>(null);
  const [posts, setPosts] = useState<PostDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [meRes, saved] = await Promise.all([
        apiGet<{ user: PublicUser | null }>("/api/auth/me"),
        apiGet<PostDTO[]>("/api/saved"),
      ]);
      setMe(meRes.data.user);
      setPosts(saved.data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load saved posts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void load(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [load]);

  if (loading) return <div className="mx-auto flex max-w-[590px] flex-col gap-3"><PostSkeleton /><PostSkeleton /></div>;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!me) return null;

  return (
    <div className="mx-auto flex max-w-[590px] flex-col gap-3 pb-16 md:pb-4">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><SavedIcon size={26} className="text-accent" /> Saved</h1>
      <p className="text-sm text-text-secondary">Posts you saved from the ··· menu on any post. Saved marketplace listings live in <Link href="/marketplace" className="font-semibold text-accent hover:underline">Marketplace → Saved items</Link>.</p>
      {posts.length === 0 ? (
        <EmptyState icon={<SavedIcon size={40} />} title="Nothing saved yet" message="Use the ··· menu on a post and choose “Save post” to keep it here." action={<Link href="/" className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover">Browse feed</Link>} />
      ) : (
        posts.map((p) => (
          <PostCard key={p.id} post={p} currentUserId={me.id} onChanged={(u) => setPosts((prev) => prev.map((x) => (x.id === u.id ? u : x)))} onHidden={(id) => setPosts((prev) => prev.filter((x) => x.id !== id))} />
        ))
      )}
    </div>
  );
}
