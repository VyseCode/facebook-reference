import { requireUserId } from "@/lib/auth";
import { createSavedSearch, listSavedSearches } from "@/lib/domain/marketplace";
import { savedSearchSchema } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function GET() {
  try {
    const viewerId = await requireUserId();
    return ok(await listSavedSearches(viewerId));
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const viewerId = await requireUserId();
    const body = savedSearchSchema.parse(await req.json());
    const alert = await createSavedSearch(viewerId, body);
    return ok({ alert }, 201);
  } catch (err) {
    return handleError(err);
  }
}
