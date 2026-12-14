"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { PublicUser } from "@/lib/domain/types";
import { apiGet } from "@/lib/api-client";
import { ToastProvider } from "@/components/ui/Toast";
import { TopNav } from "./TopNav";
import { LeftRail } from "./LeftRail";
import { RightRail } from "./RightRail";
import { LogoMark } from "@/components/icons";

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [booted, setBooted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await apiGet<{ user: PublicUser | null }>("/api/auth/me");
        if (cancelled) return;
        setUser(data.user);
        if (!data.user && pathname !== "/login") router.replace("/login");
        if (data.user && pathname === "/login") router.replace("/");
      } catch {
        if (!cancelled && pathname !== "/login") router.replace("/login");
      } finally {
        if (!cancelled) setBooted(true);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  if (!booted) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg-app">
        <LogoMark size={72} />
        <p className="text-lg font-semibold text-text-secondary">Loading Faceplace…</p>
      </div>
    );
  }

  if (!user) return <ToastProvider>{children}</ToastProvider>;

  return (
    <ToastProvider>
      <TopNav user={user} />
      <div className="flex justify-center pt-14">
        <LeftRail user={user} />
        <main className="min-w-0 flex-1 px-2 py-4 sm:px-4" id="main-content">{children}</main>
        <RightRail />
      </div>
      <MobileNav />
    </ToastProvider>
  );
}

function MobileNav() {
  const pathname = usePathname();
  const items = [
    { href: "/", label: "Home" },
    { href: "/watch", label: "Watch" },
    { href: "/marketplace", label: "Market" },
    { href: "/groups", label: "Groups" },
    { href: "/messages", label: "Chats" },
  ];
  return (
    <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border-subtle bg-bg-panel md:hidden">
      {items.map((i) => {
        const active = i.href === "/" ? pathname === "/" : pathname.startsWith(i.href);
        return (
          <a key={i.href} href={i.href} aria-current={active ? "page" : undefined} className={`flex flex-1 items-center justify-center py-3 text-[13px] font-semibold ${active ? "text-accent" : "text-text-secondary"}`}>
            {i.label}
          </a>
        );
      })}
    </nav>
  );
}
