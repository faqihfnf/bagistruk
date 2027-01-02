import { unstable_rethrow } from "next/navigation";
import { LandingPage } from "@/components/landing/landing-page";
import { getViewer } from "@/server/auth/viewer";

/**
 * Rendered per request so a signed-in host sees "Dashboard" instead of "Masuk". Without a session
 * cookie Better Auth answers without touching the database.
 */
export default async function HomePage() {
  return <LandingPage signedIn={await isSignedIn()} />;
}

async function isSignedIn(): Promise<boolean> {
  try {
    return (await getViewer()).kind === "signed-in";
  } catch (error) {
    // Next.js signals "render this per request" with a thrown error while building; hand it back.
    unstable_rethrow(error);
    // The landing page must not go down with the session store: show the signed-out buttons,
    // which still lead to a working login, and leave the cause in the server log.
    console.error("Landing: session lookup failed", error);
    return false;
  }
}
