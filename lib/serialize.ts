export function serialize<T>(doc: T): T {
  if (doc === null || doc === undefined) return doc;
  const anyDoc = doc as unknown as { toJSON?: () => unknown };
  const raw = typeof anyDoc.toJSON === "function" ? anyDoc.toJSON() : doc;
  return JSON.parse(JSON.stringify(raw)) as T;
}

export function serializeMany<T>(docs: T[]): T[] {
  return docs.map((d) => serialize(d));
}
