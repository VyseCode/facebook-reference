import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { getEnv } from "./env";
import { unauthorized } from "./errors";

export const COOKIE_NAME = "faceplace_session";
const MAX_AGE = 60 * 60 * 24 * 7;

export async function hashPassword(pw: string): Promise<string> {
  return bcrypt.hash(pw, 12);
}

export async function verifyPassword(pw: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pw, hash);
}

export async function signToken(userId: string, tokenVersion = 0): Promise<string> {
  return new SignJWT({ sub: userId, tv: tokenVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(new TextEncoder().encode(getEnv().JWT_SECRET));
}

export async function setSessionCookie(userId: string, tokenVersion = 0) {
  const token = await signToken(userId, tokenVersion);
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE === "1",
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export async function verifyToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(getEnv().JWT_SECRET));
    if (typeof payload.sub !== "string") return null;
    // Server-side revocation: logout bumps tokenVersion, invalidating old cookies.
    const { connectDB } = await import("./db");
    const { User } = await import("../models/User");
    await connectDB();
    const user = await User.findById(payload.sub).select("tokenVersion").lean();
    if (!user) return null;
    const tv = typeof payload.tv === "number" ? payload.tv : 0;
    if (tv !== (user.tokenVersion ?? 0)) return null;
    return payload.sub;
  } catch {
    return null;
  }
}

export async function bumpTokenVersion(userId: string): Promise<number> {
  const { connectDB } = await import("./db");
  const { User } = await import("../models/User");
  await connectDB();
  const updated = await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } }, { new: true }).select("tokenVersion").lean();
  return updated?.tokenVersion ?? 0;
}

export async function getSessionUserId(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function requireUserId(): Promise<string> {
  const id = await getSessionUserId();
  if (!id) throw unauthorized();
  return id;
}
