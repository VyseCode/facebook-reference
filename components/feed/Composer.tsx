"use client";

import { useState } from "react";
import type { PostDTO } from "@/lib/domain/types";
import { Avatar } from "@/components/ui/Avatar";
import { Modal } from "@/components/ui/Modal";
import { GradientMedia } from "@/components/ui/GradientMedia";
import { useToast } from "@/components/ui/Toast";
import { apiPost } from "@/lib/api-client";
import { PhotoIcon, VideoIcon, GlobeIcon, LockIcon, UsersIcon, XIcon } from "@/components/icons";

const FEELINGS = ["", "happy", "grateful", "excited", "relaxed", "proud", "nostalgic", "motivated"];
const HUES = [210, 150, 280, 20, 340, 45, 180, 260];

export function Composer({
  currentUser,
  onCreated,
  groupId,
  groupName,
}: {
  currentUser: { id: string; name: string; avatarHue: number };
  onCreated?: (post: PostDTO) => void;
  groupId?: string;
  groupName?: string;
}) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [mediaKind, setMediaKind] = useState<"none" | "photo" | "video">("none");
  const [mediaHue, setMediaHue] = useState(210);
  const [mediaLabel, setMediaLabel] = useState("");
  const [audience, setAudience] = useState<"public" | "friends" | "private">("public");
  const [feeling, setFeeling] = useState("");
  const [busy, setBusy] = useState(false);

  async function publish() {
    if (!text.trim() && mediaKind === "none") return;
    setBusy(true);
    try {
      const path = groupId ? `/api/groups/${groupId}/posts` : "/api/posts";
      const payload = groupId
        ? { text: text.trim(), mediaKind, mediaHue, mediaLabel: mediaLabel.trim(), feeling }
        : { text: text.trim(), mediaKind, mediaHue, mediaLabel: mediaLabel.trim(), audience, feeling };
      const { data } = await apiPost<{ post: PostDTO }>(path, payload);
      onCreated?.(data.post);
      setText("");
      setMediaKind("none");
      setMediaLabel("");
      setFeeling("");
      setOpen(false);
      toast(groupId ? "Posted to group" : "Post published");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not publish post", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="rounded-lg border border-border-subtle bg-bg-panel p-3 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-2">
          <Avatar name={currentUser.name} hue={currentUser.avatarHue} size="md" />
          <button
            onClick={() => setOpen(true)}
            className="flex-1 rounded-full bg-bg-input px-4 py-2.5 text-left text-[15px] text-text-secondary hover:bg-border-subtle/60"
            aria-label="Create a post"
          >
            {groupId ? `Share something with ${groupName ?? "the group"}…` : `What's on your mind, ${currentUser.name.split(" ")[0]}?`}
          </button>
        </div>
        <div className="mt-2 flex border-t border-border-subtle pt-1.5">
          <button onClick={() => { setMediaKind("photo"); setOpen(true); }} className="flex flex-1 items-center justify-center gap-2 rounded-md py-1.5 text-sm font-semibold text-text-secondary hover:bg-bg-hover">
            <PhotoIcon size={22} className="text-success" /> Photo
          </button>
          <button onClick={() => { setMediaKind("video"); setOpen(true); }} className="flex flex-1 items-center justify-center gap-2 rounded-md py-1.5 text-sm font-semibold text-text-secondary hover:bg-bg-hover">
            <VideoIcon size={22} className="text-danger" /> Video
          </button>
          <button onClick={() => { setFeeling("happy"); setOpen(true); }} className="flex flex-1 items-center justify-center gap-2 rounded-md py-1.5 text-sm font-semibold text-text-secondary hover:bg-bg-hover">
            <span aria-hidden="true" className="text-lg">😊</span> Feeling
          </button>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={groupId ? "Create group post" : "Create post"}>
        <div className="flex items-center gap-2.5">
          <Avatar name={currentUser.name} hue={currentUser.avatarHue} size="md" />
          <div>
            <p className="text-[15px] font-semibold leading-tight">{currentUser.name}</p>
            {groupId ? (
              <p className="text-[13px] text-text-secondary">Posting to {groupName ?? "group"}</p>
            ) : (
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as typeof audience)}
                aria-label="Post audience"
                className="mt-0.5 rounded-md bg-bg-secondary-btn px-2 py-0.5 text-[13px] font-semibold"
              >
                <option value="public">Public</option>
                <option value="friends">Friends</option>
                <option value="private">Only me</option>
              </select>
            )}
          </div>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder={groupId ? "Write something for the group…" : "What's on your mind?"}
          aria-label="Post text"
          className="mt-3 w-full resize-none rounded-md bg-transparent text-lg focus:outline-none"
          autoFocus
        />

        {mediaKind !== "none" ? (
          <div className="relative mt-2">
            <GradientMedia hue={mediaHue} label={mediaLabel || undefined} kind={mediaKind} durationSec={mediaKind === "video" ? 95 : undefined} />
            <button onClick={() => setMediaKind("none")} aria-label="Remove media" className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70">
              <XIcon size={16} />
            </button>
            <input
              value={mediaLabel}
              onChange={(e) => setMediaLabel(e.target.value)}
              placeholder={mediaKind === "video" ? "Video caption (simulated)…" : "Photo caption (simulated)…"}
              aria-label="Media caption"
              className="mt-2 w-full rounded-md border border-border-subtle px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
            <div className="mt-2 flex items-center gap-1.5" role="group" aria-label="Media color">
              {HUES.map((h) => (
                <button
                  key={h}
                  onClick={() => setMediaHue(h)}
                  aria-label={`Media color ${h}`}
                  aria-pressed={mediaHue === h}
                  className={`h-7 w-7 rounded-full border-2 ${mediaHue === h ? "border-text-primary" : "border-transparent"}`}
                  style={{ background: `linear-gradient(135deg, hsl(${h} 70% 55%), hsl(${(h + 50) % 360} 70% 38%))` }}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-2 flex gap-2">
            <button onClick={() => setMediaKind("photo")} className="flex items-center gap-1.5 rounded-md bg-bg-hover px-3 py-1.5 text-sm font-semibold hover:bg-border-subtle">
              <PhotoIcon size={18} className="text-success" /> Add photo
            </button>
            <button onClick={() => setMediaKind("video")} className="flex items-center gap-1.5 rounded-md bg-bg-hover px-3 py-1.5 text-sm font-semibold hover:bg-border-subtle">
              <VideoIcon size={18} className="text-danger" /> Add video
            </button>
          </div>
        )}

        <div className="mt-3 flex items-center gap-2">
          <label htmlFor="feeling-select" className="text-sm font-semibold text-text-secondary">Feeling</label>
          <select id="feeling-select" value={feeling} onChange={(e) => setFeeling(e.target.value)} className="rounded-md border border-border-subtle px-2 py-1.5 text-sm">
            {FEELINGS.map((f) => (
              <option key={f || "none"} value={f}>{f ? `feeling ${f}` : "No feeling"}</option>
            ))}
          </select>
          <span className="ml-auto flex items-center gap-1 text-xs text-text-muted">
            {audience === "public" ? <GlobeIcon size={13} /> : audience === "friends" ? <UsersIcon size={13} /> : <LockIcon size={13} />}
            {groupId ? "Group members" : audience === "public" ? "Public" : audience === "friends" ? "Friends" : "Only me"}
          </span>
        </div>

        <button
          onClick={() => void publish()}
          disabled={busy || (!text.trim() && mediaKind === "none")}
          className="mt-4 w-full rounded-md bg-accent py-2.5 text-[15px] font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
        >
          {busy ? "Posting…" : "Post"}
        </button>
        <p className="mt-2 text-center text-xs text-text-muted">Media is simulated with gradient cards — no files are uploaded.</p>
      </Modal>
    </>
  );
}
