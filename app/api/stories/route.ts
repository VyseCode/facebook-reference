import { requireUserId } from "@/lib/auth";
import { createStory, listStories } from "@/lib/domain/stories";
import { storySchema } from "@/lib/domain/validation";
import { ok, handleError } from "@/lib/errors";

export async function GET() {
  try {
    const viewerId = await requireUserId();
    return ok(await listStories(viewerId));
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const viewerId = await requireUserId();
    const body = storySchema.parse(await req.json());
    const story = await createStory(viewerId, body.text, body.hue);
    return ok({ story }, 201);
  } catch (err) {
    return handleError(err);
  }
}
