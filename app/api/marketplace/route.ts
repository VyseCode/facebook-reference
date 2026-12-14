import { requireUserId } from "@/lib/auth";
import { createListing, listListings } from "@/lib/domain/marketplace";
import { createListingSchema } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const viewerId = await requireUserId();
    const url = new URL(req.url);
    const listings = await listListings(viewerId, {
      q: url.searchParams.get("q") ?? undefined,
      category: url.searchParams.get("category") ?? undefined,
      sort: url.searchParams.get("sort") ?? undefined,
      savedOnly: url.searchParams.get("saved") === "1",
    });
    return ok(listings);
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const viewerId = await requireUserId();
    const body = createListingSchema.parse(await req.json());
    const listing = await createListing(viewerId, body);
    return ok({ listing }, 201);
  } catch (err) {
    return handleError(err);
  }
}
