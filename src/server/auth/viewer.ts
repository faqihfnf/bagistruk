import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { loginPath } from "@/lib/auth-redirect";
import { MissingEnvError } from "@/server/env";
import { getSessionUser, type SessionUser } from "./session";

export type Viewer =
  | { kind: "signed-in"; user: SessionUser }
  | { kind: "signed-out" }
  | { kind: "unconfigured"; message: string };

/** Session for server components, read once per request. */
export const getViewer = cache(async (): Promise<Viewer> => {
  try {
    const user = await getSessionUser(await headers());
    return user ? { kind: "signed-in", user } : { kind: "signed-out" };
  } catch (error) {
    if (error instanceof MissingEnvError) return { kind: "unconfigured", message: error.message };
    throw error;
  }
});

/**
 * Guard for host-only pages: signed-out visitors go to /login and come back to `path`.
 * An unconfigured server is returned rather than thrown so the page can explain which keys to fill.
 */
export async function requirePageUser(
  path: string
): Promise<Exclude<Viewer, { kind: "signed-out" }>> {
  const viewer = await getViewer();
  if (viewer.kind === "signed-out") redirect(loginPath(path));
  return viewer;
}
