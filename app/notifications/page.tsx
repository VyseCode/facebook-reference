"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { NotificationDTO } from "@/lib/domain/types";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, CardSkeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { apiGet, apiPost } from "@/lib/api-client";
import { timeAgo } from "@/lib/format";
import { BellIcon } from "@/components/icons";

export default function NotificationsPage() {
  const router = useRouter();
  const toast = useToast();
  const [items, setItems] = useState<NotificationDTO[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await apiGet<{ notifications: NotificationDTO[]; unreadCount: number }>("/api/notifications");
      setItems(data.notifications);
      setUnread(data.unreadCount);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void load(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [load]);

  async function open(n: NotificationDTO) {
    try {
      await apiPost(`/api/notifications/${n.id}/read`);
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      setUnread((u) => Math.max(u - 1, 0));
    } catch { /* navigation still proceeds */ }
    if (n.link) router.push(n.link);
  }

  async function markAll() {
    try {
      await apiPost("/api/notifications/read-all");
      setItems((prev) => prev.map((x) => ({ ...x, read: true })));
      setUnread(0);
      toast("All notifications marked as read");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not mark all read", "error");
    }
  }

  if (loading) return <div className="mx-auto flex max-w-2xl flex-col gap-3"><CardSkeleton /><CardSkeleton /><CardSkeleton /></div>;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-3 pb-16 md:pb-4">
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-2xl font-bold"><BellIcon size={26} className="text-accent" /> Notifications {unread > 0 ? <span className="rounded-full bg-danger px-2 py-0.5 text-sm font-bold text-white">{unread}</span> : null}</h1>
        {unread > 0 ? <Button variant="secondary" size="sm" onClick={() => void markAll()}>Mark all as read</Button> : null}
      </div>
      {items.length === 0 ? (
        <EmptyState icon={<BellIcon size={40} />} title="No notifications yet" message="Likes, comments, friend requests and messages will show up here." />
      ) : (
        <ul className="flex flex-col gap-1.5">
          {items.map((n) => (
            <li key={n.id}>
              <button onClick={() => void open(n)} className={`flex w-full items-center gap-3 rounded-lg border border-border-subtle p-3 text-left shadow-[var(--shadow-card)] hover:bg-bg-hover ${n.read ? "bg-bg-panel" : "bg-bg-active"}`} aria-label={n.text}>
                {n.actorId ? (
                  <Link href={`/profile/${n.actorId}`} onClick={(e) => e.stopPropagation()}>
                    <Avatar name={n.actorName || "?"} size="lg" />
                  </Link>
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-bg-secondary-btn text-text-secondary"><BellIcon size={22} /></span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] leading-snug">{n.text}</span>
                  <span className={`block text-[13px] ${n.read ? "text-text-secondary" : "font-semibold text-accent"}`}>{timeAgo(n.createdAt)}{n.read ? "" : " · New"}</span>
                </span>
                {!n.read ? <span className="h-3 w-3 shrink-0 rounded-full bg-accent" aria-hidden="true" /> : null}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
