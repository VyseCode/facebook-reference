import mongoose from "mongoose";
import { getEnv } from "./env";

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const globalCache = globalThis as unknown as { __faceplaceMongoose?: Cache };
const cache: Cache = globalCache.__faceplaceMongoose ?? { conn: null, promise: null };
globalCache.__faceplaceMongoose = cache;

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;
  if (!cache.promise) {
    cache.promise = mongoose.connect(getEnv().MONGODB_URI, { bufferCommands: false, maxPoolSize: 20 });
  }
  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null;
    throw err;
  }
  return cache.conn;
}

export function dbName(): string {
  return mongoose.connection.db?.databaseName ?? "";
}
