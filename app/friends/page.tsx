"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { FriendDTO, PublicUser } from "@/lib/domain/types";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, CardSkeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { apiGet, apiPost } from "@/lib/api-client";
import { FriendsIcon } from "@/components/icons";

type FriendsData = {
  friends: FriendDTO[];
  incoming: { fromUser: PublicUser | null; createdAt: string }[];
  outgoing: PublicUser[];
};

export default function FriendsPage() {
  const toast = useToast();
  const [data, setData] = useState<FriendsData | null>(null);
  const [suggestions, setSuggestions] = useState<FriendDTO[]>([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [f, s] = await Promise.all([
        apiGet<FriendsData>("/api/friends"),
        apiGet<FriendDTO[]>("/api/friends/suggestions?limit=12"),
      ]);
      setData(f.data);
      setSuggestions(s.data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load friends");
    }
  }, []);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void load(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [load]);

  async function act(id: string, fn: () => Promise<unknown>, okMsg: string) {
    setBusyId(id);
    try {
      await fn();
      toast(okMsg);
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Action failed", "error");
    } finally {
      setBusyId(null);
    }
  }

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!data) return <div className="flex flex-col gap-3"><CardSkeleton /><CardSkeleton /><CardSkeleton /></div>;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 pb-16 md:pb-4">
      <h1 className="text-2xl font-bold">Friends</h1>

      <section aria-label="Friend requests">
        <h2 className="mb-3 text-xl font-bold">Friend requests</h2>
        {data.incoming.length === 0 ? (
          <EmptyState icon={<FriendsIcon size={40} />} title="No pending requests" message="When someone sends you a friend request, it will show up here." />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {data.incoming.map((r) => r.fromUser ? (
              <div key={r.fromUser.id} className="overflow-hidden rounded-lg border border-border-subtle bg-bg-panel shadow-[var(--shadow-card)]">
                <Link href={`/profile/${r.fromUser.id}`} className="block">
                  <span className="flex h-36 items-center justify-center text-4xl font-bold text-white" style={{ background: `linear-gradient(135deg, hsl(${r.fromUser.avatarHue} 65% 55%), hsl(${(r.fromUser.avatarHue + 40) % 360} 65% 42%))` }} aria-hidden="true">
                    {r.fromUser.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                  </span>
                </Link>
                <div className="p-3">
                  <Link href={`/profile/${r.fromUser.id}`} className="font-semibold hover:underline">{r.fromUser.name}</Link>
                  <p className="text-[13px] text-text-secondary">{r.fromUser.city || "Faceplace member"}</p>
                  <div className="mt-2 flex flex-col gap-1.5">
                    <Button size="sm" loading={busyId === r.fromUser.id} onClick={() => void act(r.fromUser!.id, () => apiPost(`/api/friends/requests/${r.fromUser!.id}/accept`), "Friend added")}>Confirm</Button>
                    <Button size="sm" variant="secondary" disabled={busyId === r.fromUser.id} onClick={() => void act(r.fromUser!.id, () => apiPost(`/api/friends/requests/${r.fromUser!.id}/decline`), "Request declined")}>Delete</Button>
                  </div>
                </div>
              </div>
            ) : null)}
          </div>
        )}
      </section>

      <section aria-label="People you may know">
        <h2 className="mb-3 text-xl font-bold">People you may know</h2>
        {suggestions.length === 0 ? (
          <EmptyState title="No suggestions right now" message="When we find people you may know, they will appear here." />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {suggestions.map((s) => (
              <div key={s.id} className="overflow-hidden rounded-lg border border-border-subtle bg-bg-panel shadow-[var(--shadow-card)]">
                <Link href={`/profile/${s.id}`} className="block">
                  <span className="flex h-36 items-center justify-center text-4xl font-bold text-white" style={{ background: `linear-gradient(135deg, hsl(${s.avatarHue} 65% 55%), hsl(${(s.avatarHue + 40) % 360} 65% 42%))` }} aria-hidden="true">
                    {s.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                  </span>
                </Link>
                <div className="p-3">
                  <Link href={`/profile/${s.id}`} className="font-semibold hover:underline">{s.name}</Link>
                  <p className="text-[13px] text-text-secondary">{s.mutualCount ? `${s.mutualCount} mutual friend${s.mutualCount === 1 ? "" : "s"}` : s.city || "Faceplace member"}</p>
                  <Button size="sm" className="mt-2 w-full" loading={busyId === s.id} onClick={() => void act(s.id, () => apiPost("/api/friends/requests", { toUserId: s.id }), "Friend request sent")}>
                    Add friend
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Your friends">
        <h2 className="mb-3 text-xl font-bold">Your friends <span className="text-base font-normal text-text-secondary">({data.friends.length})</span></h2>
        {data.outgoing.length > 0 ? (
          <p className="mb-3 text-sm text-text-secondary">Sent requests: {data.outgoing.map((o) => o.name).join(", ")}</p>
        ) : null}
        {data.friends.length === 0 ? (
          <EmptyState icon={<FriendsIcon size={40} />} title="No friends yet" message="Send friend requests from the suggestions above to get started." />
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {data.friends.map((f) => (
              <li key={f.id} className="flex items-center gap-3 rounded-lg border border-border-subtle bg-bg-panel p-3 shadow-[var(--shadow-card)]">
                <Link href={`/profile/${f.id}`}><Avatar name={f.name} hue={f.avatarHue} size="lg" /></Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/profile/${f.id}`} className="font-semibold hover:underline">{f.name}</Link>
                  <p className="truncate text-[13px] text-text-secondary">{f.city || f.work || "Faceplace member"}</p>
                </div>
                <Link href={`/messages?user=${f.id}`} className="rounded-md bg-bg-secondary-btn px-3 py-1.5 text-sm font-semibold hover:bg-border-subtle">Message</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
