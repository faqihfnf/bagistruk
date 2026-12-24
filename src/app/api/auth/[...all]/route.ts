import { getAuth } from "@/server/auth/auth";
import { MissingEnvError } from "@/server/env";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Better Auth endpoints (Google callback, magic link, session, sign-out). Errors use Better
 * Auth's `{ code, message }` shape so `authClient` hands the message straight to the UI.
 */
async function handle(request: Request): Promise<Response> {
  try {
    return await getAuth().handler(request);
  } catch (error) {
    if (error instanceof MissingEnvError) {
      return Response.json(
        { code: "ENV_MISSING", message: error.message, missing: error.missing },
        { status: 503, headers: NO_STORE }
      );
    }
    console.error("[/api/auth]", error);
    return Response.json(
      { code: "INTERNAL", message: "Login sedang bermasalah di server. Coba lagi sebentar lagi." },
      { status: 500, headers: NO_STORE }
    );
  }
}

export const GET = handle;
export const POST = handle;
