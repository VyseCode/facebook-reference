"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { ChatDTO, MessageDTO, PublicUser } from "@/lib/domain/types";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { apiGet, apiPost } from "@/lib/api-client";
import { timeAgo } from "@/lib/format";
import { MessengerIcon, SendIcon } from "@/components/icons";

function MessagesInner() {
  const searchParams = useSearchParams();
  const toast = useToast();
  const [me, setMe] = useState<PublicUser | null>(null);
  const [chats, setChats] = useState<ChatDTO[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<string | null>(null);

  const loadChats = useCallback(async () => {
    const { data } = await apiGet<ChatDTO[]>("/api/chats");
    setChats(data);
    return data;
  }, []);

  const loadMessages = useCallback(async (chatId: string) => {
    const { data } = await apiGet<MessageDTO[]>(`/api/chats/${chatId}/messages`);
    if (activeRef.current === chatId) setMessages(data);
    return data;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [{ data: meData }, chatList] = await Promise.all([
          apiGet<{ user: PublicUser | null }>("/api/auth/me"),
          loadChats(),
        ]);
        setMe(meData.user);
        const wanted = searchParams.get("chat");
        const userParam = searchParams.get("user");
        let initial: string | null = wanted;
        if (!initial && userParam) {
          try {
            const { data } = await apiPost<{ chat: ChatDTO }>("/api/chats/open", { userId: userParam });
            initial = data.chat.id;
            await loadChats();
          } catch { /* fall through */ }
        }
        if (!initial && chatList.length > 0) initial = chatList[0].id;
        if (initial) {
          activeRef.current = initial;
          setActiveId(initial);
          await loadMessages(initial);
          await apiPost(`/api/chats/${initial}/read`).catch(() => {});
        }
        setError("");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load chats");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll for new messages while a chat is open (realtime seam: swap for push later).
  useEffect(() => {
    if (!activeId) return;
    const t = setInterval(() => {
      void loadMessages(activeId).then(() => loadChats()).catch(() => {});
    }, 8000);
    return () => clearInterval(t);
  }, [activeId, loadMessages, loadChats]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function openChat(chatId: string) {
    activeRef.current = chatId;
    setActiveId(chatId);
    setMessages([]);
    try {
      await loadMessages(chatId);
      await apiPost(`/api/chats/${chatId}/read`);
      await loadChats();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not open chat", "error");
    }
  }

  async function send() {
    if (!activeId || !draft.trim()) return;
    const text = draft.trim();
    setDraft("");
    try {
      const { data } = await apiPost<{ message: MessageDTO }>(`/api/chats/${activeId}/messages`, { text });
      setMessages((m) => [...m, data.message]);
      await loadChats();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not send message", "error");
      setDraft(text);
    }
  }

  const active = chats.find((c) => c.id === activeId) ?? null;

  if (loading) return <div className="mx-auto max-w-4xl"><div className="h-96 animate-pulse rounded-lg bg-bg-secondary-btn" aria-hidden="true" /></div>;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="mx-auto flex h-[calc(100vh-120px)] max-w-5xl overflow-hidden rounded-lg border border-border-subtle bg-bg-panel shadow-[var(--shadow-card)]">
      <section aria-label="Chats" className={`w-full flex-col border-r border-border-subtle sm:flex sm:w-80 ${activeId ? "hidden sm:flex" : "flex"}`}>
        <h1 className="flex items-center gap-2 border-b border-border-subtle p-3 text-xl font-bold"><MessengerIcon size={24} className="text-accent" /> Chats</h1>
        <div className="flex-1 overflow-y-auto p-1.5">
          {chats.length === 0 ? (
            <p className="p-3 text-sm text-text-secondary">No conversations yet. Message a friend from the contacts panel or a marketplace listing.</p>
          ) : chats.map((c) => (
            <button key={c.id} onClick={() => void openChat(c.id)} className={`flex w-full items-center gap-2.5 rounded-md p-2 text-left hover:bg-bg-hover ${c.id === activeId ? "bg-bg-active" : ""}`} aria-label={`Open chat with ${c.otherUserName}`}>
              <Avatar name={c.otherUserName} hue={c.otherAvatarHue} size="lg" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">{c.otherUserName}</span>
                <span className={`block truncate text-[13px] ${c.unreadCount > 0 ? "font-semibold text-text-primary" : "text-text-secondary"}`}>
                  {c.lastMessageText || "Say hello"} · {timeAgo(c.lastMessageAt)}
                </span>
              </span>
              {c.unreadCount > 0 ? <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold text-white">{c.unreadCount}</span> : null}
            </button>
          ))}
        </div>
      </section>

      <section aria-label="Conversation" className={`min-w-0 flex-1 flex-col ${activeId ? "flex" : "hidden sm:flex"}`}>
        {active ? (
          <>
            <div className="flex items-center gap-2.5 border-b border-border-subtle p-3">
              <button onClick={() => { setActiveId(null); activeRef.current = null; }} className="rounded-md px-2 py-1 text-sm font-semibold text-accent sm:hidden" aria-label="Back to chats">←</button>
              <Link href={`/profile/${active.otherUserId}`} className="flex items-center gap-2.5">
                <Avatar name={active.otherUserName} hue={active.otherAvatarHue} size="md" />
                <span className="font-semibold">{active.otherUserName}</span>
              </Link>
            </div>
            <div className="flex-1 overflow-y-auto p-3" aria-live="polite">
              {messages.length === 0 ? (
                <EmptyState icon={<MessengerIcon size={36} />} title={`Say hi to ${active.otherUserName.split(" ")[0]}`} message="Messages here are stored in this demo database and delivered instantly." />
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {messages.map((m) => {
                    const mine = me && m.senderId === me.id;
                    return (
                      <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[75%] rounded-2xl px-3.5 py-2 ${mine ? "bg-accent text-white" : "bg-bg-input"}`}>
                          <p className="whitespace-pre-wrap text-[15px] leading-snug">{m.text}</p>
                          <p className={`mt-0.5 text-[11px] ${mine ? "text-white/75" : "text-text-muted"}`}>{timeAgo(m.createdAt)}{mine ? " · Seen" : ""}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div ref={bottomRef} />
            </div>
            <div className="flex items-center gap-2 border-t border-border-subtle p-2.5">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") void send(); }}
                placeholder={`Message ${active.otherUserName.split(" ")[0]}…`}
                aria-label={`Message ${active.otherUserName}`}
                className="flex-1 rounded-full bg-bg-input px-4 py-2.5 text-[15px] focus:outline-none"
              />
              <button onClick={() => void send()} disabled={!draft.trim()} aria-label="Send message" className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-accent text-white hover:bg-accent-hover disabled:opacity-40">
                <SendIcon size={18} />
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-6">
            <EmptyState icon={<MessengerIcon size={40} />} title="Pick a conversation" message="Choose a chat on the left, or message a friend from Contacts." />
          </div>
        )}
      </section>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl"><div className="h-96 animate-pulse rounded-lg bg-bg-secondary-btn" aria-hidden="true" /></div>}>
      <MessagesInner />
    </Suspense>
  );
}
