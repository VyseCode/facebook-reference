import { registerUser } from "@/lib/domain/auth";
import { registerSchema } from "@/lib/domain/validation";
import { setSessionCookie } from "@/lib/auth";
import { ok, handleError } from "@/lib/errors";

export async function POST(req: Request) {
  try {
    const body = registerSchema.parse(await req.json());
    const user = await registerUser(body.email, body.password, body.name);
    await setSessionCookie(user.id, user.tokenVersion);
    return ok({ user }, 201);
  } catch (err) {
    return handleError(err);
  }
}
