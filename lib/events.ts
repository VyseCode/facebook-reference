export type DomainEvent = {
  type: string;
  entity: string;
  entityId?: string;
  actorId?: string;
  occurredAt: string;
  clientMutationId?: string;
  payload?: Record<string, unknown>;
};

/** Realtime seam: currently a logged no-op. Later fans out to SSE/WebSocket without touching services/routes. */
export function publish(event: Omit<DomainEvent, "occurredAt"> & { occurredAt?: string }): void {
  const full: DomainEvent = { ...event, occurredAt: event.occurredAt ?? new Date().toISOString() };
  if (process.env.NODE_ENV !== "production") {
    console.debug("[event]", full.type, full.entity, full.entityId ?? "");
  }
}
