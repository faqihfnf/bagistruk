import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// drizzle-kit does not read .env on its own; .env.local wins over .env like in Next.js.
for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

const offlineCommands = ["generate", "check", "up"];
const needsDatabase = !process.argv.some((arg) => offlineCommands.includes(arg));
const databaseUrl = (process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "").trim();

if (needsDatabase && databaseUrl === "") {
  throw new Error(
    "DATABASE_URL belum diisi. Salin connection string Neon (pooled) ke .env sebelum menjalankan db:migrate / db:push / db:studio."
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: databaseUrl },
  strict: true,
  verbose: true,
});
