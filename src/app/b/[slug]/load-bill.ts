import { notFound } from "next/navigation";
import { cache } from "react";
import { getPublicBill, type PublicBillPayload } from "@/server/bills/service";
import { MissingEnvError } from "@/server/env";
import { HttpError } from "@/server/http";

export type PublicBillResult =
  | { kind: "ready"; payload: PublicBillPayload }
  | { kind: "unconfigured"; message: string };

/** Deduplicated per request, so generateMetadata and the page share one database read. */
export const loadPublicBill = cache(async (slug: string): Promise<PublicBillResult> => {
  try {
    return { kind: "ready", payload: await getPublicBill(slug) };
  } catch (error) {
    if (error instanceof MissingEnvError) return { kind: "unconfigured", message: error.message };
    if (error instanceof HttpError && error.status === 404) notFound();
    throw error;
  }
});
