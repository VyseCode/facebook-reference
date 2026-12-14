"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { PostDTO, PublicUser } from "@/lib/domain/types";
import { Avatar } from "@/components/ui/Avatar";
import { PostCard } from "@/components/feed/PostCard";
import { EmptyState, ErrorState, PostSkeleton } from "@/components/ui/States";
import { apiGet } from "@/lib/api-client";
import { formatMoney } from "@/lib/format";
import { SearchIcon } from "@/components/icons";

type Results = {
  people: PublicUser[];
  posts: PostDTO[];
  groups: { id: string; name: string; description: string; hue: number; memberCount: number; privacy: string }[];
  marketplace: { id: string; title: string; priceMinor: number; price: number; category: string; hue: number; sellerName: string }[];
};

function SearchInner() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const [me, setMe] = useState<PublicUser | null>(null);
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (q.trim().length < 2) { setLoading(false); setResults(null); return; }
    setLoading(true);
    try {
      const [meRes, res] = await Promise.all([
        apiGet<{ user: PublicUser | null }>("/api/auth/me"),
        apiGet<Results>(`/api/search?q=${encodeURIComponent(q.trim())}&type=all`),
      ]);
      setMe(meRes.data.user);
      setResults(res.data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed");
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void load(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [load]);

  if (q.trim().length < 2) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState icon={<SearchIcon size={40} />} title="Search Faceplace" message="Type at least 2 characters in the search box above to find people, posts, groups and marketplace listings." />
      </div>
    );
  }
  if (loading) return <div className="mx-auto flex max-w-[590px] flex-col gap-3"><PostSkeleton /><PostSkeleton /></div>;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!results) return null;

  const empty = results.people.length === 0 && results.posts.length === 0 && results.groups.length === 0 && results.marketplace.length === 0;

  return (
    <div className="mx-auto flex max-w-[590px] flex-col gap-5 pb-16 md:pb-4">
      <h1 className="text-2xl font-bold">Results for “{q.trim()}”</h1>
      {empty ? (
        <EmptyState icon={<SearchIcon size={40} />} title="No results found" message={`Nothing matched “${q.trim()}”. Try different keywords.`} />
      ) : (
        <>
          {results.people.length > 0 ? (
            <section aria-label="People">
              <h2 className="mb-2 text-lg font-bold">People</h2>
              <ul className="flex flex-col gap-1.5">
                {results.people.map((p) => (
                  <li key={p.id}>
                    <Link href={`/profile/${p.id}`} className="flex items-center gap-3 rounded-lg border border-border-subtle bg-bg-panel p-3 shadow-[var(--shadow-card)] hover:bg-bg-hover">
                      <Avatar name={p.name} hue={p.avatarHue} size="lg" />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{p.name}</span>
                        <span className="block truncate text-[13px] text-text-secondary">{p.city || p.work || "Faceplace member"}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {results.groups.length > 0 ? (
            <section aria-label="Groups">
              <h2 className="mb-2 text-lg font-bold">Groups</h2>
              <ul className="flex flex-col gap-1.5">
                {results.groups.map((g) => (
                  <li key={g.id}>
                    <Link href={`/groups/${g.id}`} className="flex items-center gap-3 rounded-lg border border-border-subtle bg-bg-panel p-3 shadow-[var(--shadow-card)] hover:bg-bg-hover">
                      <span className="flex h-12 w-12 items-center justify-center rounded-lg text-lg font-bold text-white" style={{ background: `linear-gradient(135deg, hsl(${g.hue} 65% 55%), hsl(${(g.hue + 40) % 360} 65% 42%))` }} aria-hidden="true">{g.name.slice(0, 1)}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{g.name}</span>
                        <span className="block truncate text-[13px] text-text-secondary">{g.memberCount} members · {g.privacy}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {results.marketplace.length > 0 ? (
            <section aria-label="Marketplace">
              <h2 className="mb-2 text-lg font-bold">Marketplace</h2>
              <ul className="flex flex-col gap-1.5">
                {results.marketplace.map((m) => (
                  <li key={m.id}>
                    <Link href="/marketplace" className="flex items-center gap-3 rounded-lg border border-border-subtle bg-bg-panel p-3 shadow-[var(--shadow-card)] hover:bg-bg-hover">
                      <span className="flex h-12 w-12 items-center justify-center rounded-lg text-lg font-bold text-white" style={{ background: `linear-gradient(135deg, hsl(${m.hue} 65% 55%), hsl(${(m.hue + 40) % 360} 65% 42%))` }} aria-hidden="true">{m.title.slice(0, 1)}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{m.title}</span>
                        <span className="block truncate text-[13px] text-text-secondary">{formatMoney(m.priceMinor)} · {m.category} · {m.sellerName}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {results.posts.length > 0 && me ? (
            <section aria-label="Posts">
              <h2 className="mb-2 text-lg font-bold">Posts</h2>
              <div className="flex flex-col gap-3">
                {results.posts.map((p) => (
                  <PostCard key={p.id} post={p} currentUserId={me.id} onChanged={(u) => setResults((r) => r ? { ...r, posts: r.posts.map((x) => (x.id === u.id ? u : x)) } : r)} onHidden={(id) => setResults((r) => r ? { ...r, posts: r.posts.filter((x) => x.id !== id) } : r)} />
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[590px]"><PostSkeleton /></div>}>
      <SearchInner />
    </Suspense>
  );
}
