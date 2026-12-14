import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (msg = "Validation failed", details?: unknown) => new ApiError(400, "VALIDATION", msg, details);
export const unauthorized = (msg = "Authentication required") => new ApiError(401, "UNAUTHORIZED", msg);
export const forbidden = (msg = "Forbidden") => new ApiError(403, "FORBIDDEN", msg);
export const notFound = (msg = "Not found") => new ApiError(404, "NOT_FOUND", msg);
export const conflict = (msg = "Conflict") => new ApiError(409, "CONFLICT", msg);

export function ok<T>(data: T, status = 200, meta?: Record<string, unknown>) {
  return NextResponse.json({ ok: true, data, ...(meta ? { meta } : {}) }, { status });
}

export function handleError(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json(
      { ok: false, error: { code: err.code, message: err.message, ...(err.details !== undefined ? { details: err.details } : {}) } },
      { status: err.status }
    );
  }
  if (err instanceof ZodError) {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION", message: "Validation failed", details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })) } },
      { status: 400 }
    );
  }
  const e = err as { code?: number; name?: string; message?: string };
  if (e?.code === 11000) {
    return NextResponse.json({ ok: false, error: { code: "CONFLICT", message: "Resource already exists" } }, { status: 409 });
  }
  if (e?.name === "CastError") {
    return NextResponse.json({ ok: false, error: { code: "VALIDATION", message: "Invalid identifier" } }, { status: 400 });
  }
  console.error("[api] unhandled error", err);
  const isConn = /ECONNREFUSED|MongoNetworkError|connect/i.test(e?.message ?? "");
  return NextResponse.json(
    { ok: false, error: { code: isConn ? "UNAVAILABLE" : "INTERNAL", message: isConn ? "Database unavailable" : "Internal server error" } },
    { status: isConn ? 503 : 500 }
  );
}
