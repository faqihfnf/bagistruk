import { HttpError } from "@/server/http";
import { getAuth } from "./auth";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
}

/** The signed-in host, or null. Throws MissingEnvError when auth or Neon is not configured. */
export async function getSessionUser(headers: Headers): Promise<SessionUser | null> {
  const result = await getAuth().api.getSession({ headers });
  if (!result) return null;
  const { id, name, email, image } = result.user;
  return { id, name, email, image: image ?? null };
}

/** For route handlers that only a signed-in host may call. */
export async function requireSessionUser(request: Request): Promise<SessionUser> {
  const user = await getSessionUser(request.headers);
  if (!user) {
    throw new HttpError(401, "UNAUTHORIZED", "Sesi login berakhir. Masuk lagi untuk melanjutkan.");
  }
  return user;
}
