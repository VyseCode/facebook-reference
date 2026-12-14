"use client";

import { useCallback, useEffect, useState } from "react";
import type { EventDTO, PublicUser } from "@/lib/domain/types";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, CardSkeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { apiGet, apiPost } from "@/lib/api-client";
import { EventsIcon, PinIcon, UsersIcon } from "@/components/icons";

type Attendee = { user: PublicUser | null; status: string };

export default function EventsPage() {
  const toast = useToast();
  const [events, setEvents] = useState<EventDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<EventDTO | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);

  const load = useCallback(async () => {
    try {
      const { data } = await apiGet<EventDTO[]>("/api/events");
      setEvents(data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load events");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void load(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [load]);

  async function rsvp(ev: EventDTO, status: "going" | "interested") {
    try {
      const { data } = await apiPost<{ myRsvp: "going" | "interested" | null }>(`/api/events/${ev.id}/rsvp`, { status });
      setEvents((prev) => prev.map((x) => {
        if (x.id !== ev.id) return x;
        let going = x.goingCount;
        let interested = x.interestedCount;
        if (x.myRsvp === "going") going -= 1;
        if (x.myRsvp === "interested") interested -= 1;
        if (data.myRsvp === "going") going += 1;
        if (data.myRsvp === "interested") interested += 1;
        return { ...x, myRsvp: data.myRsvp, goingCount: Math.max(going, 0), interestedCount: Math.max(interested, 0) };
      }));
      toast(data.myRsvp ? `Marked as ${data.myRsvp}` : "RSVP removed");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not RSVP", "error");
    }
  }

  async function openEvent(ev: EventDTO) {
    setSelected(ev);
    setAttendees([]);
    try {
      const { data } = await apiGet<Attendee[]>(`/api/events/${ev.id}/attendees`);
      setAttendees(data);
    } catch { setAttendees([]); }
  }

  if (loading) return <div className="mx-auto flex max-w-3xl flex-col gap-3"><CardSkeleton /><CardSkeleton /><CardSkeleton /></div>;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 pb-16 md:pb-4">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><EventsIcon size={28} className="text-danger" /> Events</h1>
      {events.length === 0 ? (
        <EmptyState icon={<EventsIcon size={40} />} title="No upcoming events" message="Community events near you will appear here." />
      ) : (
        <div className="flex flex-col gap-3">
          {events.map((ev) => {
            const d = new Date(ev.startsAt);
            return (
              <article key={ev.id} className="flex gap-3 rounded-lg border border-border-subtle bg-bg-panel p-3 shadow-[var(--shadow-card)]">
                <button onClick={() => void openEvent(ev)} className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-lg text-white" style={{ background: `linear-gradient(150deg, hsl(${ev.hue} 65% 52%), hsl(${(ev.hue + 50) % 360} 65% 40%))` }} aria-label={`View details for ${ev.title}`}>
                  <span className="text-[11px] font-bold uppercase">{d.toLocaleDateString(undefined, { month: "short" })}</span>
                  <span className="text-2xl font-bold leading-none">{d.getDate()}</span>
                  <span className="text-[11px]">{d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</span>
                </button>
                <div className="min-w-0 flex-1">
                  <button onClick={() => void openEvent(ev)} className="text-left text-[17px] font-semibold hover:underline">{ev.title}</button>
                  <p className="flex items-center gap-1 text-sm text-text-secondary"><PinIcon size={13} /> {ev.location || "Location TBA"}</p>
                  <p className="flex items-center gap-1 text-sm text-text-secondary"><UsersIcon size={13} /> {ev.goingCount} going · {ev.interestedCount} interested · Hosted by {ev.hostName}</p>
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" variant={ev.myRsvp === "going" ? "primary" : "secondary"} onClick={() => void rsvp(ev, "going")}>{ev.myRsvp === "going" ? "Going ✓" : "Going"}</Button>
                    <Button size="sm" variant={ev.myRsvp === "interested" ? "primary" : "secondary"} onClick={() => void rsvp(ev, "interested")}>{ev.myRsvp === "interested" ? "Interested ✓" : "Interested"}</Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.title ?? "Event"} wide>
        {selected ? (
          <div className="flex flex-col gap-3">
            <div className="flex h-36 items-center justify-center rounded-lg text-4xl font-bold text-white" style={{ background: `linear-gradient(135deg, hsl(${selected.hue} 65% 52%), hsl(${(selected.hue + 50) % 360} 65% 40%))` }} aria-hidden="true">
              {selected.title.slice(0, 1)}
            </div>
            <p className="text-sm text-text-secondary">
              {new Date(selected.startsAt).toLocaleString(undefined, { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" })} · {selected.location || "Location TBA"}
            </p>
            {selected.description ? <p className="whitespace-pre-wrap text-[15px]">{selected.description}</p> : null}
            <p className="text-sm text-text-secondary">Hosted by {selected.hostName} · {selected.goingCount} going · {selected.interestedCount} interested</p>
            <div className="flex gap-2">
              <Button variant={selected.myRsvp === "going" ? "primary" : "secondary"} onClick={() => void rsvp(selected, "going")}>Going</Button>
              <Button variant={selected.myRsvp === "interested" ? "primary" : "secondary"} onClick={() => void rsvp(selected, "interested")}>Interested</Button>
            </div>
            <div>
              <h3 className="mb-1.5 font-semibold">Who&apos;s coming</h3>
              {attendees.length === 0 ? (
                <p className="text-sm text-text-secondary">No RSVPs yet — be the first.</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {attendees.map((a, i) => a.user ? (
                    <li key={`${a.user.id}-${i}`} className="flex items-center gap-2 text-sm">
                      <span className="font-medium">{a.user.name}</span>
                      <span className="capitalize text-text-secondary">· {a.status}</span>
                    </li>
                  ) : null)}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
