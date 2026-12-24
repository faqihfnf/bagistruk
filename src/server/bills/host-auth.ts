import { optionalSessionUserId } from "@/server/auth/session";
import { readBearerToken } from "@/server/http";
import type { HostAuth } from "./service";

/** The manage link's token if sent, with the session as a fallback looked up only when needed. */
export function hostAuthFrom(request: Request): HostAuth {
  return { token: readBearerToken(request), viewerId: () => optionalSessionUserId(request) };
}
