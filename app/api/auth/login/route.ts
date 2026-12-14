import { loginUser } from "@/lib/domain/auth";
import { loginSchema } from "@/lib/domain/validation";
import { setSessionCookie } from "@/lib/auth";
import { ok, handleError } from "@/lib/errors";

export async function POST(req: Request) {
  try {
    const body = loginSchema.parse(await req.json());
    const user = await loginUser(body.email, body.password);
    await setSessionCookie(user.id, user.tokenVersion);
    return ok({ user });
  } catch (err) {
    return handleError(err);
  }
}
