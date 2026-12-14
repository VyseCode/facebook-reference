"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { PublicUser } from "@/lib/domain/types";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Input";
import { ErrorState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { SettingsIcon, LogoutIcon } from "@/components/icons";

type Settings = {
  notifyLikes: boolean; notifyComments: boolean; notifyFriendRequests: boolean;
  notifyMessages: boolean; notifyBirthdays: boolean; defaultAudience: string; showOnlineStatus: boolean;
};

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <div>
        <p className="text-[15px] font-medium">{label}</p>
        <p className="text-[13px] text-text-secondary">{hint}</p>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? "bg-accent" : "bg-border-subtle"}`}
      >
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const toast = useToast();
  const [me, setMe] = useState<PublicUser | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [work, setWork] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [meRes, sRes] = await Promise.all([
        apiGet<{ user: PublicUser | null }>("/api/auth/me"),
        apiGet<Settings>("/api/settings"),
      ]);
      setMe(meRes.data.user);
      setSettings(sRes.data);
      if (meRes.data.user) {
        setName(meRes.data.user.name);
        setCity(meRes.data.user.city);
        setWork(meRes.data.user.work);
      }
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load settings");
    }
  }, []);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void load(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [load]);

  async function saveSettings(patch: Partial<Settings>) {
    if (!settings) return;
    const next = { ...settings, ...patch };
    setSettings(next);
    try {
      await apiPatch("/api/settings", patch);
    } catch (e) {
      setSettings(settings);
      toast(e instanceof Error ? e.message : "Could not save setting", "error");
    }
  }

  async function saveProfile() {
    setSaving(true);
    try {
      await apiPatch("/api/users/me", { name: name.trim(), city: city.trim(), work: work.trim() });
      toast("Profile saved");
      void load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save profile", "error");
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    await apiPost("/api/auth/logout").catch(() => {});
    router.push("/login");
    router.refresh();
  }

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!settings || !me) return <div className="mx-auto max-w-2xl"><div className="h-64 animate-pulse rounded-lg bg-bg-secondary-btn" aria-hidden="true" /></div>;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 pb-16 md:pb-4">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><SettingsIcon size={26} className="text-text-secondary" /> Settings</h1>

      <section className="rounded-lg border border-border-subtle bg-bg-panel p-4 shadow-[var(--shadow-card)]" aria-label="Profile settings">
        <h2 className="mb-3 text-[17px] font-bold">Profile</h2>
        <div className="flex flex-col gap-3">
          <Field label="Name" htmlFor="set-name"><Input id="set-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="City" htmlFor="set-city"><Input id="set-city" value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} /></Field>
            <Field label="Work" htmlFor="set-work"><Input id="set-work" value={work} onChange={(e) => setWork(e.target.value)} maxLength={120} /></Field>
          </div>
          <p className="text-sm text-text-secondary">Email: <span className="font-medium text-text-primary">{me.email}</span> (cannot be changed)</p>
          <Button onClick={() => void saveProfile()} loading={saving} disabled={!name.trim()} className="self-start">Save profile</Button>
        </div>
      </section>

      <section className="rounded-lg border border-border-subtle bg-bg-panel p-4 shadow-[var(--shadow-card)]" aria-label="Notification settings">
        <h2 className="mb-1 text-[17px] font-bold">Notifications</h2>
        <Toggle label="Likes and reactions" hint="When someone reacts to your posts." checked={settings.notifyLikes} onChange={(v) => void saveSettings({ notifyLikes: v })} />
        <Toggle label="Comments" hint="When someone comments on your posts." checked={settings.notifyComments} onChange={(v) => void saveSettings({ notifyComments: v })} />
        <Toggle label="Friend requests" hint="New requests and acceptances." checked={settings.notifyFriendRequests} onChange={(v) => void saveSettings({ notifyFriendRequests: v })} />
        <Toggle label="Messages" hint="New chat messages." checked={settings.notifyMessages} onChange={(v) => void saveSettings({ notifyMessages: v })} />
        <Toggle label="Birthdays" hint="Reminders for friends' birthdays." checked={settings.notifyBirthdays} onChange={(v) => void saveSettings({ notifyBirthdays: v })} />
      </section>

      <section className="rounded-lg border border-border-subtle bg-bg-panel p-4 shadow-[var(--shadow-card)]" aria-label="Privacy settings">
        <h2 className="mb-3 text-[17px] font-bold">Privacy</h2>
        <Field label="Default post audience" htmlFor="set-audience" hint="Used when you create a new post.">
          <Select id="set-audience" value={settings.defaultAudience} onChange={(e) => void saveSettings({ defaultAudience: e.target.value })}>
            <option value="public">Public</option>
            <option value="friends">Friends</option>
            <option value="private">Only me</option>
          </Select>
        </Field>
        <Toggle label="Show online status" hint="Let friends see when you are active in Contacts." checked={settings.showOnlineStatus} onChange={(v) => void saveSettings({ showOnlineStatus: v })} />
      </section>

      <section className="rounded-lg border border-border-subtle bg-bg-panel p-4 shadow-[var(--shadow-card)]" aria-label="Session">
        <h2 className="mb-2 text-[17px] font-bold">Session</h2>
        <p className="mb-3 text-sm text-text-secondary">You are signed in as {me.name}. Logging out clears your session cookie on this device.</p>
        <Button variant="danger" onClick={() => void logout()}><LogoutIcon size={16} /> Log out</Button>
      </section>
    </div>
  );
}
