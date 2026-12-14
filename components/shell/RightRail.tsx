"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FriendDTO } from "@/lib/domain/types";
import { Avatar } from "@/components/ui/Avatar";
import { useToast } from "@/components/ui/Toast";
import { apiGet, apiPost } from "@/lib/api-client";
import { CakeIcon, SearchIcon } from "@/components/icons";

type Birthday = { userId: string; name: string; avatarHue: number; daysUntil: number; isToday: boolean };

const SPONSORED = [
  { title: "Trailhead Bikes — Spring Sale", sub: "trailhead.example.test", hue: 150 },
  { title: "Northwind Roasters — Fresh Beans", sub: "northwind.example.test", hue: 25 },
  { title: "Learn Piano Online — First Week Free", sub: "keys.example.test", hue: 280 },
];

export function RightRail() {
  const router = useRouter();
  const toast = useToast();
  const [contacts, setContacts] = useState<FriendDTO[]>([]);
  const [birthdays, setBirthdays] = useState<Birthday[]>([]);
  const [filter, setFilter] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await apiGet<{ friends: FriendDTO[] }>("/api/friends");
      const nowMs = Date.now();
      setContacts(data.friends.map((f) => ({ ...f, online: nowMs - new Date(f.lastActiveAt).getTime() < 15 * 60 * 1000 })));
    } catch { setContacts([]); }
    try {
      const { data } = await apiGet<Birthday[]>("/api/birthdays");
      setBirthdays(data);
    } catch { setBirthdays([]); }
  }, []);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void load(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [load]);

  async function openChat(userId: string) {
    try {
      const { data } = await apiPost<{ chat: { id: string } }>("/api/chats/open", { userId });
      router.push(`/messages?chat=${data.chat.id}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not open chat", "error");
    }
  }

  const visible = contacts.filter((c) => c.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <aside aria-label="Contacts and sponsored" className="sticky top-14 hidden h-[calc(100vh-56px)] w-[320px] shrink-0 overflow-y-auto p-4 xl:block">
      <section aria-label="Sponsored">
        <h2 className="mb-2 text-[17px] font-semibold text-text-secondary">Sponsored</h2>
        <ul className="flex flex-col gap-1">
          {SPONSORED.map((s) => (
            <li key={s.title}>
              <a href="https://example.test" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-md p-2 hover:bg-bg-hover">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md text-lg font-bold text-white" style={{ background: `linear-gradient(135deg, hsl(${s.hue} 65% 55%), hsl(${(s.hue + 40) % 360} 65% 42%))` }} aria-hidden="true">
                  {s.title.slice(0, 1)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold">{s.title}</span>
                  <span className="block truncate text-[13px] text-text-secondary">{s.sub}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      {birthdays.length > 0 ? (
        <section aria-label="Birthdays" className="mt-4 border-t border-border-subtle pt-3">
          <h2 className="mb-2 flex items-center gap-2 text-[17px] font-semibold text-text-secondary">
            <CakeIcon size={18} className="text-accent" /> Birthdays
          </h2>
          <ul className="flex flex-col gap-1">
            {birthdays.map((b) => (
              <li key={b.userId} className="flex items-center gap-2.5 rounded-md p-2 hover:bg-bg-hover">
                <Avatar name={b.name} hue={b.avatarHue} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{b.name}</span>
                  <span className="block text-[13px] text-text-secondary">{b.isToday ? "Birthday today — wish them well!" : `Birthday in ${b.daysUntil} day${b.daysUntil === 1 ? "" : "s"}`}</span>
                </span>
                <button onClick={() => void openChat(b.userId)} className="rounded-md bg-bg-secondary-btn px-2.5 py-1.5 text-[13px] font-semibold hover:bg-border-subtle">
                  Wish
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-label="Contacts" className="mt-4 border-t border-border-subtle pt-3">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-[17px] font-semibold text-text-secondary">Contacts</h2>
          <div className="relative">
            <SearchIcon size={14} className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search contacts"
              aria-label="Search contacts"
              className="w-32 rounded-full bg-bg-input py-1.5 pl-7 pr-2 text-[13px] focus:outline-none"
            />
          </div>
        </div>
        {visible.length === 0 ? (
          <p className="px-2 py-3 text-sm text-text-secondary">{contacts.length === 0 ? "No contacts yet — add friends to chat here." : "No contacts match your search."}</p>
        ) : (
          <ul className="flex flex-col">
            {visible.map((c) => {
              const online = c.online ?? false;
              return (
                <li key={c.id}>
                  <button onClick={() => void openChat(c.id)} className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-bg-hover" aria-label={`Chat with ${c.name}`}>
                    <Avatar name={c.name} hue={c.avatarHue} size="md" online={online} />
                    <span className="truncate text-[15px] font-medium">{c.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 px-2 text-xs text-text-muted">
          <Link href="/friends" className="hover:underline">Find more friends</Link>
        </p>
      </section>
    </aside>
  );
}
