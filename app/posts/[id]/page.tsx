"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { PostDTO, PublicUser } from "@/lib/domain/types";
import { PostCard } from "@/components/feed/PostCard";
import { ErrorState, PostSkeleton } from "@/components/ui/States";
import { apiGet } from "@/lib/api-client";

export default function PostDetailPage() {
  const params = useParams<{ id: string }>();
  const [me, setMe] = useState<PublicUser | null>(null);
  const [post, setPost] = useState<PostDTO | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [meRes, postRes] = await Promise.all([
        apiGet<{ user: PublicUser | null }>("/api/auth/me"),
        apiGet<{ post: PostDTO }>(`/api/posts/${params.id}`),
      ]);
      setMe(meRes.data.user);
      setPost(postRes.data.post);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Post not found");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void load(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [load]);

  if (loading) return <div className="mx-auto max-w-[590px]"><PostSkeleton /></div>;
  if (error || !post) return <div className="mx-auto max-w-[590px]"><ErrorState message={error || "Post not found"} onRetry={() => void load()} /></div>;
  if (!me) return null;

  return (
    <div className="mx-auto max-w-[590px] pb-16 md:pb-4">
      <PostCard post={post} currentUserId={me.id} onChanged={setPost} onHidden={() => setPost(null)} />
    </div>
  );
}
