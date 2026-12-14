import { requireUserId } from "@/lib/auth";
import { createGroup, listGroups } from "@/lib/domain/groups";
import { createGroupSchema } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const viewerId = await requireUserId();
    const url = new URL(req.url);
    return ok(await listGroups(viewerId, url.searchParams.get("mine") === "1"));
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const viewerId = await requireUserId();
    const body = createGroupSchema.parse(await req.json());
    const group = await createGroup(viewerId, body);
    return ok({ group }, 201);
  } catch (err) {
    return handleError(err);
  }
}
