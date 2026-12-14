import { requireUserId } from "@/lib/auth";
import { messageSeller } from "@/lib/domain/marketplace";
import { messageSellerSchema, objectId } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const viewerId = await requireUserId();
    const { id } = await ctx.params;
    objectId.parse(id);
    const body = messageSellerSchema.parse(await req.json());
    const result = await messageSeller(viewerId, id, body.text);
    return ok(result, 201);
  } catch (err) {
    return handleError(err);
  }
}
