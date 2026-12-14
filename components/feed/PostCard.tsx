"use client";

import { useState } from "react";
import Link from "next/link";
import type { PostDTO } from "@/lib/domain/types";
import { Avatar } from "@/components/ui/Avatar";
import { GradientMedia } from "@/components/ui/GradientMedia";
import { Menu, MenuItem } from "@/components/ui/Menu";
import { useToast } from "@/components/ui/Toast";
import { apiPost, apiPatch, apiDelete } from "@/lib/api-client";
import { timeAgo, formatCount } from "@/lib/format";
import {
  DotsIcon, ThumbIcon, CommentIcon, ShareIcon, GlobeIcon, LockIcon, UsersIcon,
  HeartIcon, EyeOffIcon, SavedIcon, EditIcon, TrashIcon, InfoIcon, XIcon,
} from "@/components/icons";

const REACTIONS: { type: string; label: string; color: string; emoji: string }[] = [
  { type: "like", label: "Like", color: "#0866ff", emoji: "👍" },
  { type: "love", label: "Love", color: "#f33e58", emoji: "❤️" },
  { type: "haha", label: "Haha", color: "#f7b125", emoji: "😆" },
  { type: "wow", label: "Wow", color: "#f7b125", emoji: "😮" },
  { type: "sad", label: "Sad", color: "#f7b125", emoji: "😢" },
  { type: "angry", label: "Angry", color: "#e9710f", emoji: "😡" },
];

function AudienceIcon({ audience }: { audience: string }) {
  if (audience === "private") return <LockIcon size={13} />;
  if (audience === "friends") return <UsersIcon size={13} />;
  return <GlobeIcon size={13} />;
}

export function PostCard({
  post,
  currentUserId,
  onChanged,
  onHidden,
  showWhy = true,
}: {
  post: PostDTO;
  currentUserId: string;
  onChanged?: (post: PostDTO) => void;
  onHidden?: (id: string) => void;
  showWhy?: boolean;
}) {
  const toast = useToast();
  const [showComments, setShowComments] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(post.text);
  const [busy, setBusy] = useState(false);
  const isMine = post.authorId === currentUserId;
  const myReaction = REACTIONS.find((r) => r.type === post.myReaction);

  async function react(type: string) {
    try {
      const { data } = await apiPost<{ post: PostDTO }>(`/api/posts/${post.id}/react`, { type });
      onChanged?.(data.post);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not react", "error");
    }
  }

  async function saveEdit() {
    setBusy(true);
    try {
      const { data } = await apiPatch<{ post: PostDTO }>(`/api/posts/${post.id}`, { text: editText });
      onChanged?.(data.post);
      setEditing(false);
      toast("Post updated");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not update post", "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Delete this post? This cannot be undone.")) return;
    try {
      await apiDelete(`/api/posts/${post.id}`);
      onHidden?.(post.id);
      toast("Post deleted");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not delete post", "error");
    }
  }

  async function hide() {
    try {
      await apiPost(`/api/posts/${post.id}/hide`);
      onHidden?.(post.id);
      toast("Post hidden. You will see fewer posts like this.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not hide post", "error");
    }
  }

  async function toggleSave() {
    try {
      const { data } = await apiPost<{ saved: boolean }>(`/api/posts/${post.id}/save`);
      onChanged?.({ ...post, saved: data.saved });
      toast(data.saved ? "Saved to your collection" : "Removed from saved");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save post", "error");
    }
  }

  async function share() {
    try {
      const { data } = await apiPost<{ post: PostDTO }>(`/api/posts/${post.id}/share`, { text: "", audience: "public" });
      onChanged?.({ ...post, shareCount: post.shareCount + 1 });
      toast("Post shared to your timeline");
      void data;
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not share post", "error");
    }
  }

  const topReactions = REACTIONS.filter((r) => post.reactions[r.type as keyof typeof post.reactions] > 0)
    .sort((a, b) => post.reactions[b.type as keyof typeof post.reactions] - post.reactions[a.type as keyof typeof post.reactions])
    .slice(0, 3);

  return (
    <article className="rounded-lg border border-border-subtle bg-bg-panel shadow-[var(--shadow-card)]">
      <div className="flex items-start gap-2.5 px-3 pt-3">
        <Link href={`/profile/${post.authorId}`} aria-label={`${post.authorName}'s profile`}>
          <Avatar name={post.authorName} hue={post.authorAvatarHue} size="md" />
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/profile/${post.authorId}`} className="text-[15px] font-semibold leading-tight hover:underline">
            {post.authorName}
          </Link>
          {post.groupId ? (
            <p className="text-[13px] leading-tight text-text-secondary">
              <Link href={`/groups/${post.groupId}`} className="hover:underline">{post.groupName ?? "Group"}</Link>
            </p>
          ) : null}
          <p className="flex items-center gap-1 text-[13px] leading-tight text-text-secondary">
            <Link href={`/posts/${post.id}`} className="hover:underline">{timeAgo(post.createdAt)}</Link>
            <span aria-hidden="true">·</span>
            <AudienceIcon audience={post.audience} />
            {post.feeling ? <span>· feeling {post.feeling}</span> : null}
          </p>
        </div>
        <Menu
          trigger={
            <button aria-label="Post options" aria-haspopup="menu" className="inline-flex h-9 w-9 items-center justify-center rounded-full text-text-secondary hover:bg-bg-hover">
              <DotsIcon size={20} />
            </button>
          }
        >
          {(close) => (
            <>
              <MenuItem icon={<SavedIcon size={18} />} onClick={() => { toggleSave(); close(); }}>{post.saved ? "Unsave post" : "Save post"}</MenuItem>
              <MenuItem icon={<EyeOffIcon size={18} />} onClick={() => { hide(); close(); }}>Hide post</MenuItem>
              {isMine ? (
                <>
                  <MenuItem icon={<EditIcon size={18} />} onClick={() => { setEditing(true); close(); }}>Edit post</MenuItem>
                  <MenuItem icon={<TrashIcon size={18} />} danger onClick={() => { remove(); close(); }}>Delete post</MenuItem>
                </>
              ) : null}
            </>
          )}
        </Menu>
      </div>

      {showWhy && post.whyReasons.length > 0 ? (
        <p className="flex items-center gap-1 px-3 pt-1 text-xs text-text-muted">
          <InfoIcon size={12} /> Why this post? {post.whyReasons.join(" · ")}
        </p>
      ) : null}

      <div className="px-3 pb-2 pt-1.5">
        {editing ? (
          <div className="flex flex-col gap-2">
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              rows={3}
              className="w-full rounded-md border border-border-subtle bg-bg-input px-3 py-2 text-[15px] focus:border-accent focus:outline-none"
              aria-label="Edit post text"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditing(false)} className="rounded-md bg-bg-secondary-btn px-3 py-1.5 text-sm font-semibold hover:bg-border-subtle">Cancel</button>
              <button onClick={saveEdit} disabled={busy || !editText.trim()} className="rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50">
                {busy ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        ) : post.text ? (
          <p className="whitespace-pre-wrap text-[15px] leading-snug">{post.text}</p>
        ) : null}
      </div>

      {post.mediaKind !== "none" ? (
        <div className="px-0">
          <GradientMedia hue={post.mediaHue} label={post.mediaLabel} kind={post.mediaKind} durationSec={post.durationSec} tall={post.mediaKind === "video"} className="rounded-none" />
        </div>
      ) : null}

      {post.sharedFrom ? (
        <div className="mx-3 my-2 rounded-md border border-border-subtle p-2.5">
          <p className="text-sm font-semibold">{post.sharedFrom.authorName}</p>
          {post.sharedFrom.text ? <p className="mt-0.5 whitespace-pre-wrap text-sm text-text-secondary">{post.sharedFrom.text}</p> : null}
          {post.sharedFrom.mediaKind !== "none" ? (
            <div className="mt-2"><GradientMedia hue={post.sharedFrom.mediaHue} label={post.sharedFrom.mediaLabel} kind={post.sharedFrom.mediaKind} durationSec={post.sharedFrom.durationSec} /></div>
          ) : null}
          <Link href={`/posts/${post.sharedFrom.id}`} className="mt-1 inline-block text-[13px] text-accent hover:underline">View original post</Link>
        </div>
      ) : null}

      <div className="flex items-center justify-between px-3 py-2 text-[13px] text-text-secondary">
        <button
          className="flex items-center gap-1.5 hover:underline"
          onClick={() => setShowReactions((s) => !s)}
          aria-label={`View reactions, ${post.totalReactions} total`}
        >
          {topReactions.map((r) => (
            <span key={r.type} className="flex h-[18px] w-[18px] items-center justify-center rounded-full text-[11px]" style={{ background: r.color }} aria-hidden="true">
              {r.emoji}
            </span>
          ))}
          {post.totalReactions > 0 ? <span>{formatCount(post.totalReactions)}</span> : <span>No reactions yet</span>}
        </button>
        <span className="flex gap-3">
          <button className="hover:underline" onClick={() => setShowComments(true)}>{post.commentCount} comments</button>
          <span>{post.shareCount} shares</span>
        </span>
      </div>

      {showReactions ? <ReactionList postId={post.id} onClose={() => setShowReactions(false)} /> : null}

      <div className="mx-3 flex items-center border-t border-border-subtle py-1">
        <div className="group relative flex-1">
          <div className="absolute -top-11 left-0 z-30 hidden gap-1 rounded-full border border-border-subtle bg-bg-panel p-1 shadow-[var(--shadow-menu)] group-hover:flex" role="group" aria-label="Choose a reaction">
            {REACTIONS.map((r) => (
              <button
                key={r.type}
                onClick={() => react(r.type)}
                title={r.label}
                aria-label={`React with ${r.label}`}
                className="flex h-9 w-9 items-center justify-center rounded-full text-xl transition-transform hover:scale-125"
                style={{ color: r.color }}
              >
                <span aria-hidden="true">{r.emoji}</span>
              </button>
            ))}
          </div>
          <button
            onClick={() => react(post.myReaction ?? "like")}
            className="flex w-full items-center justify-center gap-2 rounded-md py-1.5 text-sm font-semibold hover:bg-bg-hover"
            style={{ color: myReaction ? myReaction.color : undefined }}
            aria-label={myReaction ? `You reacted ${myReaction.label}. Click to change` : "Like this post"}
          >
            {myReaction ? <span aria-hidden="true" className="text-base">{myReaction.emoji}</span> : <ThumbIcon size={18} />}
            {myReaction ? myReaction.label : "Like"}
          </button>
        </div>
        <button onClick={() => setShowComments((s) => !s)} className="flex flex-1 items-center justify-center gap-2 rounded-md py-1.5 text-sm font-semibold text-text-secondary hover:bg-bg-hover" aria-expanded={showComments}>
          <CommentIcon size={18} /> Comment
        </button>
        <button onClick={share} className="flex flex-1 items-center justify-center gap-2 rounded-md py-1.5 text-sm font-semibold text-text-secondary hover:bg-bg-hover" aria-label="Share this post">
          <ShareIcon size={18} /> Share
        </button>
      </div>

      {showComments ? <CommentSection postId={post.id} currentUserId={currentUserId} onCountChange={(n) => onChanged?.({ ...post, commentCount: n })} /> : null}
    </article>
  );
}

function ReactionList({ postId, onClose }: { postId: string; onClose: () => void }) {
  const [items, setItems] = useState<{ userId: string; name: string; avatarHue: number; type: string }[] | null>(null);
  const [error, setError] = useState("");
  useState(() => {
    fetch(`/api/posts/${postId}/reactions`, { credentials: "same-origin" })
      .then(async (r) => {
        const b = await r.json();
        if (!r.ok) throw new Error(b?.error?.message ?? "Failed to load");
        setItems(b.data);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  });
  return (
    <div className="mx-3 mb-2 rounded-md bg-bg-hover p-2.5">
      <div className="mb-1.5 flex items-center justify-between">
        <p className="text-sm font-semibold">Reactions</p>
        <button onClick={onClose} aria-label="Close reactions" className="rounded-full p-1 hover:bg-bg-secondary-btn"><XIcon size={14} /></button>
      </div>
      {error ? <p className="text-sm text-danger">{error}</p> : items === null ? <p className="text-sm text-text-secondary">Loading…</p> : items.length === 0 ? (
        <p className="text-sm text-text-secondary">No reactions yet.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {items.map((r) => (
            <li key={r.userId} className="flex items-center gap-2 text-sm">
              <Avatar name={r.name} hue={r.avatarHue} size="sm" />
              <Link href={`/profile/${r.userId}`} className="font-medium hover:underline">{r.name}</Link>
              <span className="text-text-secondary">· {REACTIONS.find((x) => x.type === r.type)?.label ?? r.type}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type CommentItem = { id: string; authorId: string; authorName: string; authorAvatarHue: number; text: string; parentId: string | null; createdAt: string };

function CommentSection({ postId, currentUserId, onCountChange }: { postId: string; currentUserId: string; onCountChange: (n: number) => void }) {
  const toast = useToast();
  const [comments, setComments] = useState<CommentItem[] | null>(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [sending, setSending] = useState(false);

  async function load() {
    try {
      const { data } = await apiFetchComments(postId);
      setComments(data);
      onCountChange(data.length);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load comments");
    }
  }

  useState(() => { void load(); });

  async function submit() {
    if (!draft.trim() || sending) return;
    setSending(true);
    try {
      const { data } = await apiPost<{ comment: CommentItem }>(`/api/posts/${postId}/comments`, { text: draft.trim() });
      setComments((c) => [...(c ?? []), data.comment]);
      onCountChange((comments?.length ?? 0) + 1);
      setDraft("");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not comment", "error");
    } finally {
      setSending(false);
    }
  }

  async function submitReply(parentId: string) {
    if (!replyDraft.trim()) return;
    try {
      const { data } = await apiPost<{ comment: CommentItem }>(`/api/posts/${postId}/comments`, { text: replyDraft.trim(), parentId });
      setComments((c) => [...(c ?? []), data.comment]);
      onCountChange((comments?.length ?? 0) + 1);
      setReplyDraft("");
      setReplyTo(null);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not reply", "error");
    }
  }

  if (error) return <p className="px-3 pb-3 text-sm text-danger" role="alert">{error}</p>;
  if (comments === null) return <p className="px-3 pb-3 text-sm text-text-secondary">Loading comments…</p>;

  const roots = comments.filter((c) => !c.parentId);
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id);

  return (
    <div className="border-t border-border-subtle px-3 py-2.5">
      <ul className="flex flex-col gap-3">
        {roots.map((c) => (
          <li key={c.id}>
            <div className="flex gap-2">
              <Link href={`/profile/${c.authorId}`}><Avatar name={c.authorName} hue={c.authorAvatarHue} size="sm" /></Link>
              <div>
                <div className="rounded-2xl bg-bg-input px-3 py-1.5">
                  <Link href={`/profile/${c.authorId}`} className="text-[13px] font-semibold hover:underline">{c.authorName}</Link>
                  <p className="text-[15px] leading-snug">{c.text}</p>
                </div>
                <p className="mt-0.5 flex gap-3 px-2 text-xs font-semibold text-text-secondary">
                  <span>{timeAgo(c.createdAt)}</span>
                  <button className="hover:underline" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Reply</button>
                </p>
                {replyTo === c.id ? (
                  <div className="mt-1.5 flex gap-2">
                    <input
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") void submitReply(c.id); }}
                      placeholder={`Reply to ${c.authorName}…`}
                      aria-label={`Reply to ${c.authorName}`}
                      className="flex-1 rounded-full bg-bg-input px-3 py-1.5 text-sm focus:outline-none"
                    />
                    <button onClick={() => void submitReply(c.id)} className="rounded-full bg-accent px-3 text-sm font-semibold text-white hover:bg-accent-hover">Reply</button>
                  </div>
                ) : null}
              </div>
            </div>
            {repliesOf(c.id).length > 0 ? (
              <ul className="ml-10 mt-2 flex flex-col gap-2 border-l-2 border-border-subtle pl-3">
                {repliesOf(c.id).map((r) => (
                  <li key={r.id} className="flex gap-2">
                    <Link href={`/profile/${r.authorId}`}><Avatar name={r.authorName} hue={r.authorAvatarHue} size="sm" /></Link>
                    <div className="rounded-2xl bg-bg-input px-3 py-1.5">
                      <Link href={`/profile/${r.authorId}`} className="text-[13px] font-semibold hover:underline">{r.authorName}</Link>
                      <p className="text-[15px] leading-snug">{r.text}</p>
                      <p className="text-xs text-text-secondary">{timeAgo(r.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
      {comments.length === 0 ? <p className="pb-2 text-sm text-text-secondary">No comments yet. Be the first to comment.</p> : null}
      <div className="mt-2.5 flex items-center gap-2">
        <Avatar name="You" size="sm" />
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") void submit(); }}
          placeholder="Write a comment…"
          aria-label="Write a comment"
          className="flex-1 rounded-full bg-bg-input px-3 py-2 text-[15px] focus:outline-none"
        />
        <button onClick={() => void submit()} disabled={!draft.trim() || sending} className="rounded-full bg-accent px-3 py-1.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50">
          Post
        </button>
      </div>
      <span className="hidden">{currentUserId}</span>
    </div>
  );
}

async function apiFetchComments(postId: string): Promise<{ data: CommentItem[] }> {
  const res = await fetch(`/api/posts/${postId}/comments`, { credentials: "same-origin" });
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error?.message ?? "Failed to load comments");
  return { data: body.data };
}
