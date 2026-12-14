"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { GroupDTO } from "@/lib/domain/types";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Textarea, Select } from "@/components/ui/Input";
import { EmptyState, ErrorState, CardSkeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { apiGet, apiPost } from "@/lib/api-client";
import { GroupsIcon, PlusIcon, LockIcon, GlobeIcon } from "@/components/icons";

export default function GroupsPage() {
  const toast = useToast();
  const [groups, setGroups] = useState<GroupDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState("");
  const [privacy, setPrivacy] = useState<"public" | "private">("public");
  const [busy, setBusy] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await apiGet<GroupDTO[]>("/api/groups");
      setGroups(data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load groups");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void load(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [load]);

  async function create() {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const { data } = await apiPost<{ group: GroupDTO }>("/api/groups", { name: name.trim(), description: description.trim(), rules: rules.trim(), privacy });
      setGroups((g) => [data.group, ...g]);
      setCreateOpen(false);
      setName(""); setDescription(""); setRules("");
      toast("Group created");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not create group", "error");
    } finally {
      setBusy(false);
    }
  }

  async function join(id: string) {
    setJoiningId(id);
    try {
      const { data } = await apiPost<{ group: GroupDTO }>(`/api/groups/${id}/join`);
      setGroups((g) => g.map((x) => (x.id === id ? data.group : x)));
      toast("Joined group");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not join group", "error");
    } finally {
      setJoiningId(null);
    }
  }

  if (loading) return <div className="mx-auto flex max-w-4xl flex-col gap-3"><CardSkeleton /><CardSkeleton /><CardSkeleton /></div>;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  const mine = groups.filter((g) => g.myRole);
  const discover = groups.filter((g) => !g.myRole);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 pb-16 md:pb-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Groups</h1>
        <Button onClick={() => setCreateOpen(true)}><PlusIcon size={16} /> Create group</Button>
      </div>

      {groups.length === 0 ? (
        <EmptyState icon={<GroupsIcon size={40} />} title="No groups yet" message="Create the first group or check back later — groups you join will appear here." action={<Button onClick={() => setCreateOpen(true)}>Create a group</Button>} />
      ) : (
        <>
          {mine.length > 0 ? (
            <section aria-label="Your groups">
              <h2 className="mb-3 text-xl font-bold">Groups you manage or joined</h2>
              <GroupGrid groups={mine} joiningId={joiningId} onJoin={join} />
            </section>
          ) : null}
          {discover.length > 0 ? (
            <section aria-label="Suggested groups">
              <h2 className="mb-3 text-xl font-bold">Suggested for you</h2>
              <GroupGrid groups={discover} joiningId={joiningId} onJoin={join} />
            </section>
          ) : null}
        </>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create group">
        <div className="flex flex-col gap-3">
          <Field label="Group name" htmlFor="group-name">
            <Input id="group-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Weekend Hikers" maxLength={120} />
          </Field>
          <Field label="Description" htmlFor="group-desc">
            <Textarea id="group-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="What is this group about?" maxLength={1000} />
          </Field>
          <Field label="Group rules" htmlFor="group-rules" hint="Shown to members at the top of the group.">
            <Textarea id="group-rules" value={rules} onChange={(e) => setRules(e.target.value)} rows={3} placeholder="Be kind, no spam…" maxLength={2000} />
          </Field>
          <Field label="Privacy" htmlFor="group-privacy">
            <Select id="group-privacy" value={privacy} onChange={(e) => setPrivacy(e.target.value as "public" | "private")}>
              <option value="public">Public — anyone can see posts</option>
              <option value="private">Private — members only</option>
            </Select>
          </Field>
          <Button onClick={() => void create()} loading={busy} disabled={!name.trim()} className="w-full">Create group</Button>
        </div>
      </Modal>
    </div>
  );
}

function GroupGrid({ groups, joiningId, onJoin }: { groups: GroupDTO[]; joiningId: string | null; onJoin: (id: string) => void }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {groups.map((g) => (
        <div key={g.id} className="overflow-hidden rounded-lg border border-border-subtle bg-bg-panel shadow-[var(--shadow-card)]">
          <Link href={`/groups/${g.id}`} className="block">
            <span className="flex h-28 items-center justify-center text-3xl font-bold text-white" style={{ background: `linear-gradient(135deg, hsl(${g.hue} 65% 55%), hsl(${(g.hue + 50) % 360} 65% 40%))` }} aria-hidden="true">
              {g.name.slice(0, 1)}
            </span>
          </Link>
          <div className="p-3">
            <Link href={`/groups/${g.id}`} className="font-semibold hover:underline">{g.name}</Link>
            <p className="flex items-center gap-1 text-[13px] text-text-secondary">
              {g.privacy === "private" ? <LockIcon size={12} /> : <GlobeIcon size={12} />}
              {g.privacy} group · {g.memberCount} members · {g.postCount} posts
            </p>
            {g.description ? <p className="mt-1 line-clamp-2 text-sm text-text-secondary">{g.description}</p> : null}
            <div className="mt-2.5">
              {g.myRole ? (
                <Link href={`/groups/${g.id}`} className="inline-block rounded-md bg-bg-secondary-btn px-3 py-1.5 text-sm font-semibold hover:bg-border-subtle">View group</Link>
              ) : (
                <Button size="sm" loading={joiningId === g.id} onClick={() => onJoin(g.id)}>Join group</Button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
