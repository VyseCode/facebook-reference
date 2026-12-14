export type ApiEnvelope<T> = { ok: boolean; data?: T; meta?: { nextCursor?: string | null }; error?: { code: string; message: string; details?: unknown } };

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<{ data: T; meta?: { nextCursor?: string | null } }> {
  const res = await fetch(path, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  const body = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!res.ok || !body?.ok) {
    const msg = body?.error?.message ?? `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return { data: body.data as T, meta: body.meta };
}

export const apiGet = <T>(path: string) => apiFetch<T>(path);
export const apiPost = <T>(path: string, payload?: unknown) =>
  apiFetch<T>(path, { method: "POST", body: JSON.stringify(payload ?? {}) });
export const apiPatch = <T>(path: string, payload: unknown) =>
  apiFetch<T>(path, { method: "PATCH", body: JSON.stringify(payload) });
export const apiDelete = <T>(path: string) => apiFetch<T>(path, { method: "DELETE" });
