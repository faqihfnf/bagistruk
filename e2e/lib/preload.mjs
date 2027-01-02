// Loaded into the Next server via NODE_OPTIONS (see run.mjs): sends Neon's HTTPS SQL calls to the
// local mock and answers R2 deletes, logging them to .tmp/r2-deletes.log.
import { appendFileSync, mkdirSync } from "node:fs";
const realFetch = globalThis.fetch;
const target = process.env.E2E_SQL_TARGET ?? "http://127.0.0.1:4545/sql";
const tmp = new URL("../.tmp/", import.meta.url);
mkdirSync(tmp, { recursive: true });
const r2Log = new URL("r2-deletes.log", tmp);
globalThis.fetch = (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url.startsWith("https://api.localtest.me/sql")) return realFetch(target, init);
  if (url.includes(".r2.cloudflarestorage.com/") && init?.method === "DELETE") {
    const path = new URL(url).pathname;
    appendFileSync(r2Log, `${path}\n`);
    // A key containing "r2-fail" simulates R2 refusing the delete.
    return Promise.resolve(new Response(null, { status: path.includes("r2-fail") ? 500 : 204 }));
  }
  return realFetch(input, init);
};
