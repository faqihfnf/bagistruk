import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { getDatabaseConfig } from "@/server/env";
import * as schema from "./schema";

export type Database = NeonHttpDatabase<typeof schema>;

let cached: { url: string; db: Database } | undefined;

/**
 * Neon HTTP driver: each query is a stateless fetch, which suits Workers cold starts.
 * The instance is created on first use so builds never need DATABASE_URL.
 */
export function getDb(): Database {
  const { url } = getDatabaseConfig();
  if (!cached || cached.url !== url) {
    cached = { url, db: drizzle({ client: neon(url), schema }) };
  }
  return cached.db;
}
