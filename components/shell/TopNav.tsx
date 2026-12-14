"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { PublicUser } from "@/lib/domain/types";
import { Avatar } from "@/components/ui/Avatar";
import { Menu, MenuItem } from "@/components/ui/Menu";
import { useToast } from "@/components/ui/Toast";
import { apiGet, apiPost } from "@/lib/api-client";
import {
  LogoMark, SearchIcon, HomeIcon, WatchIcon, MarketplaceIcon, GroupsIcon, EventsIcon,
  MessengerIcon, BellIcon, SettingsIcon, LogoutIcon, XIcon,
} from "@/components/icons";

const TABS = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/watch", label: "Watch", Icon: WatchIcon },
  { href: "/marketplace", label: "Marketplace", Icon: MarketplaceIcon },
  { href: "/groups", label: "Groups", Icon: GroupsIcon },
  { href: "/events", label: "Events", Icon: EventsIcon },
];

type SearchHit = { people: PublicUser[]; groups: { id: string; name: string; hue: number }[] };

export function TopNav({ user }: { user: PublicUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [unread, setUnread] = useState(0);
  const [msgUnread, setMsgUnread] = useState(0);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const pollBadges = useCallback(async () => {
    try {
      const { data } = await apiGet<{ unreadCount: number }>("/api/notifications");
      setUnread(data.unreadCount);
    } catch { /* keep last */ }
    try {
      const { data } = await apiGet<{ unreadCount: number }[]>("/api/chats");
      setMsgUnread(data.reduce((a, c) => a + c.unreadCount, 0));
    } catch { /* keep last */ }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const kickoff = setTimeout(() => { if (!cancelled) void pollBadges(); }, 0);
    const t = setInterval(() => void pollBadges(), 20000);
    return () => { cancelled = true; clearTimeout(kickoff); clearInterval(t); };
  }, [pollBadges, pathname]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) { const t0 = setTimeout(() => setHits(null), 0); return () => clearTimeout(t0); }
    const t = setTimeout(async () => {
      try {
        const { data } = await apiGet<SearchHit>(`/api/search?q=${encodeURIComponent(query.trim())}&type=all`);
        setHits(data);
      } catch { setHits(null); }
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  async function logout() {
    try {
      await apiPost("/api/auth/logout");
      router.push("/login");
      router.refresh();
    } catch {
      toast("Could not log out", "error");
    }
  }

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-2 border-b border-border-subtle bg-bg-panel px-3 shadow-[var(--shadow-card)]">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Link href="/" aria-label="Faceplace home" className="flex shrink-0 items-center gap-2">
          <LogoMark size={40} />
          <span className="hidden text-[22px] font-bold tracking-tight text-accent xl:block">faceplace</span>
        </Link>
        <div ref={searchRef} className="relative w-full max-w-60">
          <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }}
            onFocus={() => setSearchOpen(true)}
            placeholder="Search Faceplace"
            aria-label="Search Faceplace"
            className="w-full rounded-full bg-bg-input py-2.5 pl-9 pr-8 text-[15px] focus:outline-none"
          />
          {query ? (
            <button onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-bg-secondary-btn p-0.5 text-text-secondary">
              <XIcon size={12} />
            </button>
          ) : null}
          {searchOpen && query.trim().length >= 2 ? (
            <div className="absolute left-0 top-full z-50 mt-1.5 w-80 max-w-[90vw] rounded-lg border border-border-subtle bg-bg-panel p-2 shadow-[var(--shadow-menu)]">
              {hits === null ? (
                <p className="px-2 py-3 text-sm text-text-secondary">Searching…</p>
              ) : hits.people.length === 0 && hits.groups.length === 0 ? (
                <p className="px-2 py-3 text-sm text-text-secondary">No results for “{query}”.</p>
              ) : (
                <>
                  {hits.people.map((p) => (
                    <Link key={p.id} href={`/profile/${p.id}`} onClick={() => setSearchOpen(false)} className="flex items-center gap-2.5 rounded-md px-2 py-2 hover:bg-bg-hover">
                      <Avatar name={p.name} hue={p.avatarHue} size="md" />
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-semibold">{p.name}</span>
                        <span className="block truncate text-[13px] text-text-secondary">{p.city || "Faceplace member"}</span>
                      </span>
                    </Link>
                  ))}
                  {hits.groups.map((g) => (
                    <Link key={g.id} href={`/groups/${g.id}`} onClick={() => setSearchOpen(false)} className="flex items-center gap-2.5 rounded-md px-2 py-2 hover:bg-bg-hover">
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg text-sm font-bold text-white" style={{ background: `linear-gradient(135deg, hsl(${g.hue} 65% 55%), hsl(${(g.hue + 40) % 360} 65% 42%))` }} aria-hidden="true">{g.name.slice(0, 1)}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-semibold">{g.name}</span>
                        <span className="block text-[13px] text-text-secondary">Group</span>
                      </span>
                    </Link>
                  ))}
                  <Link href={`/search?q=${encodeURIComponent(query.trim())}`} onClick={() => setSearchOpen(false)} className="mt-1 block rounded-md px-2 py-2 text-sm font-semibold text-accent hover:bg-bg-hover">
                    See all results for “{query.trim()}”
                  </Link>
                </>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <nav className="hidden flex-1 items-center justify-center gap-1 md:flex" aria-label="Primary">
        {TABS.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              title={label}
              className={`relative flex h-12 w-24 items-center justify-center rounded-md lg:w-28 ${active ? "text-accent" : "text-text-secondary hover:bg-bg-hover"}`}
            >
              <Icon size={26} />
              {active ? <span className="absolute -bottom-[5px] left-0 right-0 h-[3px] rounded-full bg-accent" /> : null}
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-1 items-center justify-end gap-2">
        <Link href="/messages" aria-label={`Messenger${msgUnread ? `, ${msgUnread} unread` : ""}`} className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-bg-secondary-btn hover:bg-border-subtle">
          <MessengerIcon size={20} />
          {msgUnread > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold text-white">{msgUnread > 9 ? "9+" : msgUnread}</span>
          ) : null}
        </Link>
        <Link href="/notifications" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-bg-secondary-btn hover:bg-border-subtle">
          <BellIcon size={20} />
          {unread > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>
          ) : null}
        </Link>
        <Menu
          trigger={
            <button aria-label="Account menu" aria-haspopup="menu" className="rounded-full">
              <Avatar name={user.name} hue={user.avatarHue} size="md" />
            </button>
          }
        >
          {(close) => (
            <>
              <Link href={`/profile/${user.id}`} onClick={close} className="mb-1 flex items-center gap-2.5 rounded-md px-2 py-2 shadow-[var(--shadow-card)] ring-1 ring-border-subtle hover:bg-bg-hover">
                <Avatar name={user.name} hue={user.avatarHue} size="lg" />
                <span>
                  <span className="block text-[17px] font-semibold leading-tight">{user.name}</span>
                  <span className="block text-[13px] text-text-secondary">See your profile</span>
                </span>
              </Link>
              <MenuItem icon={<SettingsIcon size={18} />} onClick={() => { router.push("/settings"); close(); }}>Settings</MenuItem>
              <MenuItem icon={<LogoutIcon size={18} />} onClick={() => { void logout(); close(); }}>Log out</MenuItem>
            </>
          )}
        </Menu>
      </div>
    </header>
  );
}
