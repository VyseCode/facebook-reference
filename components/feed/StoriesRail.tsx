"use client";

import { useCallback, useEffect, useState } from "react";
import type { StoryDTO } from "@/lib/domain/types";
import { Avatar } from "@/components/ui/Avatar";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { apiGet, apiPost } from "@/lib/api-client";
import { PlusIcon, XIcon, ChevronRightIcon } from "@/components/icons";

export function StoriesRail({ currentUser }: { currentUser: { id: string; name: string; avatarHue: number } }) {
  const toast = useToast();
  const [stories, setStories] = useState<StoryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewer, setViewer] = useState<StoryDTO | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [hue, setHue] = useState(210);

  const load = useCallback(async () => {
    try {
      const { data } = await apiGet<StoryDTO[]>("/api/stories");
      setStories(data);
    } catch {
      setStories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void load(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [load]);

  async function openStory(s: StoryDTO) {
    setViewer(s);
    if (!s.seen && !s.mine) {
      try {
        await apiPost(`/api/stories/${s.id}/seen`);
        setStories((prev) => prev.map((x) => (x.id === s.id ? { ...x, seen: true } : x)));
      } catch { /* seen marking is best-effort */ }
    }
  }

  async function create() {
    try {
      const { data } = await apiPost<{ story: StoryDTO }>("/api/stories", { text: draft.trim(), hue });
      setStories((prev) => [data.story, ...prev]);
      setDraft("");
      setCreateOpen(false);
      toast("Story created (simulated, expires in 24h)");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not create story", "error");
    }
  }

  const mine = stories.filter((s) => s.mine);
  const others = stories.filter((s) => !s.mine);

  return (
    <section aria-label="Stories" className="flex gap-2 overflow-x-auto pb-1">
      <button
        onClick={() => setCreateOpen(true)}
        className="group relative h-48 w-28 shrink-0 overflow-hidden rounded-lg border border-border-subtle bg-bg-panel shadow-[var(--shadow-card)]"
        aria-label="Create story"
      >
        <span className="flex h-36 items-center justify-center" style={{ background: `linear-gradient(160deg, hsl(${currentUser.avatarHue} 65% 60%), hsl(${(currentUser.avatarHue + 60) % 360} 65% 40%))` }}>
          <Avatar name={currentUser.name} hue={currentUser.avatarHue} size="lg" className="ring-4 ring-white/60" />
        </span>
        <span className="absolute bottom-7 left-1/2 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full border-4 border-white bg-accent text-white">
          <PlusIcon size={20} />
        </span>
        <span className="absolute bottom-1.5 left-0 right-0 text-center text-[13px] font-semibold">Create story</span>
      </button>

      {loading
        ? [0, 1, 2].map((i) => <div key={i} className="h-48 w-28 shrink-0 animate-pulse rounded-lg bg-bg-secondary-btn" aria-hidden="true" />)
        : [...mine, ...others].map((s) => (
            <button
              key={s.id}
              onClick={() => void openStory(s)}
              className="relative h-48 w-28 shrink-0 overflow-hidden rounded-lg border border-border-subtle text-left shadow-[var(--shadow-card)]"
              style={{ background: `linear-gradient(160deg, hsl(${s.hue} 70% 55%), hsl(${(s.hue + 70) % 360} 70% 35%))` }}
              aria-label={`View ${s.authorName}'s story${s.seen ? " (seen)" : ""}`}
            >
              <span className="absolute left-2 top-2">
                <Avatar name={s.authorName} hue={s.authorAvatarHue} size="sm" className={s.seen ? "ring-2 ring-text-muted" : "ring-2 ring-accent"} />
              </span>
              <span className="absolute bottom-2 left-2 right-2 text-[13px] font-semibold leading-tight text-white drop-shadow">{s.authorName}</span>
              {s.text ? <span className="absolute inset-x-2 top-12 line-clamp-3 text-center text-sm font-medium text-white/95">{s.text}</span> : null}
            </button>
          ))}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create story">
        <div className="flex flex-col gap-3">
          <div className="flex h-56 items-center justify-center rounded-lg p-4 text-center" style={{ background: `linear-gradient(160deg, hsl(${hue} 70% 55%), hsl(${(hue + 70) % 360} 70% 35%))` }}>
            <p className="max-w-[220px] text-lg font-semibold text-white drop-shadow">{draft || "Your story text appears here"}</p>
          </div>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={200} placeholder="Add a caption…" aria-label="Story caption" className="rounded-md border border-border-subtle px-3 py-2 text-[15px] focus:border-accent focus:outline-none" />
          <div className="flex items-center gap-1.5" role="group" aria-label="Story color">
            {[210, 150, 280, 20, 340, 45, 180, 260].map((h) => (
              <button key={h} onClick={() => setHue(h)} aria-label={`Story color ${h}`} aria-pressed={hue === h} className={`h-8 w-8 rounded-full border-2 ${hue === h ? "border-text-primary" : "border-transparent"}`} style={{ background: `linear-gradient(135deg, hsl(${h} 70% 55%), hsl(${(h + 50) % 360} 70% 38%))` }} />
            ))}
          </div>
          <button onClick={() => void create()} className="rounded-md bg-accent py-2.5 font-semibold text-white hover:bg-accent-hover">Share story</button>
          <p className="text-center text-xs text-text-muted">Simulated story — expires in 24 hours, no real media uploaded.</p>
        </div>
      </Modal>

      <Modal open={!!viewer} onClose={() => setViewer(null)} title={viewer ? `${viewer.authorName}'s story` : "Story"}>
        {viewer ? (
          <div className="relative flex h-96 items-center justify-center rounded-lg p-6 text-center" style={{ background: `linear-gradient(160deg, hsl(${viewer.hue} 70% 55%), hsl(${(viewer.hue + 70) % 360} 70% 35%))` }}>
            <button onClick={() => setViewer(null)} aria-label="Close story viewer" className="absolute right-2 top-2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60">
              <XIcon size={18} />
            </button>
            <div className="flex flex-col items-center gap-3">
              <Avatar name={viewer.authorName} hue={viewer.authorAvatarHue} size="lg" />
              <p className="text-xl font-semibold text-white drop-shadow">{viewer.text || "…"}</p>
              <p className="text-sm text-white/85">{viewer.mine ? "Your story" : viewer.seen ? "Seen" : "New"} · simulated</p>
            </div>
            <button
              aria-label="Next story"
              className="absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60"
              onClick={() => {
                const idx = stories.findIndex((s) => s.id === viewer.id);
                const next = stories[idx + 1];
                if (next) void openStory(next);
                else setViewer(null);
              }}
            >
              <ChevronRightIcon size={18} />
            </button>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
