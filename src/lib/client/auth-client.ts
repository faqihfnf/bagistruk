"use client";

import { magicLinkClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/** Browser client for /api/auth; the base URL is the page's own origin. */
export const authClient = createAuthClient({ plugins: [magicLinkClient()] });
