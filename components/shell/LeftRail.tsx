"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { PublicUser } from "@/lib/domain/types";
import { Avatar } from "@/components/ui/Avatar";
import {
  FriendsIcon, MemoriesIcon, SavedIcon, GroupsIcon, WatchIcon, MarketplaceIcon, EventsIcon, ChevronDownIcon,
} from "@/components/icons";

const LINKS = [
  { href: "/friends", label: "Friends", Icon: FriendsIcon, color: "#0866ff" },
  { href: "/memories", label: "Memories", Icon: MemoriesIcon, color: "#0866ff" },
  { href: "/saved", label: "Saved", Icon: SavedIcon, color: "#a033ff" },
  { href: "/groups", label: "Groups", Icon: GroupsIcon, color: "#0866ff" },
  { href: "/watch", label: "Watch", Icon: WatchIcon, color: "#0866ff" },
  { href: "/marketplace", label: "Marketplace", Icon: MarketplaceIcon, color: "#0866ff" },
  { href: "/events", label: "Events", Icon: EventsIcon, color: "#e41e3f" },
];

export function LeftRail({ user }: { user: PublicUser }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Shortcuts" className="sticky top-14 hidden h-[calc(100vh-56px)] w-[300px] shrink-0 overflow-y-auto p-2 lg:block xl:w-[320px]">
      <Link
        href={`/profile/${user.id}`}
        className={`flex items-center gap-3 rounded-md px-2 py-2 hover:bg-bg-hover ${pathname === `/profile/${user.id}` ? "bg-bg-active" : ""}`}
      >
        <Avatar name={user.name} hue={user.avatarHue} size="lg" />
        <span className="text-[15px] font-medium">{user.name}</span>
      </Link>
      {LINKS.map(({ href, label, Icon, color }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-md px-2 py-2 hover:bg-bg-hover ${active ? "bg-bg-active" : ""}`}
          >
            <span style={{ color }}><Icon size={32} /></span>
            <span className="text-[15px] font-medium">{label}</span>
          </Link>
        );
      })}
      <Link href="/settings" className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-bg-hover">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-secondary-btn"><ChevronDownIcon size={18} /></span>
        <span className="text-[15px] font-medium">See more</span>
      </Link>
      <p className="mt-4 px-2 text-[13px] leading-relaxed text-text-muted">
        Faceplace — an independent reference clone inspired by Facebook web. Not affiliated with Facebook or Meta. All people and content are fictional.
      </p>
    </nav>
  );
}
